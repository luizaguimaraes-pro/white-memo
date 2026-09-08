import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockAdminUser = {
  id: 'admin_123',
  name: 'Administrador Master',
  email: 'admin@instituicao.gov.br',
  role: 'ADMIN' as const,
};

vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
}));

const mockRequireRole = vi.fn().mockResolvedValue(mockAdminUser);
const mockAudit = vi.fn().mockResolvedValue({ id: 'audit_log_1' });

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

const mockGetTenantConfig = vi.fn().mockResolvedValue({
  institution: { name: 'Centro Cultural de Memória' },
});

vi.mock('@/lib/brand/tenant', () => ({
  getTenantConfig: () => mockGetTenantConfig(),
}));

vi.mock('@/lib/security/encryption', () => ({
  encryptSecret: vi.fn((s: string) => `cifrado_${s}`),
}));

const mockVerifySmtp = vi.fn();
vi.mock('@/lib/email/dispatcher', () => ({
  verifySmtpConnectionAndSendTest: (...args: unknown[]) => mockVerifySmtp(...args),
}));

const mockCheckDns = vi.fn();
vi.mock('@/lib/email/dns-verifier', () => ({
  checkDomainDnsHealth: (...args: unknown[]) => mockCheckDns(...args),
}));

import {
  getEmailSettingsAction,
  saveEmailSettingsAction,
  testEmailSettingsAction,
  verifyDomainDnsAction,
  enqueueTestEmailAction,
  enqueueVerifyDnsAction,
  getEmailTaskStatusAction,
} from '../email';
import {
  emailTaskQueue,
  EmailTaskType,
  EmailTaskStatus,
} from '@/lib/queue/email-task-queue';

