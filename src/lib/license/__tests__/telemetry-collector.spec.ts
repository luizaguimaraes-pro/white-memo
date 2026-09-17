import { describe, it, expect, vi, beforeEach } from 'vitest';
import { collectInstanceTelemetry, dispatchHeartbeat } from '../telemetry-collector';
import { prisma } from '@/lib/db';

vi.mock('@/lib/db', () => ({
  prisma: {
    item: { count: vi.fn() },
    group: { count: vi.fn() },
    collection: { count: vi.fn() },
    user: { count: vi.fn() },
    ocrJob: { count: vi.fn() },
    mediaFile: { findMany: vi.fn() },
  },
}));

describe('Telemetry Collector (White Memo -> Control Plane)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('coleta métricas agregadas da instância local com sucesso', async () => {
    vi.mocked(prisma.item.count).mockResolvedValue(150);
    vi.mocked(prisma.group.count).mockResolvedValue(5);
    vi.mocked(prisma.collection.count).mockResolvedValue(12);
    vi.mocked(prisma.user.count).mockResolvedValue(8);
    vi.mocked(prisma.ocrJob.count).mockResolvedValue(0);
    vi.mocked(prisma.mediaFile.findMany).mockResolvedValue([
      { sizeBytes: BigInt(1024 * 1024 * 50) },
      { sizeBytes: BigInt(1024 * 1024 * 25) },
    ] as never);

    const metrics = await collectInstanceTelemetry();

    expect(metrics.itemCount).toBe(150);
    expect(metrics.groupCount).toBe(5);
    expect(metrics.collectionCount).toBe(12);
    expect(metrics.userCount).toBe(8);
    expect(metrics.storageBytes).toBe(75 * 1024 * 1024);
    expect(metrics.dbHealthy).toBe(true);
    expect(metrics.storageHealthy).toBe(true);
  });

  it('transmite heartbeat para o Control Plane via HTTP POST e processa resposta com diretivas', async () => {
    vi.mocked(prisma.item.count).mockResolvedValue(8420);
    vi.mocked(prisma.group.count).mockResolvedValue(12);
    vi.mocked(prisma.collection.count).mockResolvedValue(34);
    vi.mocked(prisma.user.count).mockResolvedValue(15);
    vi.mocked(prisma.ocrJob.count).mockResolvedValue(0);
    vi.mocked(prisma.mediaFile.findMany).mockResolvedValue([] as never);

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        status: 'ACTIVE',
        directives: { killswitch: false, readOnly: false, maintenance: false },
        serverTime: new Date().toISOString(),
      }),
    });
    global.fetch = mockFetch;

    const result = await dispatchHeartbeat('http://localhost:3010', 'WMEMO-2026-D556-6E27', {
      hostname: 'memoria.abipem.org.br',
      appVersion: '1.5.0',
    });

    expect(result.success).toBe(true);
    expect(mockFetch).toHaveBeenCalledTimes(1);

    const [calledUrl, requestInit] = mockFetch.mock.calls[0];
    expect(calledUrl).toBe('http://localhost:3010/api/v1/heartbeat');
    expect(requestInit.method).toBe('POST');

    const parsedBody = JSON.parse(requestInit.body);
    expect(parsedBody.licenseKey).toBe('WMEMO-2026-D556-6E27');
    expect(parsedBody.hostname).toBe('memoria.abipem.org.br');
    expect(parsedBody.appVersion).toBe('1.5.0');
    expect(parsedBody.instanceFingerprint).toMatch(/^[0-9a-f]{64}$/);
    expect(parsedBody.nonce).toBeDefined();
    expect(parsedBody.timestamp).toBeDefined();
    expect(parsedBody.metrics.itemCount).toBe(8420);
  });

  it('trata graciosamente respostas de erro ou licença rejeitada', async () => {
    vi.mocked(prisma.item.count).mockResolvedValue(10);
    vi.mocked(prisma.group.count).mockResolvedValue(1);
    vi.mocked(prisma.collection.count).mockResolvedValue(1);
    vi.mocked(prisma.user.count).mockResolvedValue(1);
    vi.mocked(prisma.ocrJob.count).mockResolvedValue(0);
    vi.mocked(prisma.mediaFile.findMany).mockResolvedValue([] as never);

    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({
        status: 'REJECTED',
        error: 'Licença revogada',
      }),
    });

    const result = await dispatchHeartbeat('http://localhost:3010', 'WMEMO-INVALID-KEY');
    expect(result.success).toBe(false);
    expect(result.status).toBe(403);
  });
});
