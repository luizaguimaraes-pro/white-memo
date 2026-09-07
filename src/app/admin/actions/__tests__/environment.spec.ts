import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockAdminUser = {
  id: 'admin_master_1',
  name: 'Admin Master',
  email: 'admin@instituicao.gov.br',
  role: 'ADMIN' as const,
};

vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
}));

const mockRequireRole = vi.fn().mockResolvedValue(mockAdminUser);
const mockAudit = vi.fn().mockResolvedValue({ id: 'audit_log_env' });

vi.mock('@/lib/auth', () => ({
  requireRole: (...args: unknown[]) => mockRequireRole(...args),
  CAN_MANAGE_USERS: ['ADMIN'],
  audit: (...args: unknown[]) => mockAudit(...args),
}));

const mockGetSystemSetting = vi.fn();
const mockSetSystemSetting = vi.fn();

vi.mock('@/lib/system-settings', () => ({
  getSystemSetting: (...args: unknown[]) => mockGetSystemSetting(...args),
  setSystemSetting: (...args: unknown[]) => mockSetSystemSetting(...args),
}));

const mockUpdateEnvFile = vi.fn().mockResolvedValue({
  success: true,
  updatedKeys: ['APP_URL', 'PORT'],
  backupCreated: true,
  diskWritten: true,
});

vi.mock('@/lib/env-manager', () => ({
  updateEnvFile: (...args: unknown[]) => mockUpdateEnvFile(...args),
  isEnvDiskWritable: vi.fn().mockResolvedValue(true),
  getEnvFilePath: vi.fn().mockReturnValue('/app/.env'),
}));

import {
  getEnvironmentSettingsAction,
  updateEnvironmentSettingsAction,
} from '../environment';

describe('Admin Environment Server Actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getEnvironmentSettingsAction', () => {
    it('deve retornar as configurações ativas sem vazar o segredo completo do S3', async () => {
      mockGetSystemSetting.mockResolvedValue({ updatedAt: '2026-09-06T10:00:00Z' });

      const result = await getEnvironmentSettingsAction();

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.port).toBeDefined();
        expect(result.data.logLevel).toBeDefined();
        expect(result.data.s3Endpoint).toBeDefined();
        expect(result.data.isDiskWritable).toBe(true);
        expect((result.data as unknown as Record<string, unknown>).s3SecretKey).toBeUndefined();
      }
    });
  });

  describe('updateEnvironmentSettingsAction', () => {
    it('deve validar os campos com Zod, atualizar o .env e auditar a operação', async () => {
      mockSetSystemSetting.mockResolvedValue(undefined);

      const payload = {
        siteUrl: 'https://memoria.instituicao.gov.br',
        port: 3000,
        logLevel: 'info',
        s3Endpoint: 'http://localhost:9000',
        s3Region: 'us-east-1',
        s3BucketName: 'whitememo-local',
        s3AccessKey: 'admin',
        s3SecretKey: 'novoSegredo123',
      };

      const result = await updateEnvironmentSettingsAction(payload);

      expect(result.success).toBe(true);
      expect(mockUpdateEnvFile).toHaveBeenCalledTimes(1);
      const passedUpdates = mockUpdateEnvFile.mock.calls[0][0];
      expect(passedUpdates.APP_URL).toBe('https://memoria.instituicao.gov.br');
      expect(passedUpdates.PORT).toBe('3000');
      expect(passedUpdates.S3_SECRET_KEY).toBe('novoSegredo123');

      expect(mockAudit).toHaveBeenCalledTimes(1);
      const auditPayload = mockAudit.mock.calls[0][0];
      expect(auditPayload.action).toBe('CONFIGURACAO_AMBIENTE_ATUALIZADA');
      expect(auditPayload.after.siteUrl).toBe('https://memoria.instituicao.gov.br');
    });

    it('deve rejeitar entradas com URLs ou portas inválidas', async () => {
      const payload = {
        siteUrl: 'url-invalida-sem-protocolo',
        port: -1,
        logLevel: 'info',
        s3Endpoint: 'invalido',
        s3Region: 'us-east-1',
        s3BucketName: 'INVALID_BUCKET_NAME_WITH_CAPS',
        s3AccessKey: '',
      };

      const result = await updateEnvironmentSettingsAction(payload);

      expect(result.success).toBe(false);
      expect(mockUpdateEnvFile).not.toHaveBeenCalled();
      expect(mockAudit).not.toHaveBeenCalled();
    });
  });
});
