import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mockClient } from 'aws-sdk-client-mock';
import { S3Client, HeadBucketCommand } from '@aws-sdk/client-s3';
import { prisma } from '@/lib/db';
import { GET } from '../route';

const s3 = mockClient(S3Client);

vi.mock('@/lib/db', () => ({
  prisma: {
    $queryRaw: vi.fn(),
  },
}));

vi.mock('@/lib/queue/email-task-queue', () => ({
  emailTaskQueue: {
    getDetailedStatus: vi.fn().mockReturnValue({
      stats: {
        pending: 2,
        activeWorkers: 1,
        completed: 10,
        failed: 0,
      },
    }),
  },
}));

vi.mock('@/lib/queue/media-queue', () => ({
  mediaQueue: {
    getDetailedStatus: vi.fn().mockReturnValue({
      stats: {
        pending: 0,
        activeWorkers: 0,
        completed: 45,
        failed: 1,
      },
    }),
  },
}));

describe('GET /api/health', () => {
  beforeEach(() => {
    s3.reset();
    vi.clearAllMocks();
  });

  it('retorna HTTP 200 com status healthy quando banco e storage estão operacionais', async () => {
    vi.mocked(prisma.$queryRaw).mockResolvedValueOnce([{ '?column?': 1 }] as never);
    s3.on(HeadBucketCommand).resolves({});

    const res = await GET();
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.status).toBe('healthy');
    expect(body.services.database.status).toBe('up');
    expect(body.services.storage.status).toBe('up');
    expect(body.services.queues.email.pending).toBe(2);
    expect(body.services.queues.media.completed).toBe(45);
    expect(res.headers.get('Cache-Control')).toContain('no-store');
    expect(res.headers.get('X-Response-Time-Ms')).toBeDefined();
  });

  it('retorna HTTP 503 com status unhealthy se o banco de dados falhar', async () => {
    vi.mocked(prisma.$queryRaw).mockRejectedValueOnce(new Error('Connection terminated'));
    s3.on(HeadBucketCommand).resolves({});

    const res = await GET();
    expect(res.status).toBe(503);

    const body = await res.json();
    expect(body.status).toBe('unhealthy');
    expect(body.services.database.status).toBe('down');
    expect(body.services.database.error).toContain('Connection terminated');
    expect(body.services.storage.status).toBe('up');
  });

  it('retorna HTTP 503 com status unhealthy se o storage falhar', async () => {
    vi.mocked(prisma.$queryRaw).mockResolvedValueOnce([{ '?column?': 1 }] as never);
    s3.on(HeadBucketCommand).rejects(new Error('BucketNotFound'));

    const res = await GET();
    expect(res.status).toBe(503);

    const body = await res.json();
    expect(body.status).toBe('unhealthy');
    expect(body.services.database.status).toBe('up');
    expect(body.services.storage.status).toBe('down');
    expect(body.services.storage.error).toContain('BucketNotFound');
  });

  it('oculta telemetria interna (uptimeSeconds e services) para chamadas externas em produção', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    try {
      vi.mocked(prisma.$queryRaw).mockResolvedValueOnce([{ '?column?': 1 }] as never);
      s3.on(HeadBucketCommand).resolves({});

      const externalReq = new Request('https://acervo.instituicao.org.br/api/health', {
        headers: { 'x-forwarded-for': '198.51.100.77' },
      });

      const res = await GET(externalReq);
      expect(res.status).toBe(200);

      const body = await res.json();
      expect(body.status).toBe('healthy');
      expect(body.timestamp).toBeDefined();
      expect(body.uptimeSeconds).toBeUndefined();
      expect(body.services).toBeUndefined();
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
