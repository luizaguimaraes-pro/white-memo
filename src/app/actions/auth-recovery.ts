'use server';

import { headers } from 'next/headers';
import { prisma } from '@/lib/db';
import { audit, hashPassword, verifyPassword } from '@/lib/auth';
import { AuditAction, AuditEntity } from '@/lib/constants';
import { logger } from '@/lib/logger';
import { generateSecureToken, hashToken } from '@/lib/security/tokens';
import { checkRateLimit } from '@/lib/security/rate-limiter';
import { z } from 'zod';
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  confirmAccountSchema,
} from '@/lib/schemas/auth';
import { emailTaskQueue, EmailTaskType } from '@/lib/queue/email-task-queue';

export type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

/**
 * Solicitação pública de redefinição de senha com proteção anti-enumeração e timing-safe
 */
export async function requestPasswordResetAction(
  formData: FormData
): Promise<ActionResult<{ message: string }>> {
  const emailRaw = formData.get('email');
  const parsed = forgotPasswordSchema.safeParse({ email: emailRaw });

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? 'Informe um e-mail válido.',
    };
  }

  const { email } = parsed.data;
  const genericSuccessMessage =
    'Se este endereço de e-mail estiver cadastrado, as instruções para redefinição de senha foram enviadas.';

  // Rate Limiting por IP para mitigação de spam e abuso de conexões SMTP
  let clientIp = '127.0.0.1';
  try {
    const headerList = await headers();
    clientIp =
      headerList.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      headerList.get('x-real-ip') ||
      '127.0.0.1';
  } catch {
    // Headers indisponíveis em ambiente de testes unitários isolados
  }

  const rateCheck = checkRateLimit(`pwd-reset:ip:${clientIp}`, {
    maxRequests: 5,
    windowSeconds: 15 * 60,
  });

  if (!rateCheck.success) {
    const minutes = Math.max(1, Math.ceil(rateCheck.resetMs / 60000));
    return {
      success: false,
      error: `Muitas solicitações a partir deste endereço de rede. Aguarde ${minutes} minuto(s) antes de tentar novamente.`,
    };
  }

  try {
    const user = await prisma.user.findUnique({ where: { email } });

    if (user && user.active) {
      const rawToken = generateSecureToken(32);
      const tokenHash = hashToken(rawToken);
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hora

      await prisma.user.update({
        where: { id: user.id },
        data: {
          resetPasswordTokenHash: tokenHash,
          resetPasswordExpiresAt: expiresAt,
        },
      });

      const resetUrl = `/redefinir-senha?token=${rawToken}`;
      emailTaskQueue.enqueue(EmailTaskType.PASSWORD_RESET, {
        to: user.email,
        name: user.name,
        resetUrl,
        userId: user.id,
      });
    }

    return {
      success: true,
      data: { message: genericSuccessMessage },
    };
  } catch (error) {
    logger.error({ error, context: 'requestPasswordResetAction' }, 'Erro ao processar recuperação de senha.');
    // Resposta timing-safe / anti-enumeração preservada mesmo em erro não crítico
    return {
      success: true,
      data: { message: genericSuccessMessage },
    };
  }
}

/**
 * Validação prévia de token de redefinição para renderização segura do formulário
 */
export async function validateResetTokenAction(
  token: string
): Promise<ActionResult<{ valid: boolean; email?: string }>> {
  if (!token || token.length < 32) {
    return { success: false, error: 'Token inválido ou malformado.' };
  }

  try {
    const tokenHash = hashToken(token);
    const user = await prisma.user.findUnique({
      where: { resetPasswordTokenHash: tokenHash },
      select: {
        id: true,
        email: true,
        resetPasswordExpiresAt: true,
        active: true,
      },
    });

    if (!user || !user.active) {
      return { success: false, error: 'Link de recuperação inválido.' };
    }

    if (!user.resetPasswordExpiresAt || user.resetPasswordExpiresAt < new Date()) {
      return { success: false, error: 'Este link de recuperação expirou. Solicite um novo link.' };
    }

    // Mascara o e-mail para exibição segura: ex***@inst***.org
    const [name, domain] = user.email.split('@');
    const masked = `${name.slice(0, 2)}***@${domain}`;

    return {
      success: true,
      data: { valid: true, email: masked },
    };
  } catch (error) {
    logger.error({ error, context: 'validateResetTokenAction' }, 'Erro ao validar token.');
    return { success: false, error: 'Não foi possível validar o link no momento.' };
  }
}

