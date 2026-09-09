'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { requireRole, CAN_MANAGE_USERS, audit, hashPassword } from '@/lib/auth';
import { AuditAction, AuditEntity } from '@/lib/constants';
import { logger } from '@/lib/logger';
import { generateSecureToken, hashToken } from '@/lib/security/tokens';
import { z } from 'zod';
import {
  createUserSchema,
  updateUserSchema,
  INITIAL_PASSWORD_MODE,
} from '@/lib/schemas/user';
import {
  sendAccountConfirmationEmail,
  sendPasswordResetEmail,
} from '@/lib/email/dispatcher';
import { Role } from '@/generated/prisma';

export type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

export interface UserSummary {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  title: string | null;
  department: string | null;
  phone: string | null;
  emailVerifiedAt: Date | null;
  failedLoginAttempts: number;
  lockedUntil: Date | null;
  lastLoginAt: Date | null;
  forcePasswordChange: boolean;
  createdAt: Date;
  updatedAt: Date;
  inviteUrl?: string;
}

export interface AuditLogSummary {
  id: string;
  action: string;
  entity: string;
  entityId: string;
  before: unknown;
  after: unknown;
  createdAt: Date;
}

function normalizeActionInput(input: unknown): unknown {
  if (typeof FormData !== 'undefined' && input instanceof FormData) {
    const raw: Record<string, unknown> = {};
    for (const [key, val] of input.entries()) {
      if (typeof val === 'string') {
        const trimmed = val.trim();
        if (trimmed === 'true') {
          raw[key] = true;
        } else if (trimmed === 'false') {
          raw[key] = false;
        } else if (trimmed === '') {
          raw[key] = undefined;
        } else {
          raw[key] = trimmed;
        }
      } else {
        raw[key] = val;
      }
    }
    return raw;
  }
  return input;
}

/**
 * Criação avançada de usuário institucional pelo administrador
 */
export async function createUserAction(
  input: unknown
): Promise<ActionResult<UserSummary>> {
  const admin = await requireRole(CAN_MANAGE_USERS);

  const parsed = createUserSchema.safeParse(normalizeActionInput(input));
  if (!parsed.success) {
    return {
      success: false,
      error: 'Dados de usuário inválidos.',
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const {
    name,
    email,
    role,
    title,
    department,
    phone,
    initialPasswordMode,
    password,
    forcePasswordChange,
    emailVerified,
  } = parsed.data;

  try {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return {
        success: false,
        error: 'Este endereço de e-mail já está cadastrado no sistema.',
        fieldErrors: { email: ['E-mail já cadastrado.'] },
      };
    }

    let passwordHash: string;
    let rawActivationToken: string | undefined;
    let emailVerificationTokenHash: string | null = null;
    let emailVerificationExpiresAt: Date | null = null;

    if (initialPasswordMode === INITIAL_PASSWORD_MODE.PASSWORD && password) {
      passwordHash = await hashPassword(password);
    } else {
      // Cria senha aleatória inacessível de alta entropia até que o usuário defina a sua
      const randomSecret = generateSecureToken(32);
      passwordHash = await hashPassword(randomSecret);

      rawActivationToken = generateSecureToken(32);
      emailVerificationTokenHash = hashToken(rawActivationToken);
      emailVerificationExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 horas
    }

    const emailVerifiedAt = emailVerified ? new Date() : null;

    const user = await prisma.user.create({
      data: {
        name,
        email,
        role,
        title: title || null,
        department: department || null,
        phone: phone || null,
        active: true,
        passwordHash,
        forcePasswordChange: forcePasswordChange || false,
        emailVerifiedAt,
        emailVerificationTokenHash,
        emailVerificationExpiresAt,
      },
    });

    const inviteUrl = rawActivationToken
      ? `/confirmar-conta?token=${rawActivationToken}`
      : undefined;

    if (inviteUrl) {
      await sendAccountConfirmationEmail({
        to: email,
        name,
        confirmUrl: inviteUrl,
        isInvite: true,
      });
    }

    await audit({
      userId: admin.id,
      action: AuditAction.USUARIO_CRIADO,
      entity: AuditEntity.User,
      entityId: user.id,
      after: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        title: user.title,
        department: user.department,
        initialPasswordMode,
      },
    });

    revalidatePath('/admin/users');

    return {
      success: true,
      data: {
        ...user,
        inviteUrl,
      },
    };
  } catch (error) {
    logger.error({ error, context: 'createUserAction' }, 'Falha ao criar usuário.');
    return {
      success: false,
      error: 'Ocorreu um erro interno ao cadastrar o usuário. Tente novamente.',
    };
  }
}

