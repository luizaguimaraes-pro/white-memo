/**
 * Upload Engine — Motor de upload client-side com fila, S3 Multipart Upload,
 * retry por chunk e controle de concorrência.
 *
 * Sem dependências externas. Usa XHR para tracking de progresso por chunk.
 *
 * Arquitetura:
 * - Arquivos < MULTIPART_THRESHOLD → single PUT com pre-signed URL
 * - Arquivos ≥ MULTIPART_THRESHOLD → S3 Multipart Upload (chunked)
 *
 * @module upload-engine
 */

import { generateUploadUrl, type UploadRequestInput } from '@/app/actions/media/generate-upload-url';
import { initiateMultipartUpload } from '@/app/actions/media/initiate-multipart';
import { generatePartUrls } from '@/app/actions/media/generate-part-urls';
import { completeMultipartUpload } from '@/app/actions/media/complete-multipart';
import { abortMultipartUpload } from '@/app/actions/media/abort-multipart';
import { confirmUpload } from '@/app/actions/media/confirm-upload';
import {
  MULTIPART_CHUNK_SIZE,
  MULTIPART_THRESHOLD,
  UPLOAD_QUEUE_CONCURRENCY,
  UPLOAD_CHUNK_CONCURRENCY,
  UPLOAD_MAX_RETRIES,
} from '@/lib/schemas/media';

/* ── Tipos Públicos ── */

export const UPLOAD_STATUS = {
  QUEUED: 'queued',
  UPLOADING: 'uploading',
  SUCCESS: 'success',
  ERROR: 'error',
} as const;

export type UploadStatus = (typeof UPLOAD_STATUS)[keyof typeof UPLOAD_STATUS];

export interface UploadProgress {
  id: string;
  status: UploadStatus;
  /** Progresso geral do arquivo (0-100). */
  progress: number;
  /** Velocidade em bytes/segundo. */
  speed: number;
  /** Tempo estimado restante em segundos. */
  etaSeconds: number;
  /** Posição na fila (0 = ativo). */
  queuePosition: number;
  /** Total de chunks (1 para single PUT). */
  chunksTotal: number;
  /** Chunks completados. */
  chunksCompleted: number;
  /** Número de retentativas acumuladas. */
  retryCount: number;
  /** Chave no S3 após sucesso. */
  fileKey?: string;
  /** Mensagem de erro. */
  errorMessage?: string;
}

type ProgressCallback = (progress: UploadProgress) => void;

/* ── Estado Interno ── */

interface QueueItem {
  id: string;
  file: File;
  fileType: string;
  status: UploadStatus;
  progress: number;
  speed: number;
  etaSeconds: number;
  chunksTotal: number;
  chunksCompleted: number;
  retryCount: number;
  fileKey?: string;
  uploadId?: string;
  abortController: AbortController;
  errorMessage?: string;
  /** Bytes totais enviados (para cálculo de velocidade). */
  bytesSent: number;
  /** Timestamp de início do upload. */
  startTime: number;
  /** ETags coletados por partNumber (para multipart). */
  completedParts: Map<number, string>;
}

/* ── Upload Engine ── */

export class UploadEngine {
  private queue: QueueItem[] = [];
  private activeCount = 0;
  private listeners: Set<ProgressCallback> = new Set();

