import { describe, it, expect, vi, beforeEach } from 'vitest';

const sendMailMock = vi.fn();
const verifyMock = vi.fn();

vi.mock('nodemailer', () => ({
  default: {
    createTransport: vi.fn(() => ({
      sendMail: sendMailMock,
      verify: verifyMock,
    })),
  },
}));

const mockSystemSetting = vi.fn();
vi.mock('@/lib/system-settings', () => ({
  getSystemSetting: (...args: unknown[]) => mockSystemSetting(...args),
}));

vi.mock('@/lib/brand/tenant', () => ({
  getTenantConfig: vi.fn().mockResolvedValue({
    institution: { name: 'Arquivo Histórico Municipal' },
    brand: { primary: '#1E3A8A' },
  }),
}));

vi.mock('@/lib/security/encryption', () => ({
  decryptSecret: vi.fn((c: string) => `decrypted_${c}`),
}));

import {
  resolveBaseUrl,
  buildAbsoluteUrl,
  getActiveEmailConfig,
  sendPasswordResetEmail,
  sendAccountConfirmationEmail,
  verifySmtpConnectionAndSendTest,
  resolveEmailIdentity,
  resolveLogoAttachment,
} from '../dispatcher';

describe('Email Dispatcher Subsystem', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sendMailMock.mockResolvedValue({ messageId: 'test-msg-123' });
    verifyMock.mockResolvedValue(true);
  });

  describe('resolveBaseUrl & buildAbsoluteUrl', () => {
    it('deve priorizar a customAppUrl informada', () => {
      expect(resolveBaseUrl('https://memoria.camara.leg.br/')).toBe('https://memoria.camara.leg.br');
    });

    it('deve formatar caminhos relativos em URLs absolutas', () => {
      const base = 'https://memoria.gov.br';
      expect(buildAbsoluteUrl('/redefinir-senha?token=abc', base)).toBe(
        'https://memoria.gov.br/redefinir-senha?token=abc'
      );
      expect(buildAbsoluteUrl('https://externo.com/link', base)).toBe('https://externo.com/link');
    });
  });

  describe('sendPasswordResetEmail', () => {
    it('deve retornar sent: false quando o SMTP estiver desativado, preservando o link seguro', async () => {
      mockSystemSetting.mockResolvedValue({
        enabled: false,
        host: 'smtp.exemplo.com',
      });

      const result = await sendPasswordResetEmail({
        to: 'cidadao@exemplo.com',
        name: 'Carlos Drummond',
        resetUrl: '/redefinir-senha?token=xyz123',
      });

      expect(result.sent).toBe(false);
      expect(result.url).toContain('/redefinir-senha?token=xyz123');
      expect(sendMailMock).not.toHaveBeenCalled();
    });

    it('deve despachar e-mail via SMTP quando configurado e ativo', async () => {
      mockSystemSetting.mockResolvedValue({
        enabled: true,
        host: 'smtp.instituicao.gov.br',
        port: 587,
        security: 'TLS',
        authRequired: true,
        user: 'admin_smtp',
        encryptedPass: 'enc_secret',
        fromName: 'Centro de Memória',
        fromEmail: 'noreply@instituicao.gov.br',
        customAppUrl: 'https://memoria.instituicao.gov.br',
      });

      const result = await sendPasswordResetEmail({
        to: 'usuario@instituicao.gov.br',
        name: 'Maria Quitéria',
        resetUrl: '/redefinir-senha?token=token999',
      });

      expect(result.sent).toBe(true);
      expect(result.url).toBe('https://memoria.instituicao.gov.br/redefinir-senha?token=token999');
      expect(sendMailMock).toHaveBeenCalledTimes(1);
      const callArg = sendMailMock.mock.calls[0][0];
      expect(callArg.to).toBe('usuario@instituicao.gov.br');
      expect(callArg.subject).toContain('Recuperação de Senha');
      expect(callArg.html).toContain('Redefinição de Senha de Acesso');
    });

    it('deve capturar falhas no transporte SMTP sem lançar exceções para o chamador', async () => {
      mockSystemSetting.mockResolvedValue({
        enabled: true,
        host: 'smtp.falho.com',
        port: 587,
        security: 'TLS',
        authRequired: false,
        fromName: 'Memória',
        fromEmail: 'noreply@falho.com',
      });
      sendMailMock.mockRejectedValueOnce(new Error('SMTP Connection Refused'));

      const result = await sendPasswordResetEmail({
        to: 'teste@falho.com',
        name: 'Usuário Teste',
        resetUrl: '/redefinir-senha?token=xyz',
      });

      expect(result.sent).toBe(false);
      expect(result.url).toContain('/redefinir-senha?token=xyz');
      expect(result.error).toBeDefined();
    });
  });

  describe('sendAccountConfirmationEmail', () => {
    it('deve despachar convite institucional com assunto e texto corretos', async () => {
      mockSystemSetting.mockResolvedValue({
        enabled: true,
        host: 'smtp.instituicao.gov.br',
        port: 587,
        security: 'TLS',
        authRequired: true,
        user: 'admin',
        fromName: 'Arquivo Municipal',
        fromEmail: 'contato@arquivo.gov.br',
      });

      const result = await sendAccountConfirmationEmail({
        to: 'novo.curador@arquivo.gov.br',
        name: 'Machado de Assis',
        confirmUrl: '/confirmar-conta?token=invite777',
        isInvite: true,
      });

      expect(result.sent).toBe(true);
      expect(sendMailMock).toHaveBeenCalledTimes(1);
      const callArg = sendMailMock.mock.calls[0][0];
      expect(callArg.subject).toContain('Convite para acesso');
      expect(callArg.text).toContain('Você foi convidado(a) para atuar no painel');
    });
  });

  describe('verifySmtpConnectionAndSendTest', () => {
    it('deve verificar handshake e disparar e-mail diagnóstico com sucesso', async () => {
      const config = {
        enabled: true,
        host: 'smtp.office365.com',
        port: 587,
        security: 'TLS' as const,
        authRequired: true,
        user: 'teste@empresa.com',
        fromName: 'Teste Admin',
        fromEmail: 'noreply@empresa.com',
      };

      const result = await verifySmtpConnectionAndSendTest({
        recipientEmail: 'suporte@instituicao.gov.br',
        configOverride: config,
      });

      expect(result.success).toBe(true);
      expect(verifyMock).toHaveBeenCalledTimes(1);
      expect(sendMailMock).toHaveBeenCalledTimes(1);
      const callArg = sendMailMock.mock.calls[0][0];
      expect(callArg.subject).toBe('[Arquivo Histórico Municipal] Confirmação de Conectividade do Servidor de E-mail');
      expect(callArg.html).not.toContain('software de prateleira');
      expect(callArg.html).not.toContain('White Memo');
      expect(callArg.html).toContain('Servidor SMTP Operacional');
      expect(callArg.html).toContain('Parâmetros Técnicos da Conexão');
      expect(result.message).toContain('Conexão SMTP validada com sucesso');
    });

    it('deve traduzir falhas conhecidas de autenticação em mensagem clara', async () => {
      const config = {
        enabled: true,
        host: 'smtp.gmail.com',
        port: 465,
        security: 'SSL' as const,
        authRequired: true,
        user: 'usuario@gmail.com',
        fromName: 'Teste',
        fromEmail: 'usuario@gmail.com',
      };

      verifyMock.mockRejectedValueOnce({
        code: 'EAUTH',
        response: '535 5.7.8 Username and Password not accepted',
      });

      const result = await verifySmtpConnectionAndSendTest({
        recipientEmail: 'admin@gmail.com',
        configOverride: config,
      });

      expect(result.success).toBe(false);
      expect(result.message).toContain('Falha de autenticação');
    });
  });

  describe('Fallback dinâmico para variáveis de ambiente (.env)', () => {
    it('deve priorizar APP_URL sobre NEXT_PUBLIC_SITE_URL quando customAppUrl não for especificada', () => {
      const originalAppUrl = process.env.APP_URL;
      const originalSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
      try {
        process.env.APP_URL = 'https://portal.instituicao.gov.br/';
        process.env.NEXT_PUBLIC_SITE_URL = 'https://legado.instituicao.gov.br/';
        expect(resolveBaseUrl()).toBe('https://portal.instituicao.gov.br');
      } finally {
        process.env.APP_URL = originalAppUrl;
        process.env.NEXT_PUBLIC_SITE_URL = originalSiteUrl;
      }
    });

    it('deve usar NEXT_PUBLIC_SITE_URL como fallback quando APP_URL não estiver definida', () => {
      const originalAppUrl = process.env.APP_URL;
      const originalSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
      try {
        delete process.env.APP_URL;
        process.env.NEXT_PUBLIC_SITE_URL = 'https://acervo.instituicao.org.br/';
        expect(resolveBaseUrl()).toBe('https://acervo.instituicao.org.br');
      } finally {
        process.env.APP_URL = originalAppUrl;
        process.env.NEXT_PUBLIC_SITE_URL = originalSiteUrl;
      }
    });

    it('deve derivar configuração ativa a partir de variáveis de ambiente quando o banco estiver vazio', async () => {
      mockSystemSetting.mockResolvedValue(null);
      const originalHost = process.env.SMTP_HOST;
      const originalPort = process.env.SMTP_PORT;
      const originalUser = process.env.SMTP_USER;
      const originalFrom = process.env.SMTP_FROM;

      try {
        process.env.SMTP_HOST = 'smtp.vps-cliente.com.br';
        process.env.SMTP_PORT = '465';
        process.env.SMTP_USER = 'notificacoes@vps-cliente.com.br';
        process.env.SMTP_FROM = 'notificacoes@vps-cliente.com.br';

        const config = await getActiveEmailConfig();
        expect(config).not.toBeNull();
        expect(config?.host).toBe('smtp.vps-cliente.com.br');
        expect(config?.port).toBe(465);
        expect(config?.authRequired).toBe(true);
        expect(config?.user).toBe('notificacoes@vps-cliente.com.br');
        expect(config?.fromEmail).toBe('notificacoes@vps-cliente.com.br');
      } finally {
        process.env.SMTP_HOST = originalHost;
        process.env.SMTP_PORT = originalPort;
        process.env.SMTP_USER = originalUser;
        process.env.SMTP_FROM = originalFrom;
      }
    });
  });

  describe('resolveEmailIdentity', () => {
    it('deve expurgar o nome legado White Memo e priorizar o tenant configurado', () => {
      const identity = resolveEmailIdentity({
        config: {
          fromName: 'White Memo',
          fromEmail: 'noreply@whitememo.local',
          user: 'contato@abipem.org.br',
        } as Parameters<typeof resolveEmailIdentity>[0]['config'],
        tenant: {
          institution: {
            name: 'ABIPEM - CENTRO DE MEMÓRIA',
            url: 'https://www.abipem.org.br/',
            organization: 'Associação Brasileira de Instituições de Previdência',
          },
          brand: {
            primary: '#004E91',
          },
        },
      });

      expect(identity.institutionName).toBe('ABIPEM - CENTRO DE MEMÓRIA');
      expect(identity.senderName).toBe('ABIPEM - CENTRO DE MEMÓRIA');
      expect(identity.fromEmail).toBe('contato@abipem.org.br');
      expect(identity.fromFormatted).toBe('"ABIPEM - CENTRO DE MEMÓRIA" <contato@abipem.org.br>');
      expect(identity.brandColor).toBe('#004E91');
    });

    it('deve respeitar remetente customizado pelo cliente quando não for White Memo', () => {
      const identity = resolveEmailIdentity({
        config: {
          fromName: 'Secretaria Geral',
          fromEmail: 'secretaria@proempresa.com.br',
        } as Parameters<typeof resolveEmailIdentity>[0]['config'],
        tenant: {
          institution: {
            name: 'Pró Empresa',
            url: 'https://proempresa.com.br',
          },
          brand: {
            primary: '#10B981',
          },
        },
      });

      expect(identity.institutionName).toBe('Pró Empresa');
      expect(identity.senderName).toBe('Secretaria Geral');
      expect(identity.fromFormatted).toBe('"Secretaria Geral" <secretaria@proempresa.com.br>');
    });
  });

  describe('resolveLogoAttachment', () => {
    it('deve decodificar imagem em Base64 Data URI com sucesso', async () => {
      const base64Data = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
      const result = await resolveLogoAttachment(base64Data);
      expect(result).not.toBeNull();
      expect(result?.cid).toBe('tenant-logo');
      expect(result?.contentType).toBe('image/png');
      expect(result?.content).toBeInstanceOf(Buffer);
    });

    it('deve retornar null para caminhos vazios ou indefinidos', async () => {
      expect(await resolveLogoAttachment(undefined)).toBeNull();
      expect(await resolveLogoAttachment('')).toBeNull();
    });
  });
});
