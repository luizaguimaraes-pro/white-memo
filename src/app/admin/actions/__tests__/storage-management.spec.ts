import { describe, it, expect, vi, beforeEach } from 'vitest';
import { requireRole, audit } from '@/lib/auth';
import { revalidatePath } from 'next/cache';
import {
  getStorageDiagnosticsAction,
  runStorageCleanupAction,
} from '../storage-management';
import * as diagModule from '@/lib/storage/diagnostics';
import * as gcModule from '@/lib/storage/garbage-collector';

vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  requireRole: vi.fn(),
  CAN_MANAGE_USERS: 'CAN_MANAGE_USERS',
  audit: vi.fn(),
}));

vi.mock('@/lib/logger', () => ({
  logger: {
    warn: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

describe('Storage Management Server Actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getStorageDiagnosticsAction', () => {
    it('retorna diagnóstico com sucesso para administradores autorizados', async () => {
      vi.mocked(requireRole).mockResolvedValueOnce({
        id: 'admin-1',
        email: 'admin@memoria.gov.br',
        role: 'ADMIN',
      } as never);

      vi.spyOn(diagModule, 'getStorageDiagnostics').mockResolvedValueOnce({
        disk: {
          totalBytes: 1000000,
          usedBytes: 400000,
          freeBytes: 600000,
          usagePercent: 40,
          status: 'healthy',
        },
        database: {
          databaseSizeBytes: 50000,
          mediaCount: 10,
          itemCount: 5,
          collectionCount: 2,
        },
        storage: {
          endpoint: 'http://localhost:9000',
          bucketName: 'whitememo-local',
          region: 'us-east-1',
          isLocalMinio: true,
        },
        timestamp: '2026-09-06T12:00:00.000Z',
      });

      const res = await getStorageDiagnosticsAction();
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.disk.usagePercent).toBe(40);
        expect(res.data.storage.isLocalMinio).toBe(true);
      }
    });

    it('rejeita requisição quando usuário não possui privilégios de administração', async () => {
      vi.mocked(requireRole).mockRejectedValueOnce(new Error('Acesso negado'));

      const res = await getStorageDiagnosticsAction();
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error).toBe('Acesso negado');
      }
    });
  });

  describe('runStorageCleanupAction', () => {
    it('executa higienização, registra auditoria imutável e revalida a rota do ambiente', async () => {
      vi.mocked(requireRole).mockResolvedValueOnce({
        id: 'admin-1',
        email: 'admin@memoria.gov.br',
        role: 'ADMIN',
      } as never);

      vi.spyOn(gcModule, 'runStorageCleanup').mockResolvedValueOnce({
        scannedCount: 20,
        deletedCount: 4,
        preservedCount: 16,
        freedBytes: 15728640,
        errors: [],
      });

      const res = await runStorageCleanupAction({ dryRun: false });
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.deletedCount).toBe(4);
        expect(res.data.freedBytes).toBe(15728640);
      }

      expect(audit).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'admin-1',
          action: 'HIGIENIZACAO_STORAGE_EXECUTADA',
          after: expect.objectContaining({
            deletedCount: 4,
            freedBytes: 15728640,
          }),
        })
      );

      expect(revalidatePath).toHaveBeenCalledWith('/admin/ambiente');
    });
  });
});
