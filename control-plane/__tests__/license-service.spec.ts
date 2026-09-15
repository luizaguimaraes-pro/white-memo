import { describe, it, expect, vi, beforeEach } from 'vitest';
import { LicenseService } from '../src/lib/services/license-service';
import { generateEd25519KeyPair } from '../src/lib/crypto/license-crypto';
import { prisma } from '../src/lib/db';

vi.mock('../src/lib/db', () => ({
  prisma: {
    client: {
      findUnique: vi.fn(),
    },
    license: {
      create: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    instance: {
      updateMany: vi.fn(),
    },
    controlAuditLog: {
      create: vi.fn(),
    },
  },
}));

describe('License Service (Control Plane)', () => {
  const service = new LicenseService();
  const keys = generateEd25519KeyPair();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('emite uma licença assinada Ed25519 para um cliente ativo', async () => {
    vi.mocked(prisma.client.findUnique).mockResolvedValueOnce({
      id: 'cli_123',
      name: 'Instituto Histórico',
      slug: 'instituto-historico',
      status: 'ACTIVE',
    } as never);

    vi.mocked(prisma.license.create).mockImplementationOnce((args: unknown) => {
      const data = (args as { data: Record<string, unknown> }).data;
      return Promise.resolve({
        ...data,
        id: 'lic_created_1',
        createdAt: new Date(),
        updatedAt: new Date(),
      }) as never;
    });

    const result = await service.issueLicense(
      {
        clientId: 'cli_123',
        plan: 'PRO',
        validUntil: new Date(Date.now() + 1000 * 60 * 60 * 24 * 90).toISOString(),
        gracePeriodDays: 15,
        maxItems: 25000,
        maxStorageGb: 50,
        maxUsers: 10,
        features: { ocrDeepSearch: true, auditChain: true, customDomain: true, voiceReading: true, apiAccess: true },
        allowedDomains: ['instituto.org.br'],
      },
      'admin@proempresa.com.br',
      keys
    );

    expect(result.license.licenseKey).toMatch(/^WMEMO-\d{4}-[A-F0-9]{4}-[A-F0-9]{4}$/);
    expect(result.token.split('.')).toHaveLength(3);
    expect(result.payload.clientSlug).toBe('instituto-historico');
    expect(prisma.license.create).toHaveBeenCalled();
    expect(prisma.controlAuditLog.create).toHaveBeenCalled();
  });

  it('impede emissão de licença para cliente bloqueado', async () => {
    vi.mocked(prisma.client.findUnique).mockResolvedValueOnce({
      id: 'cli_999',
      name: 'Inadimplente Ltda',
      slug: 'inadimplente',
      status: 'BLOCKED',
    } as never);

    await expect(
      service.issueLicense(
        {
          clientId: 'cli_999',
          plan: 'PRO',
          validUntil: new Date().toISOString(),
          gracePeriodDays: 15,
          maxItems: 1000,
          maxStorageGb: 5,
          maxUsers: 2,
          features: { ocrDeepSearch: true, auditChain: true, customDomain: true, voiceReading: true, apiAccess: true },
          allowedDomains: ['*'],
        },
        'admin@proempresa.com.br',
        keys
      )
    ).rejects.toThrow('bloqueado administrativamente');
  });

  it('revoga uma licença e atualiza status das instâncias (Killswitch)', async () => {
    vi.mocked(prisma.license.update).mockResolvedValueOnce({
      id: 'lic_abc',
      licenseKey: 'WMEMO-2026-ABCD-1234',
      status: 'REVOKED',
      client: { name: 'Cliente X' },
    } as never);

    const revoked = await service.revokeLicense('lic_abc', 'Fim de contrato', 'diretoria@proempresa.com.br');
    expect(revoked.status).toBe('REVOKED');
    expect(prisma.instance.updateMany).toHaveBeenCalledWith({
      where: { licenseId: 'lic_abc' },
      data: { status: 'UNLICENSED' },
    });
    expect(prisma.controlAuditLog.create).toHaveBeenCalled();
  });
});
