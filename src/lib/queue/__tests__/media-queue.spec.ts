import { describe, it, expect, beforeEach } from 'vitest';
import { mockClient } from 'aws-sdk-client-mock';
import { S3Client, PutObjectCommand, GetObjectCommand, type GetObjectCommandOutput } from '@aws-sdk/client-s3';
import { mediaQueue } from '@/lib/queue/media-queue';
import { MediaJobStatus, StorageFolder } from '@/lib/storage/contracts';

const s3 = mockClient(S3Client);

describe('MediaProcessingQueue', () => {
  beforeEach(() => {
    s3.reset();
    s3.on(PutObjectCommand).resolves({});
    s3.on(GetObjectCommand).resolves({
      Body: {
        transformToByteArray: async () => new Uint8Array([1, 2, 3]),
      } as unknown as GetObjectCommandOutput['Body'],
    });
  });

  it('enfileira um job e retorna status MediaJobStatus.QUEUED ou PROCESSING', () => {
    const job = mediaQueue.enqueue({
      originalKey: 'acervos/teste.jpg',
      folderCategory: StorageFolder.ACERVOS,
      mimeType: 'image/jpeg',
      originalName: 'teste.jpg',
      sizeBytes: 1024,
    });

    expect(job.id).toBeDefined();
    expect([MediaJobStatus.QUEUED, MediaJobStatus.PROCESSING]).toContain(job.status);
    expect(job.folderCategory).toBe(StorageFolder.ACERVOS);
    expect(job.attempts).toBeGreaterThanOrEqual(0);
  });

  it('processa SVG imediatamente sem conversão raster', async () => {
    const svgBuffer = Buffer.from('<svg><rect width="10" height="10"/></svg>', 'utf8');
    const result = await mediaQueue.processImmediately(
      svgBuffer,
      'colecoes/capa.svg',
      StorageFolder.COLECOES,
      'capa.svg'
    );

    expect(result).toBeDefined();
    expect(result?.thumbnailUrl).toBe('/api/media/colecoes/capa.svg');
  });

  it('retorna o status detalhado da fila', () => {
    const status = mediaQueue.getDetailedStatus();
    expect(status).toHaveProperty('stats');
    expect(status.stats).toHaveProperty('pending');
    expect(status.stats).toHaveProperty('activeWorkers');
    expect(status.stats).toHaveProperty('concurrencyLimit');
    expect(status.stats).toHaveProperty('completed');
    expect(status.stats).toHaveProperty('failed');
    expect(Array.isArray(status.queued)).toBe(true);
    expect(Array.isArray(status.active)).toBe(true);
    expect(Array.isArray(status.history)).toBe(true);
  });

  it('permite limpar o histórico da fila', () => {
    mediaQueue.clearHistory();
    const status = mediaQueue.getDetailedStatus();
    expect(status.history.length).toBe(0);
    expect(status.stats.completed).toBe(0);
    expect(status.stats.failed).toBe(0);
  });
});
