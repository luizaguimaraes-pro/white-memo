import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TelemetryService } from '../src/lib/services/telemetry-service';
import { generateEd25519KeyPair, signLicensePayload, type LicensePayload } from '../src/lib/crypto/license-crypto';
import { prisma } from '../src/lib/db';

vi.mock('../src/lib/db', () => ({
  prisma: {
    license: {
      findUnique: vi.fn(),
    },
    instance: {
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    telemetrySnapshot: {
      create: vi.fn(),
    },
    release: {
      findFirst: vi.fn(),
    },
  },
}));

describe('Telemetry Service (Heartbeat & Directives)', () => {
  const service = new TelemetryService();
  const { privateKeyPem, publicKeyPem } = generateEd25519KeyPair();

  beforeEach(() => {
    process.env.CONTROL_PLANE_PRIVATE_KEY = privateKeyPem;
    process.env.CONTROL_PLANE_PUBLIC_KEY = publicKeyPem;
    vi.clearAllMocks();
  });

  const payload: LicensePayload = {
    licenseId: 'lic_telemetry_1',
    licenseKey: 'WMEMO-2026-TELEM-0001',
    clientSlug: 'abipem',
    clientName: 'ABIPEM',
    plan: 'ENTERPRISE',
    validFrom: new Date(Date.now() - 1000 * 60).toISOString(),
    validUntil: new Date(Date.now() + 1000 * 60 * 60 * 24 * 60).toISOString(),
    gracePeriodDays: 15,
    maxItems: 100000,
    maxStorageGb: 200,
    maxUsers: 50,
    features: { ocrDeepSearch: true, auditChain: true, customDomain: true, voiceReading: true, apiAccess: true },
    allowedDomains: ['*'],
    issuedAt: new Date().toISOString(),
    issuer: 'White Memo Control Plane Test',
  };

  const validToken = signLicensePayload(payload, privateKeyPem);

  it('processa heartbeat com sucesso e retorna diretivas operacionais normais', async () => {
    vi.mocked(prisma.license.findUnique).mockResolvedValueOnce({
      id: 'lic_telemetry_1',
      licenseKey: 'WMEMO-2026-TELEM-0001',
      token: validToken,
      clientId: 'cli_abipem',
      status: 'ACTIVE',
      maxItems: 100000,
      maxStorageGb: 200,
      features: JSON.stringify(payload.features),
      client: { name: 'ABIPEM' },
    } as never);

    vi.mocked(prisma.instance.findFirst).mockResolvedValueOnce({
      id: 'inst_1',
      hostname: 'memoria.abipem.org.br',
    } as never);

    vi.mocked(prisma.instance.update).mockResolvedValueOnce({
      id: 'inst_1',
      status: 'ONLINE',
    } as never);

    vi.mocked(prisma.release.findFirst).mockResolvedValueOnce({
      version: '1.5.0',
      channel: 'STABLE',
    } as never);

    const res = await service.processHeartbeat({
      licenseKey: 'WMEMO-2026-TELEM-0001',
      hostname: 'memoria.abipem.org.br',
      appVersion: '1.4.2',
      metrics: {
        itemCount: 4500,
        groupCount: 4,
        collectionCount: 12,
        storageBytes: 10 * 1024 * 1024 * 1024, // 10 GB
        userCount: 8,
        dbHealthy: true,
        storageHealthy: true,
        ocrJobsPending: 0,
        systemUptimeSeconds: 3600,
      },
    }, '189.100.20.10');

    expect(res.status).toBe('OK');
    expect(res.directives.killswitch).toBe(false);
    expect(res.directives.licenseStatus).toBe('ACTIVE');
    expect(res.directives.updateAvailable).toBe(true);
    expect(res.directives.latestVersion).toBe('1.5.0');
    expect(prisma.telemetrySnapshot.create).toHaveBeenCalled();
  });

  it('aciona killswitch imediatamente se a licença estiver revogada', async () => {
    vi.mocked(prisma.license.findUnique).mockResolvedValueOnce({
      id: 'lic_revoked',
      licenseKey: 'WMEMO-2026-REVOKED',
      token: validToken,
      clientId: 'cli_x',
      status: 'REVOKED',
      revocationReason: 'Cancelamento judicial',
      maxItems: 100,
      maxStorageGb: 1,
      features: '{}',
      client: { name: 'Cliente Revogado' },
    } as never);

    vi.mocked(prisma.instance.findFirst).mockResolvedValueOnce(null);
    vi.mocked(prisma.instance.create).mockResolvedValueOnce({ id: 'inst_new' } as never);

    const res = await service.processHeartbeat({
      licenseKey: 'WMEMO-2026-REVOKED',
      hostname: 'pirata.org',
      appVersion: '1.0.0',
      metrics: {
        itemCount: 10,
        groupCount: 1,
        collectionCount: 1,
        storageBytes: 100,
        userCount: 1,
        dbHealthy: true,
        storageHealthy: true,
        ocrJobsPending: 0,
        systemUptimeSeconds: 100,
      },
    });

    expect(res.status).toBe('REJECTED');
    expect(res.directives.killswitch).toBe(true);
    expect(res.directives.licenseStatus).toBe('REVOKED');
    expect(res.directives.warnings[0]).toContain('Cancelamento judicial');
  });
});
