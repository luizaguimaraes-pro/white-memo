import 'server-only';
import { randomUUID } from 'node:crypto';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { s3Client, BUCKET_NAME } from '@/lib/storage/s3-client';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/db';
import {
  MediaJobStatus,
  type MediaJob,
  type ProcessingResult,
  type StorageFolderInput,
  type QueueDetailedStatus,
} from '@/lib/storage/contracts';
import { preserveFramingSuffix } from '@/lib/storage/media-variants';
import { generateAndUploadWebpDerivatives } from '@/lib/storage/webp-processor';

export type { MediaJob, ProcessingResult, StorageFolderInput, QueueDetailedStatus };

class MediaProcessingQueue {
  private queue: MediaJob[] = [];
  private activeJobs = new Map<string, MediaJob>();
  private history: MediaJob[] = [];
  private maxHistorySize = 100;
  private concurrencyLimit = 2;
  private completedCount = 0;
  private failedCount = 0;
  private totalDurationMs = 0;

  /**
   * Enfileira uma mídia para geração assíncrona de derivadas (thumbnail e display WebP).
   */
  public enqueue(
    jobData: Omit<MediaJob, 'id' | 'status' | 'attempts' | 'maxAttempts' | 'createdAt'>
  ): MediaJob {
    const job: MediaJob = {
      id: randomUUID(),
      status: MediaJobStatus.QUEUED,
      attempts: 0,
      maxAttempts: 3,
      createdAt: new Date(),
      ...jobData,
    };

    this.queue.push(job);
    logger.info(
      {
        jobId: job.id,
        file: job.originalName,
        key: job.originalKey,
        category: job.folderCategory,
        queueLength: this.queue.length,
      },
      '[MediaQueue] Mídia enfileirada para processamento em background'
    );

    // Dispara o loop de processamento
    this.processNext();

    return job;
  }

  /**
   * Executa o processamento de forma síncrona / imediata (usado em uploads críticos como Logos ou Seeds).
   */
  public async processImmediately(
    originalBuffer: Buffer,
    originalKey: string,
    folderCategory: StorageFolderInput,
    originalName: string
  ): Promise<ProcessingResult | null> {
    try {
      return await this.generateDerivatives(
        originalBuffer,
        originalKey,
        folderCategory,
        originalName
      );
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      logger.error(
        { err: errMsg, key: originalKey },
        '[MediaQueue] Falha no processamento imediato da imagem'
      );
      return null;
    }
  }

  private async processNext() {
    if (this.activeJobs.size >= this.concurrencyLimit || this.queue.length === 0) {
      return;
    }

    const job = this.queue.shift();
    if (!job) return;

    job.status = MediaJobStatus.PROCESSING;
    job.attempts++;
    job.startedAt = new Date();
    this.activeJobs.set(job.id, job);

    const startTime = performance.now();

    try {
      logger.info(
        { jobId: job.id, key: job.originalKey, attempt: job.attempts },
        '[MediaQueue] Iniciando processamento do job'
      );

      // 1. Obter o arquivo original do MinIO
      const getRes = await s3Client.send(
        new GetObjectCommand({
          Bucket: BUCKET_NAME,
          Key: job.originalKey,
        })
      );

      if (!getRes.Body) {
        throw new Error(`Arquivo original não encontrado no bucket: ${job.originalKey}`);
      }

      const bodyStream = getRes.Body as unknown as { transformToByteArray: () => Promise<Uint8Array> };
      const originalBytes = Buffer.from(await bodyStream.transformToByteArray());

      // 2. Gerar derivadas com Sharp
      const result = await this.generateDerivatives(
        originalBytes,
        job.originalKey,
        job.folderCategory,
        job.originalName
      );

      // 3. Se houver mediaFileId vinculado, atualizar no banco preservando enquadramento existente
      if (job.mediaFileId && result?.thumbnailUrl) {
        const current = await prisma.mediaFile.findUnique({
          where: { id: job.mediaFileId },
          select: { thumbnailUrl: true },
        });
        await prisma.mediaFile.update({
          where: { id: job.mediaFileId },
          data: {
            thumbnailUrl: preserveFramingSuffix(result.thumbnailUrl, current?.thumbnailUrl),
          },
        });
      }

      const duration = Math.round(performance.now() - startTime);
      job.status = MediaJobStatus.COMPLETED;
      job.processedAt = new Date();
      job.durationMs = duration;
      job.result = result || undefined;

      this.completedCount++;
      this.totalDurationMs += duration;
      this.addToHistory(job);

      logger.info(
        {
          jobId: job.id,
          key: job.originalKey,
          durationMs: duration,
          thumbnail: result?.thumbnailKey,
        },
        '[MediaQueue] Job processado com sucesso'
      );
    } catch (error: unknown) {
      const duration = Math.round(performance.now() - startTime);
      const errMsg = error instanceof Error ? error.message : String(error);
      job.durationMs = duration;
      job.error = errMsg;

      logger.error(
        {
          jobId: job.id,
          key: job.originalKey,
          attempt: job.attempts,
          error: errMsg,
        },
        '[MediaQueue] Erro ao processar job'
      );

      if (job.attempts < job.maxAttempts) {
        job.status = MediaJobStatus.QUEUED;
        setTimeout(() => {
          this.queue.push(job);
          this.processNext();
        }, 1500 * job.attempts);
      } else {
        job.status = MediaJobStatus.FAILED;
        job.processedAt = new Date();
        this.failedCount++;
        this.addToHistory(job);
        logger.error(
          { jobId: job.id, key: job.originalKey },
          '[MediaQueue] Job falhou definitivamente após atingir o limite de tentativas'
        );
      }
    } finally {
      this.activeJobs.delete(job.id);
      this.processNext();
    }
  }

