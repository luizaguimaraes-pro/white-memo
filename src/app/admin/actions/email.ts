'use server';

import { revalidatePath } from 'next/cache';
import { requireRole, CAN_MANAGE_USERS, audit } from '@/lib/auth';
import { AuditAction, AuditEntity, EMAIL_CONFIG_KEY } from '@/lib/constants';
import { logger } from '@/lib/logger';
import { getSystemSetting, setSystemSetting } from '@/lib/system-settings';
import { getTenantConfig } from '@/lib/brand/tenant';
import { encryptSecret } from '@/lib/security/encryption';
import { z } from 'zod';
import {
  emailConfigSchema,
  testEmailSchema,
  verifyDomainSchema,
  EMAIL_SECURITY_MODE,
  type SafeEmailConfig,
  type StoredEmailConfig,
} from '@/lib/schemas/email-config';
import { verifySmtpConnectionAndSendTest } from '@/lib/email/dispatcher';
import {
  checkDomainDnsHealth,
  type DomainHealthResult,
} from '@/lib/email/dns-verifier';
import {
  EmailTaskType,
  EmailTaskStatus,
  type SafeEmailTaskJob,
} from '@/lib/queue/email-task-contracts';
import { emailTaskQueue } from '@/lib/queue/email-task-queue';

export type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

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

// Rate limiter em memória (Janela deslizante: 5 testes a cada 10 minutos por administrador)
const testEmailRateLimitMap = new Map<string, number[]>();

function checkRateLimit(userId: string, limit = 5, windowMs = 10 * 60 * 1000): boolean {
  const now = Date.now();
  const timestamps = (testEmailRateLimitMap.get(userId) || []).filter((ts) => now - ts < windowMs);
  if (timestamps.length >= limit) {
    return false;
  }
  timestamps.push(now);
  testEmailRateLimitMap.set(userId, timestamps);
  return true;
}

/**
 * Consulta a configuração atual de SMTP para exibição na interface administrativa.
 * Assegura que senhas e segredos nunca sejam enviados ao navegador.
 */
export async function getEmailSettingsAction(): Promise<ActionResult<SafeEmailConfig>> {
  await requireRole(CAN_MANAGE_USERS);

  try {
    const stored = await getSystemSetting<StoredEmailConfig>(EMAIL_CONFIG_KEY);
    const tenant = await getTenantConfig();

    if (stored) {
      const isLegacyName = !stored.fromName || stored.fromName.trim().toLowerCase() === 'white memo';
      const isLegacyEmail = !stored.fromEmail || stored.fromEmail.includes('whitememo.local');
      const fallbackDomain = tenant.institution.url
        ? tenant.institution.url.replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/^www\./, '')
        : 'instituicao.gov.br';

      const safeConfig: SafeEmailConfig = {
        enabled: stored.enabled,
        host: stored.host,
        port: stored.port,
        security: stored.security,
        authRequired: stored.authRequired,
        user: stored.user ?? '',
        hasPassword: Boolean(stored.encryptedPass || process.env.SMTP_PASS),
        ignoreTlsErrors: stored.ignoreTlsErrors ?? false,
        fromName: (isLegacyName ? tenant.institution.name : stored.fromName.trim()) || 'Centro de Memória',
        fromEmail: isLegacyEmail
          ? (stored.user && stored.user.includes('@') ? stored.user : `noreply@${fallbackDomain}`)
          : stored.fromEmail ?? '',
        replyTo: stored.replyTo ?? '',
        customAppUrl: stored.customAppUrl ?? (process.env.APP_URL || process.env.NEXT_PUBLIC_SITE_URL || ''),
        updatedAt: stored.updatedAt,
        configSource: 'database',
      };

      return {
        success: true,
        data: safeConfig,
      };
    }

    // Se ainda não houver configuração gravada no banco, verifica se há variáveis no .env
    const hasEnvConfig = Boolean(process.env.SMTP_HOST && process.env.SMTP_HOST.trim().length > 0);

    const safeConfig: SafeEmailConfig = {
      enabled: hasEnvConfig ? process.env.SMTP_ENABLED !== 'false' : false,
      host: process.env.SMTP_HOST?.trim() || '',
      port: process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : 587,
      security: (process.env.SMTP_SECURITY as StoredEmailConfig['security']) || EMAIL_SECURITY_MODE.TLS,
      authRequired: process.env.SMTP_USER ? true : true,
      user: process.env.SMTP_USER?.trim() || '',
      hasPassword: Boolean(process.env.SMTP_PASS && process.env.SMTP_PASS.trim().length > 0),
      ignoreTlsErrors: process.env.SMTP_IGNORE_TLS_ERRORS === 'true',
      fromName: process.env.SMTP_FROM_NAME?.trim() || tenant.institution.name || 'Centro de Memória',
      fromEmail: process.env.SMTP_FROM?.trim() || '',
      replyTo: process.env.SMTP_REPLY_TO?.trim() || '',
      customAppUrl: (process.env.APP_URL || process.env.NEXT_PUBLIC_SITE_URL)?.trim() || '',
      configSource: hasEnvConfig ? 'env' : 'default',
    };

    return {
      success: true,
      data: safeConfig,
    };
  } catch (error) {
    logger.error({ error, context: 'getEmailSettingsAction' }, 'Falha ao buscar configurações de email.');
    return {
      success: false,
      error: 'Erro interno ao consultar configurações de e-mail.',
    };
  }
}

