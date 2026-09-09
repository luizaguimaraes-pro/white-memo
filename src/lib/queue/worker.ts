import { prisma } from '@/lib/db';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { getS3Client, getBucketName } from '@/lib/storage/s3-client';
import { extractTextFromBuffer, type ExtractionResult } from '@/lib/ocr/extractor';
import { claimNextOcrJob, completeOcrJob, failOcrJob, type OcrJobWithMedia } from './ocr-queue';
import { logger } from '@/lib/logger';

import { normalizeUrlToKey } from '@/lib/storage/path-builder';

export interface ProcessJobResult {
  readonly success: boolean;
  readonly jobId: string;
  readonly mediaFileId: string;
  readonly pagesProcessed: number;
  readonly error?: string;
}

/**
 * Baixa o buffer do arquivo a partir de URL ou diretamente do S3/MinIO.
 */
export async function fetchMediaBuffer(fileUrl: string): Promise<Buffer> {
  // 1. Tenta download via HTTP direto se for absoluta
  if (fileUrl.startsWith('http://') || fileUrl.startsWith('https://')) {
    try {
      const response = await fetch(fileUrl);
      if (response.ok) {
        const arrayBuf = await response.arrayBuffer();
        return Buffer.from(arrayBuf);
      }
    } catch {
      // Falha esperada caso a URL aponte para um container MinIO interno inacessível via host URL
    }
  }

  // 2. Extrai chave S3 da URL (/api/media/..., etc.)
  const bucket = getBucketName();
  const normalizedKey = normalizeUrlToKey(fileUrl);
  const key = normalizedKey ?? fileUrl.replace(/^\//, '');

  const s3 = getS3Client();
  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: key,
  });

  const response = await s3.send(command);
  if (!response.Body) {
    throw new Error(`Corpo do arquivo não encontrado no storage para a chave: ${key}`);
  }

  const byteArray = await response.Body.transformToByteArray();
  return Buffer.from(byteArray);
}

/**
 * Processa um único job de OCR de ponta a ponta:
 * 1. Baixa o arquivo;
 * 2. Extrai texto e coordenadas das páginas;
 * 3. Salva atomicamente no PostgreSQL;
 * 4. Conclui o job na fila.
 */
export async function processOcrJob(job: OcrJobWithMedia): Promise<ProcessJobResult> {
  const { mediaFile } = job;

  try {
    const buffer = await fetchMediaBuffer(mediaFile.url);
    const extraction: ExtractionResult = await extractTextFromBuffer(buffer, mediaFile.mimeType);

    await prisma.$transaction(async (tx) => {
      // Remove páginas antigas se já existirem (idempotência)
      await tx.mediaPage.deleteMany({
        where: { mediaFileId: mediaFile.id },
      });

      if (extraction.pages.length > 0) {
        await tx.mediaPage.createMany({
          data: extraction.pages.map((p) => ({
            mediaFileId: mediaFile.id,
            itemId: mediaFile.itemId,
            pageNumber: p.pageNumber,
            extractedText: p.text || null,
            wordBoxes: p.wordBoxes ? JSON.parse(JSON.stringify(p.wordBoxes)) : undefined,
          })),
        });
      }
    });

    await completeOcrJob(job.id);

    return {
      success: true,
      jobId: job.id,
      mediaFileId: mediaFile.id,
      pagesProcessed: extraction.pages.length,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error({ jobId: job.id, error: message }, '[OCR Worker] Falha ao processar job');
    await failOcrJob(job.id, message);

    return {
      success: false,
      jobId: job.id,
      mediaFileId: mediaFile.id,
      pagesProcessed: 0,
      error: message,
    };
  }
}

/**
 * Executa uma rodada do worker: reivindica o próximo job com SKIP LOCKED e processa.
 * Retorna null se a fila estiver vazia.
 */
export async function runNextQueueJob(workerId: string = 'worker-default'): Promise<ProcessJobResult | null> {
  if (process.env.OCR_ENABLED === 'false') {
    return null;
  }
  const job = await claimNextOcrJob(workerId);
  if (!job) return null;

  return processOcrJob(job);
}