  /** Registra callback de progresso. Retorna função de unsubscribe. */
  onProgress(callback: ProgressCallback): () => void {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  /** Adiciona arquivo à fila e inicia processamento. */
  enqueue(id: string, file: File): void {
    // Evitar duplicatas
    if (this.queue.some((q) => q.id === id)) return;

    const totalChunks = file.size >= MULTIPART_THRESHOLD
      ? Math.ceil(file.size / MULTIPART_CHUNK_SIZE)
      : 1;

    const item: QueueItem = {
      id,
      file,
      fileType: file.type,
      status: UPLOAD_STATUS.QUEUED,
      progress: 0,
      speed: 0,
      etaSeconds: 0,
      chunksTotal: totalChunks,
      chunksCompleted: 0,
      retryCount: 0,
      abortController: new AbortController(),
      bytesSent: 0,
      startTime: 0,
      completedParts: new Map(),
    };

    this.queue.push(item);
    this.emit(item);
    this.processQueue();
  }

  /** Cancela upload em andamento ou remove da fila. */
  cancel(id: string): void {
    const item = this.queue.find((q) => q.id === id);
    if (!item) return;

    item.abortController.abort();

    // Se estava em multipart, abortar no S3 em background (fire-and-forget)
    if (item.uploadId && item.fileKey) {
      abortMultipartUpload({ uploadId: item.uploadId, fileKey: item.fileKey }).catch(() => {
        // Silenciar — cleanup é best-effort
      });
    }

    this.queue = this.queue.filter((q) => q.id !== id);
    if (item.status === UPLOAD_STATUS.UPLOADING) {
      this.activeCount = Math.max(0, this.activeCount - 1);
    }
    this.processQueue();
  }

  /** Re-enfileira arquivo com erro para nova tentativa. */
  retry(id: string): void {
    const item = this.queue.find((q) => q.id === id);
    if (!item || item.status !== UPLOAD_STATUS.ERROR) return;

    item.status = UPLOAD_STATUS.QUEUED;
    item.progress = 0;
    item.speed = 0;
    item.etaSeconds = 0;
    item.bytesSent = 0;
    item.chunksCompleted = 0;
    item.completedParts.clear();
    item.abortController = new AbortController();
    item.errorMessage = undefined;
    item.uploadId = undefined;
    item.fileKey = undefined;
    // retryCount is preserved intentionally
    this.emit(item);
    this.processQueue();
  }

  /** Retorna snapshot do estado de um upload. */
  getProgress(id: string): UploadProgress | null {
    const item = this.queue.find((q) => q.id === id);
    return item ? this.toProgress(item) : null;
  }

  /** Verifica se há uploads em andamento ou na fila. */
  get hasPending(): boolean {
    return this.queue.some((q) => q.status === UPLOAD_STATUS.QUEUED || q.status === UPLOAD_STATUS.UPLOADING);
  }

  /* ── Processamento da Fila ── */

  private processQueue(): void {
    while (this.activeCount < UPLOAD_QUEUE_CONCURRENCY) {
      const next = this.queue.find((q) => q.status === UPLOAD_STATUS.QUEUED);
      if (!next) break;

      this.activeCount++;
      next.status = UPLOAD_STATUS.UPLOADING;
      next.startTime = Date.now();
      this.emit(next);

      // Fire-and-forget: erros são capturados internamente
      this.processItem(next).catch(() => {
        // Segurança — nunca deve chegar aqui
      });
    }

    // Atualizar posições na fila para todos os itens
    this.queue.forEach((q) => this.emit(q));
  }

  private async processItem(item: QueueItem): Promise<void> {
    try {
      if (item.file.size < MULTIPART_THRESHOLD) {
        await this.singlePutUpload(item);
      } else {
        await this.multipartUpload(item);
      }

      // Confirmar no servidor
      if (item.fileKey) {
        await confirmUpload(item.fileKey);
      }

      item.status = UPLOAD_STATUS.SUCCESS;
      item.progress = 100;
      item.speed = 0;
      item.etaSeconds = 0;
      this.emit(item);
    } catch (error: unknown) {
      if (item.abortController.signal.aborted) return;

      item.status = UPLOAD_STATUS.ERROR;
      item.progress = 0;
      item.speed = 0;
      item.etaSeconds = 0;
      item.errorMessage = error instanceof Error ? error.message : 'Erro desconhecido.';
      this.emit(item);
    } finally {
      this.activeCount = Math.max(0, this.activeCount - 1);
      this.processQueue();
    }
  }

  /* ── Single PUT Upload (< 25 MB) ── */

  private async singlePutUpload(item: QueueItem): Promise<void> {
    const result = await generateUploadUrl({
      fileName: item.file.name,
      fileType: item.fileType as UploadRequestInput['fileType'],
      fileSize: item.file.size,
    });

    item.fileKey = result.fileKey;
    this.emit(item);

    await this.xhrUpload(
      result.presignedUrl,
      item.file,
      result.headers['Content-Type'],
      item.abortController.signal,
      (loaded, total) => {
        const elapsed = (Date.now() - item.startTime) / 1000;
        item.bytesSent = loaded;
        item.progress = Math.round((loaded / total) * 100);
        item.speed = elapsed > 0 ? Math.round(loaded / elapsed) : 0;
        item.etaSeconds = item.speed > 0 ? Math.round((total - loaded) / item.speed) : 0;
        this.emit(item);
      }
    );

    item.chunksCompleted = 1;
  }

  /* ── S3 Multipart Upload (≥ 25 MB) ── */

  private async multipartUpload(item: QueueItem): Promise<void> {
    // 1. Iniciar sessão de multipart no S3
    const { uploadId, fileKey } = await initiateMultipartUpload({
      fileName: item.file.name,
      fileType: item.fileType as UploadRequestInput['fileType'],
      fileSize: item.file.size,
    });

    item.uploadId = uploadId;
    item.fileKey = fileKey;
    item.chunksTotal = Math.ceil(item.file.size / MULTIPART_CHUNK_SIZE);
    this.emit(item);

    // 2. Preparar lista de chunks
    const allPartNumbers = Array.from(
      { length: item.chunksTotal },
      (_, i) => i + 1
    );

    // 3. Gerar URLs em batches (para não sobrecarregar com 10k de uma vez)
    const BATCH_SIZE = 50;
    const partUrls: Record<number, string> = {};

    for (let i = 0; i < allPartNumbers.length; i += BATCH_SIZE) {
      if (item.abortController.signal.aborted) throw new Error('Upload cancelado.');

      const batch = allPartNumbers.slice(i, i + BATCH_SIZE);
      const { urls } = await generatePartUrls({
        uploadId,
        fileKey,
        partNumbers: batch,
      });
      Object.assign(partUrls, urls);
    }

    // 4. Upload dos chunks com concorrência controlada
    try {
      await this.uploadChunksConcurrent(item, partUrls, allPartNumbers);
    } catch (error) {
      // Abortar multipart no S3 em caso de erro
      await abortMultipartUpload({ uploadId, fileKey }).catch(() => {
        // Best-effort cleanup
      });
      throw error;
    }

    // 5. Completar multipart upload com ETags
    const parts = Array.from(item.completedParts.entries()).map(
      ([partNumber, etag]) => ({ partNumber, etag })
    );

    await completeMultipartUpload({ uploadId, fileKey, parts });
  }

  /**
   * Envia chunks em paralelo com concorrência limitada.
   * Cada chunk pode ser re-tentado individualmente até UPLOAD_MAX_RETRIES vezes.
   */
  private async uploadChunksConcurrent(
    item: QueueItem,
    partUrls: Record<number, string>,
    allPartNumbers: number[]
  ): Promise<void> {
    let nextIndex = 0;

    const uploadNext = async (): Promise<void> => {
      while (nextIndex < allPartNumbers.length) {
        if (item.abortController.signal.aborted) throw new Error('Upload cancelado.');

        const partNumber = allPartNumbers[nextIndex++];
        const url = partUrls[partNumber];
        if (!url) throw new Error(`URL não encontrada para part ${partNumber}.`);

        const start = (partNumber - 1) * MULTIPART_CHUNK_SIZE;
        const end = Math.min(start + MULTIPART_CHUNK_SIZE, item.file.size);
        const chunk = item.file.slice(start, end);

        await this.uploadChunkWithRetry(item, url, chunk, partNumber);
      }
    };

    // Lança N workers concorrentes
    const workers = Array.from(
      { length: Math.min(UPLOAD_CHUNK_CONCURRENCY, allPartNumbers.length) },
      () => uploadNext()
    );

    await Promise.all(workers);
  }

  /** Upload de um chunk individual com retry e backoff exponencial. */
  private async uploadChunkWithRetry(
    item: QueueItem,
    url: string,
    chunk: Blob,
    partNumber: number
  ): Promise<void> {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= UPLOAD_MAX_RETRIES; attempt++) {
      if (item.abortController.signal.aborted) throw new Error('Upload cancelado.');

      try {
        const etag = await this.xhrChunkUpload(
          url,
          chunk,
          item.abortController.signal,
          (loaded) => {
            // Calcular progresso global baseado em chunks completados + chunk atual
            const completedBytes = item.chunksCompleted * MULTIPART_CHUNK_SIZE;
            const currentChunkProgress = loaded;
            const totalSent = completedBytes + currentChunkProgress;

            const elapsed = (Date.now() - item.startTime) / 1000;
            item.bytesSent = totalSent;
            item.progress = Math.min(99, Math.round((totalSent / item.file.size) * 100));
            item.speed = elapsed > 0 ? Math.round(totalSent / elapsed) : 0;
            item.etaSeconds = item.speed > 0
              ? Math.round((item.file.size - totalSent) / item.speed)
              : 0;
            this.emit(item);
          }
        );

        // Sucesso — registrar ETag e avançar
        item.completedParts.set(partNumber, etag);
        item.chunksCompleted++;
        this.emit(item);
        return;
      } catch (error: unknown) {
        lastError = error instanceof Error ? error : new Error('Erro desconhecido.');

        if (item.abortController.signal.aborted) throw lastError;

        if (attempt < UPLOAD_MAX_RETRIES) {
          item.retryCount++;
          this.emit(item);
          // Backoff exponencial: 1s, 2s, 4s
          await this.sleep(1000 * Math.pow(2, attempt));
        }
      }
    }

    throw lastError ?? new Error(`Falha no chunk ${partNumber} após ${UPLOAD_MAX_RETRIES} tentativas.`);
  }

