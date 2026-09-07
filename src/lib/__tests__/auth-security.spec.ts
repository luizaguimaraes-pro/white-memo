import { describe, it, expect, vi, beforeEach } from 'vitest';

const db = vi.hoisted(() => ({
  prisma: {
    user: { findUnique: vi.fn(), update: vi.fn() },
    auditLog: { create: vi.fn() },
  },
}));
vi.mock('@/lib/db', () => db);

const jar = vi.hoisted(() => ({
  set: vi.fn(),
  get: vi.fn(),
  delete: vi.fn(),
}));
vi.mock('next/headers', () => ({ cookies: async () => jar }));

vi.mock('next/navigation', () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
}));

import {
  authenticateWithBruteForceProtection,
  verifyCredentials,
  hashPassword,
} from '@/lib/auth';
import type { User } from '@/generated/prisma';

function fakeUser(patch: Partial<User> = {}): User {
  return {
    id: 'u-sec-1',
    email: 'seguranca@instituicao.org',
    name: 'Auditor de Segurança',
    passwordHash: '',
    role: 'ADMIN',
    active: true,
    title: 'CISO',
    department: 'Segurança',
    phone: null,
    emailVerifiedAt: new Date(),
    emailVerificationTokenHash: null,
    emailVerificationExpiresAt: null,
    resetPasswordTokenHash: null,
    resetPasswordExpiresAt: null,
    failedLoginAttempts: 0,
    lockedUntil: null,
    lastLoginAt: null,
    lastLoginIp: null,
    forcePasswordChange: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...patch,
  } as User;
}

describe('authenticateWithBruteForceProtection (Defesa Nível NSA)', () => {
  const senhaCorreta = 'SuperSenhaForte@2026';
  let argonHash: string;

  beforeEach(async () => {
    vi.clearAllMocks();
    argonHash = await hashPassword(senhaCorreta);
    db.prisma.user.update.mockResolvedValue({});
    db.prisma.auditLog.create.mockResolvedValue({});
  });

  it('autentica com sucesso e reseta contadores de tentativa', async () => {
    const user = fakeUser({ passwordHash: argonHash, failedLoginAttempts: 3 });
    db.prisma.user.findUnique.mockResolvedValue(user);

    const result = await authenticateWithBruteForceProtection(user.email, senhaCorreta);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.user.id).toBe(user.id);
    }
    expect(db.prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: user.id },
        data: expect.objectContaining({
          failedLoginAttempts: 0,
          lockedUntil: null,
        }),
      })
    );
  });

  it('incrementa tentativas falhas ao errar a senha', async () => {
    const user = fakeUser({ passwordHash: argonHash, failedLoginAttempts: 2 });
    db.prisma.user.findUnique.mockResolvedValue(user);

    const result = await authenticateWithBruteForceProtection(user.email, 'senha-errada');

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toBe('E-mail ou senha incorretos.');
    }
    expect(db.prisma.user.update).toHaveBeenCalledWith({
      where: { id: user.id },
      data: {
        failedLoginAttempts: 3,
        lockedUntil: null,
      },
    });
  });

  it('bloqueia a conta por 15 minutos (lockout) ao atingir 5 tentativas incorretas', async () => {
    const user = fakeUser({ passwordHash: argonHash, failedLoginAttempts: 4 });
    db.prisma.user.findUnique.mockResolvedValue(user);

    const result = await authenticateWithBruteForceProtection(user.email, 'senha-errada');

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.locked).toBe(true);
      expect(result.error).toContain('bloqueada por 15 minutos');
    }
    expect(db.prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: user.id },
        data: expect.objectContaining({
          failedLoginAttempts: 5,
          lockedUntil: expect.any(Date),
        }),
      })
    );
  });

  it('rejeita login imediato quando a conta está sob período de lockout', async () => {
    const lockedUntil = new Date(Date.now() + 10 * 60 * 1000); // 10 minutos restantes
    const user = fakeUser({ passwordHash: argonHash, lockedUntil, failedLoginAttempts: 5 });
    db.prisma.user.findUnique.mockResolvedValue(user);

    const result = await authenticateWithBruteForceProtection(user.email, senhaCorreta);

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.locked).toBe(true);
      expect(result.error).toContain('bloqueada por excesso de tentativas');
    }
  });

  it('recusa login para conta desativada administrativamente', async () => {
    const user = fakeUser({ passwordHash: argonHash, active: false });
    db.prisma.user.findUnique.mockResolvedValue(user);

    const result = await authenticateWithBruteForceProtection(user.email, senhaCorreta);

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain('desativada');
    }
  });
});