  /**
   * Gera derivadas otimizadas WebP (Display máx 1920px e Thumbnail máx 480px)
   */
  private async generateDerivatives(
    buffer: Buffer,
    originalKey: string,
    folderCategory: StorageFolderInput,
    originalName: string
  ): Promise<ProcessingResult | null> {
    return generateAndUploadWebpDerivatives(buffer, originalKey, folderCategory, originalName);
  }

  private addToHistory(job: MediaJob) {
    this.history.unshift({ ...job });
    if (this.history.length > this.maxHistorySize) {
      this.history.pop();
    }
  }

  public getDetailedStatus(): QueueDetailedStatus {
    const totalProcessed = this.completedCount + this.failedCount;
    const avgDurationMs = totalProcessed > 0 ? Math.round(this.totalDurationMs / totalProcessed) : 0;

    return {
      stats: {
        pending: this.queue.length,
        activeWorkers: this.activeJobs.size,
        concurrencyLimit: this.concurrencyLimit,
        completed: this.completedCount,
        failed: this.failedCount,
        totalProcessed,
        avgDurationMs,
      },
      queued: [...this.queue],
      active: Array.from(this.activeJobs.values()),
      history: [...this.history],
    };
  }

  public retryJob(id: string): boolean {
    const failedIndex = this.history.findIndex((j) => j.id === id && j.status === MediaJobStatus.FAILED);
    if (failedIndex === -1) return false;

    const failedJob = this.history[failedIndex];
    this.history.splice(failedIndex, 1);

    this.enqueue({
      mediaFileId: failedJob.mediaFileId,
      originalKey: failedJob.originalKey,
      folderCategory: failedJob.folderCategory,
      mimeType: failedJob.mimeType,
      originalName: failedJob.originalName,
      sizeBytes: failedJob.sizeBytes,
    });

    return true;
  }

  public retryAllFailed(): number {
    const failedJobs = this.history.filter((j) => j.status === MediaJobStatus.FAILED);
    this.history = this.history.filter((j) => j.status !== MediaJobStatus.FAILED);

    for (const job of failedJobs) {
      this.enqueue({
        mediaFileId: job.mediaFileId,
        originalKey: job.originalKey,
        folderCategory: job.folderCategory,
        mimeType: job.mimeType,
        originalName: job.originalName,
        sizeBytes: job.sizeBytes,
      });
    }

    return failedJobs.length;
  }

  public clearHistory(): void {
    this.history = [];
    this.completedCount = 0;
    this.failedCount = 0;
    this.totalDurationMs = 0;
  }
}

const globalForQueue = globalThis as unknown as { mediaProcessingQueue?: MediaProcessingQueue };

export const mediaQueue = globalForQueue.mediaProcessingQueue ?? new MediaProcessingQueue();

if (process.env.NODE_ENV !== 'production') {
  globalForQueue.mediaProcessingQueue = mediaQueue;
}
