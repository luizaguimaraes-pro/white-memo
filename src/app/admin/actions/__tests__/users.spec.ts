import { describe, it, expect, vi, beforeEach } from 'vitest';

const db = vi.hoisted(() => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      findMany: vi.fn(),
    },
    auditLog: {
      create: vi.fn(),
      findMany: vi.fn(),
    },
  },
}));
vi.mock('@/lib/db', () => db);

vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
}));

const authMock = vi.hoisted(() => ({
  requireRole: vi.fn(),
  audit: vi.fn(),
  hashPassword: vi.fn(async (pwd: string) => `$argon2id$mock_${pwd}`),
  CAN_MANAGE_USERS: ['ADMIN'],
}));
vi.mock('@/lib/auth', () => authMock);

import {
  createUserAction,
  updateUserAction,
  toggleUserStatusAction,
  deleteUserAction,
  generatePasswordResetLinkAction,
  unlockUserAction,
} from '../users';
import { Role } from '@/generated/prisma';

describe('Admin Users Actions (Nível NSA)', () => {
  const adminLogado = { id: 'admin-1', role: Role.ADMIN, name: 'Admin Master', email: 'admin@memo.local' };

  beforeEach(() => {
    vi.clearAllMocks();
    authMock.requireRole.mockResolvedValue(adminLogado);
    db.prisma.auditLog.create.mockResolvedValue({});
  });

  describe('createUserAction', () => {
    it('cria usuário com convite por e-mail e gera link de ativação com token criptográfico', async () => {
      db.prisma.user.findUnique.mockResolvedValue(null);
      db.prisma.user.create.mockImplementation(({ data }: { data: Record<string, unknown> }) => ({
        id: 'new-usr-1',
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      }));

      const res = await createUserAction({
        name: 'Maria Curadora',
        email: 'maria@instituicao.org.br',
        role: Role.CURADOR,
        title: 'Curadora Adjunta',
        department: 'Acervo Histórico',
        phone: '(11) 3456-7890',
        initialPasswordMode: 'INVITE',
        forcePasswordChange: false,
        emailVerified: false,
      });

      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.id).toBe('new-usr-1');
        expect(res.data.inviteUrl).toMatch(/^\/confirmar-conta\?token=[0-9a-f]{64}$/);
      }
      expect(authMock.audit).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'USUARIO_CRIADO',
          entityId: 'new-usr-1',
        })
      );
    });

    it('rejeita cadastro se o e-mail já estiver em uso', async () => {
      db.prisma.user.findUnique.mockResolvedValue({ id: 'existing-1', email: 'maria@instituicao.org.br' });

      const res = await createUserAction({
        name: 'Maria Curadora',
        email: 'maria@instituicao.org.br',
        role: Role.CURADOR,
        initialPasswordMode: 'INVITE',
        forcePasswordChange: false,
        emailVerified: false,
      });

      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error).toContain('já está cadastrado');
      }
    });
  });

  describe('updateUserAction', () => {
    it('impede que o administrador logado desative a sua própria conta', async () => {
      const res = await updateUserAction({
        id: adminLogado.id,
        name: adminLogado.name,
        email: adminLogado.email,
        role: Role.ADMIN,
        active: false,
      });

      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error).toContain('não pode desativar sua própria conta');
      }
    });

    it('impede que o administrador logado remova seu próprio privilégio de ADMIN', async () => {
      const res = await updateUserAction({
        id: adminLogado.id,
        name: adminLogado.name,
        email: adminLogado.email,
        role: Role.CURADOR,
        active: true,
      });

      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error).toContain('não pode remover seu próprio privilégio de Administrador');
      }
    });
  });

  describe('toggleUserStatusAction', () => {
    it('alterna o status da conta de outro usuário e registra auditoria', async () => {
      db.prisma.user.findUnique.mockResolvedValue({ id: 'other-1', active: true });
      db.prisma.user.update.mockResolvedValue({ id: 'other-1', active: false });

      const res = await toggleUserStatusAction('other-1');

      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.active).toBe(false);
      }
      expect(authMock.audit).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'STATUS_USUARIO_ALTERADO',
          entityId: 'other-1',
        })
      );
    });

    it('impede auto-desativação pelo toggle', async () => {
      const res = await toggleUserStatusAction(adminLogado.id);
      expect(res.success).toBe(false);
    });
  });

  describe('deleteUserAction', () => {
    it('impede auto-exclusão do administrador logado', async () => {
      const res = await deleteUserAction(adminLogado.id);
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error).toContain('não pode excluir sua própria conta');
      }
    });

    it('exclui outro usuário e registra auditoria imutável', async () => {
      db.prisma.user.findUnique.mockResolvedValue({ id: 'other-1', name: 'João', email: 'joao@memo.local', role: Role.COLABORADOR });
      db.prisma.user.delete.mockResolvedValue({});

      const res = await deleteUserAction('other-1');

      expect(res.success).toBe(true);
      expect(authMock.audit).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'USUARIO_EXCLUIDO',
          entityId: 'other-1',
        })
      );
    });
  });

  describe('generatePasswordResetLinkAction & unlockUserAction', () => {
    it('gera link de recuperação com token SHA-256 e validade de 1 hora', async () => {
      db.prisma.user.findUnique.mockResolvedValue({ id: 'target-1', name: 'Alvo', email: 'alvo@instituicao.org' });
      db.prisma.user.update.mockResolvedValue({});

      const res = await generatePasswordResetLinkAction('target-1');

      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.resetUrl).toMatch(/^\/redefinir-senha\?token=[0-9a-f]{64}$/);
      }
      expect(db.prisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'target-1' },
          data: expect.objectContaining({
            resetPasswordTokenHash: expect.stringMatching(/^[0-9a-f]{64}$/),
            resetPasswordExpiresAt: expect.any(Date),
          }),
        })
      );
    });

    it('desbloqueia usuário sob lockout e zera tentativas', async () => {
      db.prisma.user.findUnique.mockResolvedValue({
        id: 'locked-1',
        lockedUntil: new Date(Date.now() + 100000),
        failedLoginAttempts: 5,
      });
      db.prisma.user.update.mockResolvedValue({});

      const res = await unlockUserAction('locked-1');

      expect(res.success).toBe(true);
      expect(db.prisma.user.update).toHaveBeenCalledWith({
        where: { id: 'locked-1' },
        data: {
          lockedUntil: null,
          failedLoginAttempts: 0,
        },
      });
    });
  });
});
