import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ReleaseService } from '../src/lib/services/release-service';
import { prisma } from '../src/lib/db';

vi.mock('../src/lib/db', () => ({
  prisma: {
    release: {
      upsert: vi.fn(),
      findFirst: vi.fn(),
    },
    controlAuditLog: {
      create: vi.fn(),
    },
  },
}));

describe('Release Service (Update Channel Registry)', () => {
  const service = new ReleaseService();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('publica uma release no catálogo e registra auditoria', async () => {
    vi.mocked(prisma.release.upsert).mockResolvedValueOnce({
      id: 'rel_1',
      version: '1.5.0',
      channel: 'STABLE',
      criticality: 'RECOMMENDED',
      releaseNotes: 'Melhorias no OCR e novo motor de licenças.',
    } as never);

    const rel = await service.publishRelease({
      version: '1.5.0',
      channel: 'STABLE',
      criticality: 'RECOMMENDED',
      releaseNotes: 'Melhorias no OCR e novo motor de licenças.',
    }, 'engenharia@proempresa.com.br');

    expect(rel.version).toBe('1.5.0');
    expect(prisma.release.upsert).toHaveBeenCalled();
    expect(prisma.controlAuditLog.create).toHaveBeenCalled();
  });

  it('detecta que há atualização disponível quando a versão atual é inferior à mais recente', async () => {
    vi.mocked(prisma.release.findFirst).mockResolvedValueOnce({
      id: 'rel_latest',
      version: '1.5.0',
      channel: 'STABLE',
      criticality: 'CRITICAL_SECURITY',
      releaseNotes: 'Correções urgentes de segurança.',
    } as never);

    const check = await service.checkRelease('1.4.0', 'STABLE');
    expect(check.updateAvailable).toBe(true);
    expect(check.latestVersion).toBe('1.5.0');
  });

  it('informa que a versão está em dia quando coincide com a última release', async () => {
    vi.mocked(prisma.release.findFirst).mockResolvedValueOnce({
      id: 'rel_latest',
      version: '1.5.0',
      channel: 'STABLE',
    } as never);

    const check = await service.checkRelease('1.5.0', 'STABLE');
    expect(check.updateAvailable).toBe(false);
  });
});