/**
 * Salva a configuração de SMTP e identidade de envio.
 * Criptografa a senha em repouso caso tenha sido preenchida.
 * Se o campo de senha estiver vazio, preserva a senha anteriormente cifrada.
 */
export async function saveEmailSettingsAction(
  input: unknown
): Promise<ActionResult<SafeEmailConfig>> {
  const admin = await requireRole(CAN_MANAGE_USERS);

  const parsed = emailConfigSchema.safeParse(normalizeActionInput(input));
  if (!parsed.success) {
    return {
      success: false,
      error: 'Dados de configuração de e-mail inválidos.',
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const {
    enabled,
    host,
    port,
    security,
    authRequired,
    user,
    pass,
    ignoreTlsErrors,
    fromName,
    fromEmail,
    replyTo,
    customAppUrl,
  } = parsed.data;

  try {
    const existing = await getSystemSetting<StoredEmailConfig>(EMAIL_CONFIG_KEY);

    let encryptedPass: string | undefined = existing?.encryptedPass;

    if (pass && pass.trim().length > 0) {
      encryptedPass = encryptSecret(pass.trim());
    } else if (!authRequired) {
      encryptedPass = undefined;
    }

    // Se estiver ativando com autenticação obrigatória e sem senha cadastrada
    if (enabled && authRequired && !encryptedPass && !process.env.SMTP_PASS) {
      return {
        success: false,
        error: 'É necessário informar uma senha para a autenticação do servidor.',
        fieldErrors: { pass: ['Informe a senha do servidor de e-mail.'] },
      };
    }

    const tenant = await getTenantConfig();
    const cleanFromName =
      fromName && fromName.trim().toLowerCase() !== 'white memo'
        ? fromName.trim()
        : (tenant.institution.name?.trim() || 'Centro de Memória');

    const nextRecord: StoredEmailConfig = {
      enabled,
      host,
      port,
      security,
      authRequired,
      user: user || '',
      encryptedPass,
      ignoreTlsErrors: ignoreTlsErrors || false,
      fromName: cleanFromName,
      fromEmail,
      replyTo: replyTo || '',
      customAppUrl: customAppUrl || '',
      updatedAt: new Date().toISOString(),
    };

    await setSystemSetting(EMAIL_CONFIG_KEY, nextRecord);

    await audit({
      userId: admin.id,
      action: AuditAction.CONFIGURACAO_EMAIL_ATUALIZADA,
      entity: AuditEntity.SystemSetting,
      entityId: EMAIL_CONFIG_KEY,
      before: existing
        ? {
            enabled: existing.enabled,
            host: existing.host,
            port: existing.port,
            security: existing.security,
            authRequired: existing.authRequired,
            user: existing.user,
            fromName: existing.fromName,
            fromEmail: existing.fromEmail,
          }
        : null,
      after: {
        enabled: nextRecord.enabled,
        host: nextRecord.host,
        port: nextRecord.port,
        security: nextRecord.security,
        authRequired: nextRecord.authRequired,
        user: nextRecord.user,
        fromName: nextRecord.fromName,
        fromEmail: nextRecord.fromEmail,
      },
    });

    revalidatePath('/admin/email');

    return {
      success: true,
      data: {
        enabled: nextRecord.enabled,
        host: nextRecord.host,
        port: nextRecord.port,
        security: nextRecord.security,
        authRequired: nextRecord.authRequired,
        user: nextRecord.user || '',
        hasPassword: Boolean(nextRecord.encryptedPass || process.env.SMTP_PASS),
        ignoreTlsErrors: nextRecord.ignoreTlsErrors || false,
        fromName: nextRecord.fromName,
        fromEmail: nextRecord.fromEmail,
        replyTo: nextRecord.replyTo || '',
        customAppUrl: nextRecord.customAppUrl || '',
        updatedAt: nextRecord.updatedAt,
        configSource: 'database',
      },
    };
  } catch (error) {
    logger.error({ error, context: 'saveEmailSettingsAction' }, 'Falha ao salvar configurações de email.');
    return {
      success: false,
      error: 'Erro interno ao salvar configurações de e-mail.',
    };
  }
}

/**
 * Dispara teste de envio para o endereço de e-mail informado com controle de taxa (rate-limiting)
 */
export async function testEmailSettingsAction(
  input: unknown
): Promise<ActionResult<{ message: string; details?: Record<string, unknown> }>> {
  const admin = await requireRole(CAN_MANAGE_USERS);

  if (!checkRateLimit(admin.id)) {
    return {
      success: false,
      error: 'Limite de disparos de teste atingido (máximo de 5 envios a cada 10 minutos). Aguarde alguns instantes.',
    };
  }

  const parsed = testEmailSchema.safeParse(normalizeActionInput(input));
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? 'Informe um e-mail válido para o teste.',
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const { recipientEmail } = parsed.data;

  try {
    const testResult = await verifySmtpConnectionAndSendTest({
      recipientEmail,
    });

    if (!testResult.success) {
      return {
        success: false,
        error: testResult.message,
      };
    }

    await audit({
      userId: admin.id,
      action: AuditAction.EMAIL_TESTE_ENVIADO,
      entity: AuditEntity.SystemSetting,
      entityId: EMAIL_CONFIG_KEY,
      after: {
        recipientEmail,
        timestamp: new Date().toISOString(),
      },
    });

    return {
      success: true,
      data: {
        message: testResult.message,
        details: testResult.details,
      },
    };
  } catch (error) {
    logger.error({ error, context: 'testEmailSettingsAction' }, 'Falha durante o teste de e-mail.');
    return {
      success: false,
      error: 'Ocorreu um erro inesperado ao testar o servidor SMTP.',
    };
  }
}

/**
 * Consulta apontamentos de DNS (SPF, DMARC e MX) do domínio para diagnóstico de entregabilidade
 */
export async function verifyDomainDnsAction(
  input: unknown
): Promise<ActionResult<DomainHealthResult>> {
  await requireRole(CAN_MANAGE_USERS);

  const parsed = verifyDomainSchema.safeParse(normalizeActionInput(input));
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? 'Domínio ou e-mail inválido para verificação.',
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const { domainOrEmail } = parsed.data;

  try {
    const health = await checkDomainDnsHealth(domainOrEmail);
    return {
      success: true,
      data: health,
    };
  } catch (error) {
    logger.error({ error, domainOrEmail, context: 'verifyDomainDnsAction' }, 'Erro ao consultar registros DNS.');
    return {
      success: false,
      error: 'Não foi possível consultar os registros DNS no momento.',
    };
  }
}

/**
 * Enfileira um disparo de e-mail de teste para execução assíncrona pela fila.
 * Retorna imediatamente com o ID da tarefa para desbloquear a interface e botões.
 */
export async function enqueueTestEmailAction(
  input: unknown
): Promise<ActionResult<{ jobId: string; status: EmailTaskStatus }>> {
  const admin = await requireRole(CAN_MANAGE_USERS);

  if (!checkRateLimit(admin.id)) {
    return {
      success: false,
      error: 'Limite de disparos de teste atingido (máximo de 5 envios a cada 10 minutos). Aguarde alguns instantes.',
    };
  }

  const parsed = testEmailSchema.safeParse(normalizeActionInput(input));
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? 'Informe um e-mail válido para o teste.',
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const { recipientEmail } = parsed.data;

  try {
    const job = emailTaskQueue.enqueue(EmailTaskType.TEST_EMAIL, {
      recipientEmail,
      adminId: admin.id,
    });

    return {
      success: true,
      data: {
        jobId: job.id,
        status: job.status,
      },
    };
  } catch (error) {
    logger.error({ error, context: 'enqueueTestEmailAction' }, 'Falha ao enfileirar teste de e-mail.');
    return {
      success: false,
      error: 'Erro interno ao enfileirar e-mail de teste.',
    };
  }
}

/**
 * Enfileira a verificação de apontamentos DNS para execução assíncrona pela fila.
 * Retorna imediatamente com o ID da tarefa para desbloquear a interface e botões.
 */
export async function enqueueVerifyDnsAction(
  input: unknown
): Promise<ActionResult<{ jobId: string; status: EmailTaskStatus }>> {
  await requireRole(CAN_MANAGE_USERS);

  const parsed = verifyDomainSchema.safeParse(normalizeActionInput(input));
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? 'Domínio ou e-mail inválido para verificação.',
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const { domainOrEmail } = parsed.data;

  try {
    const job = emailTaskQueue.enqueue(EmailTaskType.VERIFY_DNS, {
      domainOrEmail,
    });

    return {
      success: true,
      data: {
        jobId: job.id,
        status: job.status,
      },
    };
  } catch (error) {
    logger.error({ error, context: 'enqueueVerifyDnsAction' }, 'Falha ao enfileirar verificação de DNS.');
    return {
      success: false,
      error: 'Erro interno ao enfileirar verificação de DNS.',
    };
  }
}

/**
 * Consulta o status e resultado de uma tarefa assíncrona na fila de e-mail/DNS.
 */
export async function getEmailTaskStatusAction(
  jobId: string
): Promise<ActionResult<SafeEmailTaskJob>> {
  await requireRole(CAN_MANAGE_USERS);

  if (!jobId || typeof jobId !== 'string') {
    return {
      success: false,
      error: 'Identificador de tarefa inválido.',
    };
  }

  const job = emailTaskQueue.getJob(jobId);
  if (!job) {
    return {
      success: false,
      error: 'Tarefa não encontrada na fila.',
    };
  }

  return {
    success: true,
    data: job,
  };
}