/**
 * Atualização de perfil, função e dados de governança institucional
 */
export async function updateUserAction(
  input: unknown
): Promise<ActionResult<UserSummary>> {
  const admin = await requireRole(CAN_MANAGE_USERS);

  const parsed = updateUserSchema.safeParse(normalizeActionInput(input));
  if (!parsed.success) {
    return {
      success: false,
      error: 'Dados de atualização inválidos.',
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const {
    id,
    name,
    email,
    role,
    title,
    department,
    phone,
    active,
    forcePasswordChange,
    emailVerified,
  } = parsed.data;

  try {
    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      return { success: false, error: 'Usuário não encontrado.' };
    }

    // Se o e-mail foi alterado, checa unicidade
    if (email !== existing.email) {
      const emailConflict = await prisma.user.findFirst({
        where: { email, NOT: { id } },
      });
      if (emailConflict) {
        return {
          success: false,
          error: 'Este e-mail já pertence a outra conta.',
          fieldErrors: { email: ['E-mail já em uso.'] },
        };
      }
    }

    // Regra de segurança: impedir que o próprio admin desative sua conta ou retire seu próprio papel ADMIN
    if (admin.id === id) {
      if (!active) {
        return {
          success: false,
          error: 'Você não pode desativar sua própria conta de administrador.',
        };
      }
      if (role !== Role.ADMIN) {
        return {
          success: false,
          error: 'Você não pode remover seu próprio privilégio de Administrador.',
        };
      }
    }

    const emailVerifiedAt =
      emailVerified !== undefined
        ? emailVerified
          ? existing.emailVerifiedAt ?? new Date()
          : null
        : existing.emailVerifiedAt;

    const updated = await prisma.user.update({
      where: { id },
      data: {
        name,
        email,
        role,
        title: title || null,
        department: department || null,
        phone: phone || null,
        active,
        ...(forcePasswordChange !== undefined && { forcePasswordChange }),
        emailVerifiedAt,
      },
    });

    await audit({
      userId: admin.id,
      action: AuditAction.USUARIO_ATUALIZADO,
      entity: AuditEntity.User,
      entityId: id,
      before: {
        name: existing.name,
        email: existing.email,
        role: existing.role,
        title: existing.title,
        department: existing.department,
        active: existing.active,
      },
      after: {
        name: updated.name,
        email: updated.email,
        role: updated.role,
        title: updated.title,
        department: updated.department,
        active: updated.active,
      },
    });

    revalidatePath('/admin/users');

    return {
      success: true,
      data: updated,
    };
  } catch (error) {
    logger.error({ error, context: 'updateUserAction' }, 'Falha ao atualizar usuário.');
    return {
      success: false,
      error: 'Erro interno ao salvar as alterações do usuário.',
    };
  }
}

/**
 * Toggle instantâneo de ativação/desativação de conta
 */
export async function toggleUserStatusAction(
  userId: string
): Promise<ActionResult<{ active: boolean }>> {
  const admin = await requireRole(CAN_MANAGE_USERS);

  if (admin.id === userId) {
    return {
      success: false,
      error: 'Você não pode alterar o status da sua própria conta de administrador.',
    };
  }

  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return { success: false, error: 'Usuário não encontrado.' };
    }

    const nextActive = !user.active;

    await prisma.user.update({
      where: { id: userId },
      data: { active: nextActive },
    });

    await audit({
      userId: admin.id,
      action: AuditAction.STATUS_USUARIO_ALTERADO,
      entity: AuditEntity.User,
      entityId: userId,
      before: { active: user.active },
      after: { active: nextActive },
    });

    revalidatePath('/admin/users');

    return { success: true, data: { active: nextActive } };
  } catch (error) {
    logger.error({ error, context: 'toggleUserStatusAction' }, 'Falha ao alternar status do usuário.');
    return { success: false, error: 'Erro ao alterar o status do usuário.' };
  }
}

/**
 * Exclusão de usuário com proteção contra auto-exclusão
 */
export async function deleteUserAction(userId: string): Promise<ActionResult<void>> {
  const admin = await requireRole(CAN_MANAGE_USERS);

  if (admin.id === userId) {
    return {
      success: false,
      error: 'Você não pode excluir sua própria conta de administrador.',
    };
  }

  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return { success: false, error: 'Usuário não encontrado.' };
    }

    await prisma.user.delete({ where: { id: userId } });

    await audit({
      userId: admin.id,
      action: AuditAction.USUARIO_EXCLUIDO,
      entity: AuditEntity.User,
      entityId: userId,
      before: {
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });

    revalidatePath('/admin/users');

    return { success: true, data: undefined };
  } catch (error) {
    logger.error({ error, context: 'deleteUserAction' }, 'Falha ao excluir usuário.');
    return { success: false, error: 'Erro interno ao remover o usuário.' };
  }
}

