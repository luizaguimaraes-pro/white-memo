import { describe, it, expect, vi, beforeEach } from 'vitest';

const db = vi.hoisted(() => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    auditLog: {
      create: vi.fn(),
    },
  },
}));
vi.mock('@/lib/db', () => db);

const authMock = vi.hoisted(() => ({
  audit: vi.fn(),
  hashPassword: vi.fn(async (p: string) => `$argon2id$mock_${p}`),
  verifyPassword: vi.fn(async (p: string, h: string) => h === `$argon2id$mock_${p}`),
}));
vi.mock('@/lib/auth', () => authMock);

vi.mock('next/headers', () => ({
  headers: vi.fn(async () => new Headers({ 'x-forwarded-for': '198.51.100.5' })),
}));

import { resetRateLimit } from '@/lib/security/rate-limiter';
import {
  requestPasswordResetAction,
  validateResetTokenAction,
  resetPasswordAction,
  confirmAccountAction,
} from '../auth-recovery';

describe('Auth Recovery & Account Confirmation (Nível NSA)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimit();
    db.prisma.auditLog.create.mockResolvedValue({});
    db.prisma.user.update.mockResolvedValue({});
  });

  describe('requestPasswordResetAction', () => {
    it('retorna resposta genérica anti-enumeração tanto para e-mail existente quanto inexistente', async () => {
      db.prisma.user.findUnique.mockResolvedValue(null);

      const form = new FormData();
      form.append('email', 'desconhecido@exemplo.org');

      const res = await requestPasswordResetAction(form);
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.message).toContain('Se este endereço de e-mail estiver cadastrado');
      }

      // Agora para e-mail existente
      db.prisma.user.findUnique.mockResolvedValue({
        id: 'usr-1',
        email: 'conhecido@instituicao.org',
        name: 'Usuário Conhecido',
        active: true,
      });

      const form2 = new FormData();
      form2.append('email', 'conhecido@instituicao.org');

      const res2 = await requestPasswordResetAction(form2);
      expect(res2.success).toBe(true);
      expect(db.prisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'usr-1' },
          data: expect.objectContaining({
            resetPasswordTokenHash: expect.any(String),
            resetPasswordExpiresAt: expect.any(Date),
          }),
        })
      );
    });

    it('bloqueia requisições em excesso por rate limit após 5 tentativas na janela', async () => {
      db.prisma.user.findUnique.mockResolvedValue(null);

      for (let i = 0; i < 5; i++) {
        const form = new FormData();
        form.append('email', `spam-${i}@exemplo.org`);
        const res = await requestPasswordResetAction(form);
        expect(res.success).toBe(true);
      }

      // 6ª requisição deve ser barrada pelo rate limiter
      const form6 = new FormData();
      form6.append('email', 'spam-6@exemplo.org');
      const blocked = await requestPasswordResetAction(form6);
      expect(blocked.success).toBe(false);
      if (!blocked.success) {
        expect(blocked.error).toContain('Muitas solicitações');
      }
    });
  });

  describe('validateResetTokenAction', () => {
    const rawToken = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

    it('valida token ativo e retorna e-mail mascarado', async () => {
      db.prisma.user.findUnique.mockResolvedValue({
        id: 'usr-1',
        email: 'curadoria@instituicao.org.br',
        active: true,
        resetPasswordExpiresAt: new Date(Date.now() + 30 * 60 * 1000),
      });

      const res = await validateResetTokenAction(rawToken);
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.valid).toBe(true);
        expect(res.data.email).toContain('cu***@instituicao.org.br');
      }
    });

    it('rejeita token expirado', async () => {
      db.prisma.user.findUnique.mockResolvedValue({
        id: 'usr-1',
        email: 'curadoria@instituicao.org.br',
        active: true,
        resetPasswordExpiresAt: new Date(Date.now() - 1000), // no passado
      });

      const res = await validateResetTokenAction(rawToken);
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error).toContain('expirou');
      }
    });
  });

  describe('resetPasswordAction', () => {
    const rawToken = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

    it('redefine a senha, limpa tokens de recuperação e invalida lockout', async () => {
      db.prisma.user.findUnique.mockResolvedValue({
        id: 'usr-1',
        active: true,
        resetPasswordExpiresAt: new Date(Date.now() + 30 * 60 * 1000),
      });

      const form = new FormData();
      form.append('token', rawToken);
      form.append('senha', 'NovaSenhaForte@2026');
      form.append('confirmar', 'NovaSenhaForte@2026');

      const res = await resetPasswordAction(form);
      expect(res.success).toBe(true);
      expect(db.prisma.user.update).toHaveBeenCalledWith({
        where: { id: 'usr-1' },
        data: expect.objectContaining({
          passwordHash: expect.stringContaining('$argon2id$mock_'),
          resetPasswordTokenHash: null,
          resetPasswordExpiresAt: null,
          failedLoginAttempts: 0,
          lockedUntil: null,
          forcePasswordChange: false,
        }),
      });
    });

    it('rejeita redefinição quando a nova senha é idêntica à senha atual', async () => {
      db.prisma.user.findUnique.mockResolvedValue({
        id: 'usr-1',
        active: true,
        passwordHash: '$argon2id$mock_MesmaSenha@2026',
        resetPasswordExpiresAt: new Date(Date.now() + 30 * 60 * 1000),
      });

      const form = new FormData();
      form.append('token', rawToken);
      form.append('senha', 'MesmaSenha@2026');
      form.append('confirmar', 'MesmaSenha@2026');

      const res = await resetPasswordAction(form);
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error).toContain('A nova senha não pode ser idêntica à senha anterior');
      }
      expect(db.prisma.user.update).not.toHaveBeenCalled();
    });
  });

  describe('confirmAccountAction', () => {
    const rawToken = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

    it('confirma conta, ativa usuário e preenche emailVerifiedAt', async () => {
      db.prisma.user.findUnique.mockResolvedValue({
        id: 'usr-1',
        name: 'Colaborador Novo',
        email: 'novo@instituicao.org',
        emailVerificationExpiresAt: new Date(Date.now() + 100000),
      });

      const res = await confirmAccountAction(rawToken);
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.email).toBe('novo@instituicao.org');
        expect(res.data.name).toBe('Colaborador Novo');
      }
      expect(db.prisma.user.update).toHaveBeenCalledWith({
        where: { id: 'usr-1' },
        data: expect.objectContaining({
          emailVerifiedAt: expect.any(Date),
          emailVerificationTokenHash: null,
          emailVerificationExpiresAt: null,
          active: true,
        }),
      });
    });
  });
});
