import { prisma } from '@/lib/db';
import { Prisma, JobStatus, OcrStatus, type OcrJob, type MediaFile, type Item } from '@/generated/prisma';

export interface OcrJobWithMedia extends OcrJob {
  readonly mediaFile: MediaFile & {
    readonly item: Pick<Item, 'id' | 'slug' | 'title'>;
  };
}

export interface QueueStats {
  readonly pending: number;
  readonly processing: number;
  readonly completed: number;
  readonly failed: number;
}

/**
 * Enfileira um arquivo de mídia para processamento assíncrono de OCR.
 * A inserção é idempotente: se já existir um job para a mídia, o existente é mantido.
 */
export async function enqueueOcrJob(
  mediaFileId: string,
  tx?: Prisma.TransactionClient,
): Promise<string> {
  const client = tx ?? prisma;

  const existing = await client.ocrJob.findFirst({
    where: { mediaFileId },
    select: { id: true, status: true },
  });

  if (existing) {
    // Se o job anterior falhou, reinicia para nova tentativa
    if (existing.status === JobStatus.FALHA) {
      await client.ocrJob.update({
        where: { id: existing.id },
        data: {
          status: JobStatus.PENDENTE,
          attempts: 0,
          error: null,
          runAt: new Date(),
          lockedAt: null,
          lockedBy: null,
        },
      });
      await client.mediaFile.update({
        where: { id: mediaFileId },
        data: { ocrStatus: OcrStatus.PENDENTE },
      });
    }
    return existing.id;
  }

  const created = await client.ocrJob.create({
    data: {
      mediaFileId,
      status: JobStatus.PENDENTE,
      runAt: new Date(),
    },
    select: { id: true },
  });

  await client.mediaFile.update({
    where: { id: mediaFileId },
    data: { ocrStatus: OcrStatus.PENDENTE },
  });

  return created.id;
}

/**
 * Reivindica atomicamente o próximo job disponível da fila usando
 * `SELECT ... FOR UPDATE SKIP LOCKED` nativo do PostgreSQL.
 *
 * Garante concorrência segura entre múltiplos workers sem locks de tabela
 * e sem dependência de Redis ou filas em memória.
 */
export async function claimNextOcrJob(workerId: string): Promise<OcrJobWithMedia | null> {
  return prisma.$transaction(async (tx) => {
    const candidateRows = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT "id"
      FROM "OcrJob"
      WHERE "status" = 'PENDENTE'
        AND "runAt" <= NOW()
      ORDER BY "runAt" ASC, "createdAt" ASC
      LIMIT 1
      FOR UPDATE SKIP LOCKED
    `;

    if (!candidateRows || candidateRows.length === 0) {
      return null;
    }

    const jobId = candidateRows[0].id;

    // Atualiza o job para status de processamento e incrementa tentativas
    await tx.ocrJob.update({
      where: { id: jobId },
      data: {
        status: JobStatus.PROCESSANDO,
        lockedAt: new Date(),
        lockedBy: workerId,
        attempts: { increment: 1 },
      },
    });

    const job = await tx.ocrJob.findUnique({
      where: { id: jobId },
      include: {
        mediaFile: {
          include: {
            item: {
              select: { id: true, slug: true, title: true },
            },
          },
        },
      },
    });

    if (job) {
      await tx.mediaFile.update({
        where: { id: job.mediaFileId },
        data: { ocrStatus: OcrStatus.PROCESSANDO },
      });
    }

    return job as OcrJobWithMedia | null;
  });
}

/**
 * Conclui o job com sucesso e atualiza o status do MediaFile para CONCLUIDO.
 */
export async function completeOcrJob(jobId: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const job = await tx.ocrJob.update({
      where: { id: jobId },
      data: {
        status: JobStatus.CONCLUIDO,
        lockedAt: null,
        lockedBy: null,
        error: null,
      },
      select: { mediaFileId: true },
    });

    await tx.mediaFile.update({
      where: { id: job.mediaFileId },
      data: { ocrStatus: OcrStatus.CONCLUIDO },
    });
  });
}

/**
 * Registra a falha de um job. Caso ainda haja tentativas restantes,
 * agenda uma nova execução com backoff exponencial. Se atingir o limite,
 * marca como FALHA definitiva.
 */
export async function failOcrJob(jobId: string, errorMessage: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const job = await tx.ocrJob.findUnique({
      where: { id: jobId },
      select: { attempts: true, maxAttempts: true, mediaFileId: true },
    });

    if (!job) return;

    const hasRetriesLeft = job.attempts < job.maxAttempts;
    const nextStatus = hasRetriesLeft ? JobStatus.PENDENTE : JobStatus.FALHA;

    // Backoff exponencial: 1m, 4m, 9m...
    const delaySeconds = Math.pow(job.attempts, 2) * 60;
    const nextRunAt = new Date(Date.now() + delaySeconds * 1000);

    await tx.ocrJob.update({
      where: { id: jobId },
      data: {
        status: nextStatus,
        lockedAt: null,
        lockedBy: null,
        error: errorMessage.slice(0, 2000),
        runAt: hasRetriesLeft ? nextRunAt : undefined,
      },
    });

    if (!hasRetriesLeft) {
      await tx.mediaFile.update({
        where: { id: job.mediaFileId },
        data: { ocrStatus: OcrStatus.FALHA },
      });
    }
  });
}

/**
 * Recupera jobs que ficaram travados em PROCESSANDO por falha inesperada de worker.
 */
export async function recoverStaleJobs(staleMinutes: number = 15): Promise<number> {
  const threshold = new Date(Date.now() - staleMinutes * 60 * 1000);

  const result = await prisma.ocrJob.updateMany({
    where: {
      status: JobStatus.PROCESSANDO,
      lockedAt: { lt: threshold },
    },
    data: {
      status: JobStatus.PENDENTE,
      lockedAt: null,
      lockedBy: null,
    },
  });

  return result.count;
}

/**
 * Retorna estatísticas em tempo real da fila de OCR.
 */
export async function getQueueStats(): Promise<QueueStats> {
  const counts = await prisma.ocrJob.groupBy({
    by: ['status'],
    _count: { _all: true },
  });

  const stats: Record<JobStatus, number> = {
    [JobStatus.PENDENTE]: 0,
    [JobStatus.PROCESSANDO]: 0,
    [JobStatus.CONCLUIDO]: 0,
    [JobStatus.FALHA]: 0,
  };

  counts.forEach((c) => {
    stats[c.status] = c._count._all;
  });

  return {
    pending: stats[JobStatus.PENDENTE],
    processing: stats[JobStatus.PROCESSANDO],
    completed: stats[JobStatus.CONCLUIDO],
    failed: stats[JobStatus.FALHA],
  };
}