  /* ── Primitivas de XHR ── */

  /** Upload simples via XHR com tracking de progresso. */
  private xhrUpload(
    url: string,
    body: File | Blob,
    contentType: string,
    signal: AbortSignal,
    onProgress: (loaded: number, total: number) => void
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();

      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) onProgress(e.loaded, e.total);
      });
      xhr.addEventListener('load', () => {
        if (xhr.status >= 200 && xhr.status < 300) resolve();
        else reject(new Error(`Upload falhou com status ${xhr.status}`));
      });
      xhr.addEventListener('error', () => reject(new Error('Falha de rede.')));
      xhr.addEventListener('abort', () => reject(new Error('Upload cancelado.')));
      signal.addEventListener('abort', () => xhr.abort());

      xhr.open('PUT', url);
      xhr.setRequestHeader('Content-Type', contentType);
      xhr.send(body);
    });
  }

  /** Upload de chunk via XHR, retornando o ETag do S3. */
  private xhrChunkUpload(
    url: string,
    chunk: Blob,
    signal: AbortSignal,
    onProgress: (loaded: number) => void
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();

      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) onProgress(e.loaded);
      });
      xhr.addEventListener('load', () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          const etag = xhr.getResponseHeader('ETag');
          if (!etag) {
            reject(new Error('S3 não retornou ETag para o chunk.'));
            return;
          }
          resolve(etag);
        } else {
          reject(new Error(`Chunk falhou com status ${xhr.status}`));
        }
      });
      xhr.addEventListener('error', () => reject(new Error('Falha de rede.')));
      xhr.addEventListener('abort', () => reject(new Error('Upload cancelado.')));
      signal.addEventListener('abort', () => xhr.abort());

      xhr.open('PUT', url);
      xhr.send(chunk);
    });
  }

  /* ── Utilidades ── */

  private emit(item: QueueItem): void {
    const progress = this.toProgress(item);
    for (const listener of this.listeners) {
      listener(progress);
    }
  }

  private toProgress(item: QueueItem): UploadProgress {
    const queuedItems = this.queue.filter((q) => q.status === UPLOAD_STATUS.QUEUED);
    const queuePosition = item.status === UPLOAD_STATUS.QUEUED
      ? queuedItems.indexOf(item) + 1
      : 0;

    return {
      id: item.id,
      status: item.status,
      progress: item.progress,
      speed: item.speed,
      etaSeconds: item.etaSeconds,
      queuePosition,
      chunksTotal: item.chunksTotal,
      chunksCompleted: item.chunksCompleted,
      retryCount: item.retryCount,
      fileKey: item.fileKey,
      errorMessage: item.errorMessage,
    };
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
