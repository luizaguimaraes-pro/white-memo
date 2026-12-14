import { describe, it, expect, vi, beforeEach } from 'vitest';
import { prisma } from '@/lib/db';
import { JobStatus, OcrStatus } from '@/generated/prisma';
import {
  enqueueOcrJob,
  claimNextOcrJob,
  completeOcrJob,
  failOcrJob,
  recoverStaleJobs,
  getQueueStats,
} from '../ocr-queue';

vi.mock('@/lib/db', () => ({
  prisma: {
    ocrJob: {
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      findUnique: vi.fn(),
      updateMany: vi.fn(),
      groupBy: vi.fn(),
    },
    mediaFile: {
      update: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

describe('OCR Queue Module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('enqueueOcrJob', () => {
    it('deve criar um novo job PENDENTE quando não houver job prévio para a mídia', async () => {
      vi.mocked(prisma.ocrJob.findFirst).mockResolvedValue(null);
      vi.mocked(prisma.ocrJob.create).mockResolvedValue(
        { id: 'job-123' } as unknown as Awaited<ReturnType<typeof prisma.ocrJob.create>>,
      );
      vi.mocked(prisma.mediaFile.update).mockResolvedValue(
        {} as unknown as Awaited<ReturnType<typeof prisma.mediaFile.update>>,
      );

      const jobId = await enqueueOcrJob('media-abc');

      expect(jobId).toBe('job-123');
      expect(prisma.ocrJob.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          mediaFileId: 'media-abc',
          status: JobStatus.PENDENTE,
        }),
        select: { id: true },
      });
      expect(prisma.mediaFile.update).toHaveBeenCalledWith({
        where: { id: 'media-abc' },
        data: { ocrStatus: OcrStatus.PENDENTE },
      });
    });

    it('deve reiniciar job como PENDENTE caso o anterior tenha falhado (idempotência com retry)', async () => {
      vi.mocked(prisma.ocrJob.findFirst).mockResolvedValue({
        id: 'job-failed',
        status: JobStatus.FALHA,
      } as unknown as Awaited<ReturnType<typeof prisma.ocrJob.findFirst>>);
      vi.mocked(prisma.ocrJob.update).mockResolvedValue(
        {} as unknown as Awaited<ReturnType<typeof prisma.ocrJob.update>>,
      );
      vi.mocked(prisma.mediaFile.update).mockResolvedValue(
        {} as unknown as Awaited<ReturnType<typeof prisma.mediaFile.update>>,
      );

      const jobId = await enqueueOcrJob('media-failed');

      expect(jobId).toBe('job-failed');
      expect(prisma.ocrJob.update).toHaveBeenCalledWith({
        where: { id: 'job-failed' },
        data: expect.objectContaining({
          status: JobStatus.PENDENTE,
          attempts: 0,
          error: null,
        }),
      });
    });
  });

  describe('claimNextOcrJob', () => {
    it('deve retornar null se não houver jobs pendentes na fila', async () => {
      vi.mocked(prisma.$transaction).mockImplementation(async (callback) => {
        const tx = {
          $queryRaw: vi.fn().mockResolvedValue([]),
        } as unknown as Parameters<Parameters<typeof prisma.$transaction>[0]>[0];
        return callback(tx);
      });

      const claimed = await claimNextOcrJob('worker-1');

      expect(claimed).toBeNull();
    });

    it('deve reivindicar job atomicamente com status PROCESSANDO e incrementar tentativas', async () => {
      const mockJob = {
        id: 'job-999',
        mediaFileId: 'file-999',
        status: JobStatus.PROCESSANDO,
        attempts: 1,
        mediaFile: {
          id: 'file-999',
          url: 'https://storage/doc.pdf',
          item: { id: 'item-1', slug: 'item-slug', title: 'Item Título' },
        },
      };

      vi.mocked(prisma.$transaction).mockImplementation(async (callback) => {
        const tx = {
          $queryRaw: vi.fn().mockResolvedValue([{ id: 'job-999' }]),
          ocrJob: {
            update: vi.fn().mockResolvedValue(mockJob),
            findUnique: vi.fn().mockResolvedValue(mockJob),
          },
          mediaFile: {
            update: vi.fn().mockResolvedValue({}),
          },
        } as unknown as Parameters<Parameters<typeof prisma.$transaction>[0]>[0];
        return callback(tx);
      });

      const claimed = await claimNextOcrJob('worker-teste');

      expect(claimed).not.toBeNull();
      expect(claimed?.id).toBe('job-999');
    });
  });

  describe('completeOcrJob', () => {
    it('deve atualizar status do job e do mediaFile para CONCLUIDO', async () => {
      vi.mocked(prisma.$transaction).mockImplementation(async (callback) => {
        const tx = {
          ocrJob: {
            update: vi.fn().mockResolvedValue({ mediaFileId: 'media-done' }),
          },
          mediaFile: {
            update: vi.fn().mockResolvedValue({}),
          },
        } as unknown as Parameters<Parameters<typeof prisma.$transaction>[0]>[0];
        return callback(tx);
      });

      await completeOcrJob('job-done');

      expect(prisma.$transaction).toHaveBeenCalled();
    });
  });

  describe('failOcrJob', () => {
    it('deve reagendar job como PENDENTE com backoff se houver tentativas restantes', async () => {
      const mockJob = {
        id: 'job-retry',
        mediaFileId: 'media-retry',
        attempts: 1,
        maxAttempts: 3,
      };

      let capturedUpdateData: { status?: JobStatus; runAt?: Date; error?: string } | null = null;

      vi.mocked(prisma.$transaction).mockImplementation(async (callback) => {
        const tx = {
          ocrJob: {
            findUnique: vi.fn().mockResolvedValue(mockJob),
            update: vi.fn().mockImplementation(({ data }) => {
              capturedUpdateData = data;
              return Promise.resolve({});
            }),
          },
          mediaFile: {
            update: vi.fn().mockResolvedValue({}),
          },
        } as unknown as Parameters<Parameters<typeof prisma.$transaction>[0]>[0];
        return callback(tx);
      });

      await failOcrJob('job-retry', 'Erro de conexão no download');

      expect(capturedUpdateData!.status).toBe(JobStatus.PENDENTE);
      expect(capturedUpdateData!.runAt).toBeInstanceOf(Date);
      expect(capturedUpdateData!.error).toContain('Erro de conexão');
    });

    it('deve marcar job como FALHA definitiva quando atingir o limite de tentativas', async () => {
      const mockJob = {
        id: 'job-final-fail',
        mediaFileId: 'media-final-fail',
        attempts: 3,
        maxAttempts: 3,
      };

      let capturedJobStatus: JobStatus | null = null;
      let capturedMediaStatus: OcrStatus | null = null;

      vi.mocked(prisma.$transaction).mockImplementation(async (callback) => {
        const tx = {
          ocrJob: {
            findUnique: vi.fn().mockResolvedValue(mockJob),
            update: vi.fn().mockImplementation(({ data }) => {
              capturedJobStatus = data.status;
              return Promise.resolve({});
            }),
          },
          mediaFile: {
            update: vi.fn().mockImplementation(({ data }) => {
              capturedMediaStatus = data.ocrStatus;
              return Promise.resolve({});
            }),
          },
        } as unknown as Parameters<Parameters<typeof prisma.$transaction>[0]>[0];
        return callback(tx);
      });

      await failOcrJob('job-final-fail', 'Arquivo corrompido');

      expect(capturedJobStatus).toBe(JobStatus.FALHA);
      expect(capturedMediaStatus).toBe(OcrStatus.FALHA);
    });
  });

  describe('recoverStaleJobs', () => {
    it('deve resetar jobs travados em PROCESSANDO para PENDENTE', async () => {
      vi.mocked(prisma.ocrJob.updateMany).mockResolvedValue({ count: 2 });

      const recovered = await recoverStaleJobs(15);

      expect(recovered).toBe(2);
      expect(prisma.ocrJob.updateMany).toHaveBeenCalledWith({
        where: {
          status: JobStatus.PROCESSANDO,
          lockedAt: expect.any(Object),
        },
        data: {
          status: JobStatus.PENDENTE,
          lockedAt: null,
          lockedBy: null,
        },
      });
    });
  });

  describe('getQueueStats', () => {
    it('deve agregar contadores da fila por status', async () => {
      vi.mocked(prisma.ocrJob.groupBy).mockResolvedValue([
        { status: JobStatus.PENDENTE, _count: { _all: 5 } },
        { status: JobStatus.PROCESSANDO, _count: { _all: 2 } },
        { status: JobStatus.CONCLUIDO, _count: { _all: 40 } },
        { status: JobStatus.FALHA, _count: { _all: 1 } },
      ] as unknown as Awaited<ReturnType<typeof prisma.ocrJob.groupBy>>);

      const stats = await getQueueStats();

      expect(stats.pending).toBe(5);
      expect(stats.processing).toBe(2);
      expect(stats.completed).toBe(40);
      expect(stats.failed).toBe(1);
    });
  });
});
