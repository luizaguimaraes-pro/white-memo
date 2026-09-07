import { describe, it, expect } from 'vitest';
import { emailConfigSchema, testEmailSchema } from '../email-config';

describe('emailConfigSchema', () => {
  const validData = {
    enabled: true,
    host: 'smtp.instituicao.gov.br',
    port: 587,
    security: 'TLS' as const,
    authRequired: true,
    user: 'smtp_user',
    pass: 'smtp_password',
    ignoreTlsErrors: false,
    fromName: 'Centro de Memória Digital',
    fromEmail: 'noreply@instituicao.gov.br',
    replyTo: 'contato@instituicao.gov.br',
    customAppUrl: 'https://memoria.instituicao.gov.br',
  };

  it('deve validar com sucesso uma configuração SMTP completa e válida', () => {
    const parsed = emailConfigSchema.safeParse(validData);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.host).toBe('smtp.instituicao.gov.br');
      expect(parsed.data.port).toBe(587);
      expect(parsed.data.security).toBe('TLS');
    }
  });

  it('deve aplicar valores padrão para campos opcionais', () => {
    const minimal = {
      host: 'mail.exemplo.org',
      fromName: 'Memória',
      fromEmail: 'notificacoes@exemplo.org',
    };

    const parsed = emailConfigSchema.safeParse(minimal);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.enabled).toBe(false);
      expect(parsed.data.port).toBe(587);
      expect(parsed.data.security).toBe('TLS');
      expect(parsed.data.authRequired).toBe(true);
      expect(parsed.data.ignoreTlsErrors).toBe(false);
    }
  });

  it('deve rejeitar se host estiver vazio', () => {
    const parsed = emailConfigSchema.safeParse({
      ...validData,
      host: '   ',
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.flatten().fieldErrors.host).toBeDefined();
    }
  });

  it('deve rejeitar portas fora do intervalo 1..65535', () => {
    const lowPort = emailConfigSchema.safeParse({ ...validData, port: 0 });
    expect(lowPort.success).toBe(false);

    const highPort = emailConfigSchema.safeParse({ ...validData, port: 70000 });
    expect(highPort.success).toBe(false);
  });

  it('deve rejeitar e-mail de remetente inválido', () => {
    const parsed = emailConfigSchema.safeParse({
      ...validData,
      fromEmail: 'nao-e-um-email',
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.flatten().fieldErrors.fromEmail).toBeDefined();
    }
  });

  it('deve aceitar replyTo vazio ou e-mail válido', () => {
    const emptyReplyTo = emailConfigSchema.safeParse({
      ...validData,
      replyTo: '',
    });
    expect(emptyReplyTo.success).toBe(true);

    const invalidReplyTo = emailConfigSchema.safeParse({
      ...validData,
      replyTo: 'invalido',
    });
    expect(invalidReplyTo.success).toBe(false);
  });

  it('deve exigir usuário quando enabled e authRequired estiverem ativos', () => {
    const parsed = emailConfigSchema.safeParse({
      ...validData,
      enabled: true,
      authRequired: true,
      user: '',
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.flatten().fieldErrors.user).toBeDefined();
    }
  });

  it('não deve exigir usuário se authRequired for falso (relays internos)', () => {
    const parsed = emailConfigSchema.safeParse({
      ...validData,
      enabled: true,
      authRequired: false,
      user: '',
      pass: '',
      security: 'NONE' as const,
      port: 25,
    });
    expect(parsed.success).toBe(true);
  });
});

describe('testEmailSchema', () => {
  it('deve aceitar e-mail de destino válido', () => {
    const parsed = testEmailSchema.safeParse({
      recipientEmail: 'admin@instituicao.gov.br',
    });
    expect(parsed.success).toBe(true);
  });

  it('deve rejeitar e-mail de destino inválido ou em branco', () => {
    expect(testEmailSchema.safeParse({ recipientEmail: '' }).success).toBe(false);
    expect(testEmailSchema.safeParse({ recipientEmail: 'invalido' }).success).toBe(false);
  });
});