/**
 * Geração de link seguro de redefinição de senha para entrega direta pelo administrador
 */
export async function generatePasswordResetLinkAction(
  userId: string
): Promise<ActionResult<{ resetUrl: string }>> {
  const admin = await requireRole(CAN_MANAGE_USERS);

  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return { success: false, error: 'Usuário não encontrado.' };
    }

    const rawToken = generateSecureToken(32);
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hora

    await prisma.user.update({
      where: { id: userId },
      data: {
        resetPasswordTokenHash: tokenHash,
        resetPasswordExpiresAt: expiresAt,
      },
    });

    const resetUrl = `/redefinir-senha?token=${rawToken}`;

    await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      resetUrl,
    });

    await audit({
      userId: admin.id,
      action: AuditAction.RECUPERACAO_SENHA_SOLICITADA,
      entity: AuditEntity.User,
      entityId: userId,
      after: { generatedByAdmin: true, expiresAt },
    });

    return { success: true, data: { resetUrl } };
  } catch (error) {
    logger.error({ error, context: 'generatePasswordResetLinkAction' }, 'Falha ao gerar link de redefinição.');
    return { success: false, error: 'Erro ao gerar o link de redefinição de senha.' };
  }
}

/**
 * Reenvio / Geração de link de confirmação de conta
 */
export async function resendConfirmationLinkAction(
  userId: string
): Promise<ActionResult<{ confirmUrl: string }>> {
  const admin = await requireRole(CAN_MANAGE_USERS);

  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return { success: false, error: 'Usuário não encontrado.' };
    }

    const rawToken = generateSecureToken(32);
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 horas

    await prisma.user.update({
      where: { id: userId },
      data: {
        emailVerificationTokenHash: tokenHash,
        emailVerificationExpiresAt: expiresAt,
      },
    });

    const confirmUrl = `/confirmar-conta?token=${rawToken}`;

    await sendAccountConfirmationEmail({
      to: user.email,
      name: user.name,
      confirmUrl,
      isInvite: false,
    });

    await audit({
      userId: admin.id,
      action: AuditAction.CONFIRMACAO_REENVIADA,
      entity: AuditEntity.User,
      entityId: userId,
      after: { expiresAt },
    });

    return { success: true, data: { confirmUrl } };
  } catch (error) {
    logger.error({ error, context: 'resendConfirmationLinkAction' }, 'Falha ao reenviar confirmação.');
    return { success: false, error: 'Erro ao gerar link de confirmação.' };
  }
}

/**
 * Desbloqueio manual de conta sob lockout por força bruta
 */
export async function unlockUserAction(userId: string): Promise<ActionResult<void>> {
  const admin = await requireRole(CAN_MANAGE_USERS);

  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return { success: false, error: 'Usuário não encontrado.' };
    }

    await prisma.user.update({
      where: { id: userId },
      data: {
        lockedUntil: null,
        failedLoginAttempts: 0,
      },
    });

    await audit({
      userId: admin.id,
      action: AuditAction.CONTA_DESBLOQUEADA,
      entity: AuditEntity.User,
      entityId: userId,
      before: {
        lockedUntil: user.lockedUntil,
        failedLoginAttempts: user.failedLoginAttempts,
      },
      after: {
        lockedUntil: null,
        failedLoginAttempts: 0,
      },
    });

    revalidatePath('/admin/users');

    return { success: true, data: undefined };
  } catch (error) {
    logger.error({ error, context: 'unlockUserAction' }, 'Falha ao desbloquear conta de usuário.');
    return { success: false, error: 'Erro ao desbloquear usuário.' };
  }
}

/**
 * Consulta o histórico de auditoria associado a um usuário
 */
export async function getUserAuditLogsAction(
  userId: string
): Promise<ActionResult<AuditLogSummary[]>> {
  await requireRole(CAN_MANAGE_USERS);

  try {
    const logs = await prisma.auditLog.findMany({
      where: {
        OR: [
          { userId },
          { entity: 'User', entityId: userId },
        ],
      },
      orderBy: { createdAt: 'desc' },
      take: 25,
      select: {
        id: true,
        action: true,
        entity: true,
        entityId: true,
        before: true,
        after: true,
        createdAt: true,
      },
    });

    return {
      success: true,
      data: logs,
    };
  } catch (error) {
    logger.error({ error, context: 'getUserAuditLogsAction' }, 'Falha ao buscar logs de auditoria do usuário.');
    return { success: false, error: 'Erro ao carregar histórico de auditoria.' };
  }
}