describe('Admin Email Server Actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetTenantConfig.mockResolvedValue({
      institution: { name: 'Centro Cultural de Memória' },
    });
  });

  describe('getEmailSettingsAction', () => {
    it('deve retornar a configuração salva sem expor a senha criptografada', async () => {
      mockGetSystemSetting.mockResolvedValue({
        enabled: true,
        host: 'smtp.empresa.com',
        port: 587,
        security: 'TLS',
        authRequired: true,
        user: 'smtp_user',
        encryptedPass: 'segredo_cifrado',
        fromName: 'Centro Cultural',
        fromEmail: 'noreply@empresa.com',
      });

      const result = await getEmailSettingsAction();

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.hasPassword).toBe(true);
        expect(result.data.host).toBe('smtp.empresa.com');
        expect(result.data.user).toBe('smtp_user');
        // Garante que o campo encryptedPass ou pass não foi vazado no objeto de retorno
        expect((result.data as unknown as Record<string, unknown>).encryptedPass).toBeUndefined();
        expect((result.data as unknown as Record<string, unknown>).pass).toBeUndefined();
      }
    });

    it('deve retornar valores padrão quando não houver configuração salva', async () => {
      mockGetSystemSetting.mockResolvedValue(null);
      const originalFromName = process.env.SMTP_FROM_NAME;
      delete process.env.SMTP_FROM_NAME;

      try {
        const result = await getEmailSettingsAction();

        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data.enabled).toBe(false);
          expect(result.data.port).toBe(587);
          expect(result.data.security).toBe('TLS');
          expect(result.data.fromName).toBe('Centro Cultural de Memória');
          expect(result.data.hasPassword).toBe(false);
        }
      } finally {
        if (originalFromName !== undefined) {
          process.env.SMTP_FROM_NAME = originalFromName;
        }
      }
    });

    it('deve carregar os dados padrão do .env quando não houver registro no banco', async () => {
      mockGetSystemSetting.mockResolvedValue(null);
      const originalHost = process.env.SMTP_HOST;
      const originalPort = process.env.SMTP_PORT;
      const originalUser = process.env.SMTP_USER;

      try {
        process.env.SMTP_HOST = 'smtp.env-server.com';
        process.env.SMTP_PORT = '587';
        process.env.SMTP_USER = 'env_user';

        const result = await getEmailSettingsAction();
        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data.configSource).toBe('env');
          expect(result.data.host).toBe('smtp.env-server.com');
          expect(result.data.port).toBe(587);
          expect(result.data.user).toBe('env_user');
        }
      } finally {
        process.env.SMTP_HOST = originalHost;
        process.env.SMTP_PORT = originalPort;
        process.env.SMTP_USER = originalUser;
      }
    });
  });

  describe('saveEmailSettingsAction', () => {
    it('deve salvar nova configuração cifrando a senha e auditando a alteração', async () => {
      mockGetSystemSetting.mockResolvedValue(null);
      mockSetSystemSetting.mockResolvedValue(undefined);

      const payload = {
        enabled: true,
        host: 'smtp.camara.leg.br',
        port: 587,
        security: 'TLS',
        authRequired: true,
        user: 'operador_smtp',
        pass: 'senhaSegura123',
        ignoreTlsErrors: false,
        fromName: 'Câmara Municipal',
        fromEmail: 'comunicacao@camara.leg.br',
      };

      const result = await saveEmailSettingsAction(payload);

      expect(result.success).toBe(true);
      expect(mockSetSystemSetting).toHaveBeenCalledTimes(1);
      const savedRecord = mockSetSystemSetting.mock.calls[0][1];
      expect(savedRecord.encryptedPass).toBe('cifrado_senhaSegura123');
      expect(savedRecord.host).toBe('smtp.camara.leg.br');

      expect(mockAudit).toHaveBeenCalledTimes(1);
      const auditPayload = mockAudit.mock.calls[0][0];
      expect(auditPayload.action).toBe('CONFIGURACAO_EMAIL_ATUALIZADA');
      expect(auditPayload.after.host).toBe('smtp.camara.leg.br');
    });

    it('deve preservar a senha existente se o campo pass for enviado vazio', async () => {
      mockGetSystemSetting.mockResolvedValue({
        enabled: true,
        host: 'smtp.antigo.com',
        port: 587,
        security: 'TLS',
        authRequired: true,
        user: 'usuario_antigo',
        encryptedPass: 'hash_existente',
        fromName: 'Antigo',
        fromEmail: 'antigo@email.com',
      });

      const payload = {
        enabled: true,
        host: 'smtp.novo.com',
        port: 587,
        security: 'TLS',
        authRequired: true,
        user: 'usuario_antigo',
        pass: '', // Senha não alterada
        fromName: 'Novo Nome',
        fromEmail: 'novo@email.com',
      };

      const result = await saveEmailSettingsAction(payload);

      expect(result.success).toBe(true);
      const savedRecord = mockSetSystemSetting.mock.calls[0][1];
      expect(savedRecord.encryptedPass).toBe('hash_existente');
      expect(savedRecord.host).toBe('smtp.novo.com');
    });

    it('deve rejeitar se os dados forem inválidos (ex: sem host)', async () => {
      const payload = {
        enabled: true,
        host: '',
        fromName: 'Nome',
        fromEmail: 'invalido',
      };

      const result = await saveEmailSettingsAction(payload);

      expect(result.success).toBe(false);
      expect(mockSetSystemSetting).not.toHaveBeenCalled();
    });
  });

  describe('testEmailSettingsAction', () => {
    it('deve executar teste de SMTP e auditar com sucesso', async () => {
      mockVerifySmtp.mockResolvedValue({
        success: true,
        message: 'Conexão validada com sucesso!',
        details: { host: 'smtp.teste.com' },
      });

      const result = await testEmailSettingsAction({
        recipientEmail: 'admin@instituicao.gov.br',
      });

      expect(result.success).toBe(true);
      expect(mockVerifySmtp).toHaveBeenCalledWith({
        recipientEmail: 'admin@instituicao.gov.br',
      });
      expect(mockAudit).toHaveBeenCalledTimes(1);
      expect(mockAudit.mock.calls[0][0].action).toBe('EMAIL_TESTE_ENVIADO');
    });

    it('deve retornar erro amigável caso a verificação falhe', async () => {
      mockVerifySmtp.mockResolvedValue({
        success: false,
        message: 'Falha de autenticação no servidor.',
      });

      const result = await testEmailSettingsAction({
        recipientEmail: 'admin@instituicao.gov.br',
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toBe('Falha de autenticação no servidor.');
      }
      expect(mockAudit).not.toHaveBeenCalled();
    });
  });

  describe('verifyDomainDnsAction', () => {
    it('deve consultar os apontamentos de DNS do domínio com sucesso', async () => {
      mockCheckDns.mockResolvedValue({
        domain: 'camara.leg.br',
        score: 100,
        isHealthy: true,
        records: [],
        guides: [],
      });

      const result = await verifyDomainDnsAction({
        domainOrEmail: 'contato@camara.leg.br',
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.domain).toBe('camara.leg.br');
        expect(result.data.score).toBe(100);
      }
      expect(mockCheckDns).toHaveBeenCalledWith('contato@camara.leg.br');
    });

    it('deve rejeitar entrada vazia ou inválida', async () => {
      const result = await verifyDomainDnsAction({
        domainOrEmail: '',
      });

      expect(result.success).toBe(false);
      expect(mockCheckDns).not.toHaveBeenCalled();
    });
  });

  describe('enqueueTestEmailAction e getEmailTaskStatusAction', () => {
    it('deve enfileirar teste de e-mail e retornar status da tarefa imediatamente', async () => {
      const result = await enqueueTestEmailAction({
        recipientEmail: 'notificacoes@instituicao.gov.br',
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.jobId).toBeDefined();
        expect(result.data.status).toBe(EmailTaskStatus.QUEUED);

        // Consulta o status do job pela action de status
        const statusRes = await getEmailTaskStatusAction(result.data.jobId);
        expect(statusRes.success).toBe(true);
        if (statusRes.success) {
          expect(statusRes.data.id).toBe(result.data.jobId);
          expect(statusRes.data.type).toBe(EmailTaskType.TEST_EMAIL);
        }
      }
    });

    it('deve rejeitar e-mail inválido ao tentar enfileirar', async () => {
      const result = await enqueueTestEmailAction({
        recipientEmail: 'invalido-sem-arroba',
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toMatch(/e-mail/i);
      }
    });

    it('deve retornar erro para ID de tarefa inexistente na fila', async () => {
      const statusRes = await getEmailTaskStatusAction('job_fantasma_123');
      expect(statusRes.success).toBe(false);
      if (!statusRes.success) {
        expect(statusRes.error).toBe('Tarefa não encontrada na fila.');
      }
    });
  });

  describe('enqueueVerifyDnsAction', () => {
    it('deve enfileirar verificação de DNS com sucesso', async () => {
      const result = await enqueueVerifyDnsAction({
        domainOrEmail: 'instituicao.gov.br',
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.jobId).toBeDefined();
        expect(result.data.status).toBe(EmailTaskStatus.QUEUED);

        const statusRes = await getEmailTaskStatusAction(result.data.jobId);
        expect(statusRes.success).toBe(true);
        if (statusRes.success) {
          expect(statusRes.data.type).toBe(EmailTaskType.VERIFY_DNS);
        }
      }
    });

    it('deve rejeitar domínio inválido ao tentar enfileirar', async () => {
      const result = await enqueueVerifyDnsAction({
        domainOrEmail: '',
      });

      expect(result.success).toBe(false);
    });
  });
});