/**
 * Execução da redefinição de senha com invalidação imediata do token e reset de lockout
 */
export async function resetPasswordAction(
  formData: FormData
): Promise<ActionResult<{ message: string }>> {
  const raw = {
    token: String(formData.get('token') ?? ''),
    senha: String(formData.get('senha') ?? ''),
    confirmar: String(formData.get('confirmar') ?? ''),
  };

  const parsed = resetPasswordSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? 'Dados inválidos.',
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const { token, senha } = parsed.data;

  try {
    const tokenHash = hashToken(token);
    const user = await prisma.user.findUnique({
      where: { resetPasswordTokenHash: tokenHash },
    });

    if (!user || !user.active) {
      return {
        success: false,
        error: 'Link de redefinição inválido ou já utilizado. Solicite uma nova redefinição.',
      };
    }

    if (!user.resetPasswordExpiresAt || user.resetPasswordExpiresAt < new Date()) {
      return {
        success: false,
        error: 'Este link de redefinição expirou. Por favor, solicite um novo link.',
      };
    }

    // Prevenção de reutilização da senha atual
    if (user.passwordHash) {
      const isSamePassword = await verifyPassword(senha, user.passwordHash);
      if (isSamePassword) {
        return {
          success: false,
          error: 'A nova senha não pode ser idêntica à senha anterior. Escolha uma senha diferente.',
        };
      }
    }

    const newPasswordHash = await hashPassword(senha);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: newPasswordHash,
        resetPasswordTokenHash: null,
        resetPasswordExpiresAt: null,
        failedLoginAttempts: 0,
        lockedUntil: null,
        forcePasswordChange: false,
        // Ao redefinir com sucesso pelo link enviado ao e-mail, o e-mail é confirmado por posse comprovada
        emailVerifiedAt: user.emailVerifiedAt ?? new Date(),
      },
    });

    await audit({
      userId: user.id,
      action: AuditAction.SENHA_REDEFINIDA,
      entity: AuditEntity.User,
      entityId: user.id,
      after: { at: new Date() },
    });

    return {
      success: true,
      data: { message: 'Senha redefinida com sucesso! Você já pode entrar com suas novas credenciais.' },
    };
  } catch (error) {
    logger.error({ error, context: 'resetPasswordAction' }, 'Falha ao redefinir senha.');
    return {
      success: false,
      error: 'Ocorreu um erro interno ao redefinir a senha. Tente novamente.',
    };
  }
}

/**
 * Confirmação de conta pública com token SHA-256
 */
export async function confirmAccountAction(
  token: string
): Promise<ActionResult<{ email: string; name: string }>> {
  const parsed = confirmAccountSchema.safeParse({ token });
  if (!parsed.success) {
    return { success: false, error: 'Token de confirmação inválido.' };
  }

  try {
    const tokenHash = hashToken(parsed.data.token);
    const user = await prisma.user.findUnique({
      where: { emailVerificationTokenHash: tokenHash },
    });

    if (!user) {
      return {
        success: false,
        error: 'Link de confirmação inválido ou este endereço já foi confirmado.',
      };
    }

    if (user.emailVerificationExpiresAt && user.emailVerificationExpiresAt < new Date()) {
      return {
        success: false,
        error: 'Este link de confirmação expirou. Contate o administrador para reenviar o convite.',
      };
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerifiedAt: new Date(),
        emailVerificationTokenHash: null,
        emailVerificationExpiresAt: null,
        active: true,
      },
    });

    await audit({
      userId: user.id,
      action: AuditAction.CONTA_CONFIRMADA,
      entity: AuditEntity.User,
      entityId: user.id,
      after: { email: user.email },
    });

    return {
      success: true,
      data: { email: user.email, name: user.name },
    };
  } catch (error) {
    logger.error({ error, context: 'confirmAccountAction' }, 'Falha ao confirmar conta.');
    return {
      success: false,
      error: 'Erro interno ao confirmar a conta. Tente novamente.',
    };
  }
}
