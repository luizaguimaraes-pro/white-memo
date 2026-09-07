import { describe, it, expect, vi, beforeEach } from 'vitest';
import fs from 'node:fs/promises';
import { prisma } from '@/lib/db';
import {
  formatBytes,
  getDiskUsageStats,
  getDatabaseStats,
  getStorageProviderStats,
  getStorageDiagnostics,
} from '../diagnostics';

vi.mock('@/lib/db', () => ({
  prisma: {
    $queryRaw: vi.fn(),
    mediaFile: {
      count: vi.fn(),
    },
    item: {
      count: vi.fn(),
    },
    collection: {
      count: vi.fn(),
    },
  },
}));

vi.mock('@/lib/logger', () => ({
  logger: {
    warn: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

describe('Storage Diagnostics Module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('formatBytes', () => {
    it('formata 0 ou valores negativos corretamente', () => {
      expect(formatBytes(0)).toBe('0 B');
      expect(formatBytes(-100)).toBe('0 B');
    });

    it('formata bytes, kilobytes, megabytes e gigabytes com precisão', () => {
      expect(formatBytes(500)).toBe('500 B');
      expect(formatBytes(1024)).toBe('1 KB');
      expect(formatBytes(1024 * 1024 * 5.5)).toBe('5.5 MB');
      expect(formatBytes(1024 * 1024 * 1024 * 40)).toBe('40 GB');
    });
  });

  describe('getDiskUsageStats', () => {
    it('calcula métricas de disco e classifica status como healthy quando abaixo de 70%', async () => {
      vi.spyOn(fs, 'statfs').mockResolvedValueOnce({
        blocks: BigInt(100),
        bavail: BigInt(60),
        bsize: BigInt(1000),
      } as unknown as ReturnType<typeof fs.statfs> extends Promise<infer T> ? T : never);

      const stats = await getDiskUsageStats('/');
      expect(stats.totalBytes).toBe(100000);
      expect(stats.freeBytes).toBe(60000);
      expect(stats.usedBytes).toBe(40000);
      expect(stats.usagePercent).toBe(40);
      expect(stats.status).toBe('healthy');
    });

    it('classifica status como warning quando uso de disco está entre 70% e 84%', async () => {
      vi.spyOn(fs, 'statfs').mockResolvedValueOnce({
        blocks: BigInt(100),
        bavail: BigInt(25),
        bsize: BigInt(1000),
      } as unknown as ReturnType<typeof fs.statfs> extends Promise<infer T> ? T : never);

      const stats = await getDiskUsageStats('/');
      expect(stats.usagePercent).toBe(75);
      expect(stats.status).toBe('warning');
    });

    it('classifica status como critical quando uso de disco é igual ou superior a 85%', async () => {
      vi.spyOn(fs, 'statfs').mockResolvedValueOnce({
        blocks: BigInt(100),
        bavail: BigInt(10),
        bsize: BigInt(1000),
      } as unknown as ReturnType<typeof fs.statfs> extends Promise<infer T> ? T : never);

      const stats = await getDiskUsageStats('/');
      expect(stats.usagePercent).toBe(90);
      expect(stats.status).toBe('critical');
    });

    it('retorna fallback seguro em caso de erro na chamada do fs.statfs', async () => {
      vi.spyOn(fs, 'statfs').mockRejectedValueOnce(new Error('Permissão negada'));

      const stats = await getDiskUsageStats('/inexistente');
      expect(stats.totalBytes).toBe(0);
      expect(stats.freeBytes).toBe(0);
      expect(stats.status).toBe('healthy');
    });
  });

  describe('getDatabaseStats', () => {
    it('retorna tamanho do banco e contagem de entidades com sucesso', async () => {
      vi.mocked(prisma.$queryRaw).mockResolvedValueOnce([{ bytes: BigInt(52428800) }]);
      vi.mocked(prisma.mediaFile.count).mockResolvedValueOnce(350);
      vi.mocked(prisma.item.count).mockResolvedValueOnce(180);
      vi.mocked(prisma.collection.count).mockResolvedValueOnce(12);

      const dbStats = await getDatabaseStats();
      expect(dbStats.databaseSizeBytes).toBe(52428800);
      expect(dbStats.mediaCount).toBe(350);
      expect(dbStats.itemCount).toBe(180);
      expect(dbStats.collectionCount).toBe(12);
    });
  });

  describe('getStorageProviderStats', () => {
    it('detecta MinIO local quando endpoint contém localhost ou 9000', () => {
      const originalEndpoint = process.env.S3_ENDPOINT;
      process.env.S3_ENDPOINT = 'http://localhost:9000';

      const provider = getStorageProviderStats();
      expect(provider.isLocalMinio).toBe(true);

      process.env.S3_ENDPOINT = originalEndpoint;
    });

    it('detecta S3 em nuvem quando endpoint for externo', () => {
      const originalEndpoint = process.env.S3_ENDPOINT;
      process.env.S3_ENDPOINT = 'https://s3.us-east-1.amazonaws.com';

      const provider = getStorageProviderStats();
      expect(provider.isLocalMinio).toBe(false);

      process.env.S3_ENDPOINT = originalEndpoint;
    });
  });

  describe('getStorageDiagnostics', () => {
    it('agrega disco, banco de dados e provedor de armazenamento', async () => {
      vi.spyOn(fs, 'statfs').mockResolvedValueOnce({
        blocks: BigInt(100),
        bavail: BigInt(50),
        bsize: BigInt(1024),
      } as unknown as ReturnType<typeof fs.statfs> extends Promise<infer T> ? T : never);

      vi.mocked(prisma.$queryRaw).mockResolvedValueOnce([{ bytes: 1048576 }]);
      vi.mocked(prisma.mediaFile.count).mockResolvedValueOnce(10);
      vi.mocked(prisma.item.count).mockResolvedValueOnce(5);
      vi.mocked(prisma.collection.count).mockResolvedValueOnce(2);

      const diag = await getStorageDiagnostics('/');
      expect(diag.disk.usagePercent).toBe(50);
      expect(diag.database.mediaCount).toBe(10);
      expect(diag.storage.bucketName).toBeDefined();
      expect(diag.timestamp).toBeDefined();
    });
  });
});
