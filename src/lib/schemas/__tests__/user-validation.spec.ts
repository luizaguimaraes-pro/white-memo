import { describe, it, expect } from 'vitest';
import {
  strongPasswordSchema,
  createUserSchema,
  updateUserSchema,
  checkPasswordStrength,
  generateSecureRandomPassword,
  formatPhoneNumber,
} from '../user';



describe('strongPasswordSchema (Nível NSA)', () => {
  it('aceita senhas fortes que atendem aos critérios OWASP/NIST', () => {
    const fortes = [
      'Memo@2026Secure!',
      'Admin#99Acervo',
      'Curadoria$2026_X',
      'MinhaSenhaForte!1',
    ];

    for (const senha of fortes) {
      const result = strongPasswordSchema.safeParse(senha);
      expect(result.success).toBe(true);
    }
  });

  it('rejeita senhas com menos de 8 caracteres', () => {
    const result = strongPasswordSchema.safeParse('Aa1!bcd');
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toContain('mínimo 8 caracteres');
    }
  });

  it('rejeita senhas sem letras maiúsculas', () => {
    const result = strongPasswordSchema.safeParse('senhaforte123!');
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toContain('letra maiúscula');
    }
  });

  it('rejeita senhas sem letras minúsculas', () => {
    const result = strongPasswordSchema.safeParse('SENHAFORTE123!');
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toContain('letra minúscula');
    }
  });

  it('rejeita senhas sem números', () => {
    const result = strongPasswordSchema.safeParse('SenhaForteSemNumero!');
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toContain('dígito numérico');
    }
  });

  it('rejeita senhas sem símbolos especiais', () => {
    const result = strongPasswordSchema.safeParse('SenhaForte12345');
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toContain('caractere especial');
    }
  });
});

describe('createUserSchema', () => {
  it('valida criação com modo convite (INVITE)', () => {
    const result = createUserSchema.safeParse({
      name: 'Luiza Guimarães',
      email: 'luiza@instituicao.org.br',
      role: 'CURADOR',
      title: 'Curadora-chefe',
      department: 'Acervo Histórico',
      phone: '(11) 98765-4321',
      initialPasswordMode: 'INVITE',
      forcePasswordChange: false,
      emailVerified: false,
    });

    expect(result.success).toBe(true);
  });

  it('valida criação com definição manual de senha forte', () => {
    const result = createUserSchema.safeParse({
      name: 'Rafael Soares',
      email: 'rafael@instituicao.org.br',
      role: 'ADMIN',
      title: 'Arquiteto de Sistemas',
      department: 'Tecnologia',
      initialPasswordMode: 'PASSWORD',
      password: 'SenhaForte@2026',
      forcePasswordChange: true,
      emailVerified: true,
    });

    expect(result.success).toBe(true);
  });

  it('rejeita criação manual quando senha não atende aos requisitos de segurança', () => {
    const result = createUserSchema.safeParse({
      name: 'Rafael Soares',
      email: 'rafael@instituicao.org.br',
      role: 'ADMIN',
      initialPasswordMode: 'PASSWORD',
      password: 'fraca',
      forcePasswordChange: false,
      emailVerified: false,
    });

    expect(result.success).toBe(false);
  });

  it('rejeita criação manual quando a senha não foi informada', () => {
    const result = createUserSchema.safeParse({
      name: 'Rafael Soares',
      email: 'rafael@instituicao.org.br',
      role: 'ADMIN',
      initialPasswordMode: 'PASSWORD',
      forcePasswordChange: false,
      emailVerified: false,
    });

    expect(result.success).toBe(false);
  });

  it('valida criação com dados preenchidos conforme formulário institucional', () => {
    const result = createUserSchema.safeParse({
      name: 'RAFAEL HENRIQUE SOARES DE FREITAS',
      email: 'rafaelbrcs@gmail.com',
      role: 'ADMIN',
      phone: '(61) 99934-8005',
      initialPasswordMode: 'INVITE',
      forcePasswordChange: true,
      emailVerified: false,
    });

    expect(result.success).toBe(true);
  });
});

describe('updateUserSchema', () => {
  it('valida atualização de dados e governança institucional', () => {
    const result = updateUserSchema.safeParse({
      id: 'usr_123',
      name: 'Maria Antônia',
      email: 'maria@instituicao.org.br',
      role: 'REVISOR',
      title: 'Pesquisadora Sênior',
      department: 'Preservação Digital',
      phone: 'ramal 104',
      active: true,
      forcePasswordChange: false,
      emailVerified: true,
    });

    expect(result.success).toBe(true);
  });
});

describe('checkPasswordStrength', () => {
  it('calcula score 100% e isStrong true para senha completa', () => {
    const res = checkPasswordStrength('Senha@2026!');
    expect(res.score).toBe(100);
    expect(res.isStrong).toBe(true);
    expect(res.hasMinLength).toBe(true);
    expect(res.hasUpper).toBe(true);
    expect(res.hasLower).toBe(true);
    expect(res.hasNumber).toBe(true);
    expect(res.hasSpecial).toBe(true);
    expect(res.feedback).toContain('Excelente');
  });

  it('detecta fraquezas pontuais', () => {
    const res = checkPasswordStrength('curto1!');
    expect(res.hasMinLength).toBe(false);
    expect(res.isStrong).toBe(false);
  });
});

describe('generateSecureRandomPassword', () => {
  it('gera senha forte com 16 caracteres que passa no schema Zod', () => {
    const pass = generateSecureRandomPassword();
    expect(pass.length).toBe(16);
    const parsed = strongPasswordSchema.safeParse(pass);
    expect(parsed.success).toBe(true);
    const strength = checkPasswordStrength(pass);
    expect(strength.isStrong).toBe(true);
  });
});

describe('formatPhoneNumber', () => {
  it('formata celular brasileiro com 11 dígitos', () => {
    expect(formatPhoneNumber('11987654321')).toBe('(11) 98765-4321');
  });

  it('formata telefone fixo com 10 dígitos', () => {
    expect(formatPhoneNumber('1134567890')).toBe('(11) 3456-7890');
  });

  it('formata número com ramal quando há mais de 11 dígitos', () => {
    expect(formatPhoneNumber('1134567890204')).toBe('(11) 3456-7890 r. 204');
  });
});

