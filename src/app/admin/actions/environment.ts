'use server';

import { revalidatePath } from 'next/cache';
import { requireRole, CAN_MANAGE_USERS, audit } from '@/lib/auth';
import { AuditAction, AuditEntity, ENVIRONMENT_CONFIG_KEY } from '@/lib/constants';
import { logger } from '@/lib/logger';
import { getSystemSetting, setSystemSetting } from '@/lib/system-settings';
import { z } from 'zod';
import {
  environmentSettingsSchema,
  type SafeEnvironmentConfig,
  type LogLevel,
} from '@/lib/schemas/environment';
import {
  updateEnvFile,
  isEnvDiskWritable,
  getEnvFilePath,
} from '@/lib/env-manager';
import { refreshS3ClientConfig } from '@/lib/storage/s3-client';
import {
  testStorageConnectivity,
  createStorageBucket,
  type StorageConnectivityResult,
} from '@/lib/storage/connectivity';
import {
  checkPortAvailability,
  type PortCheckResult,
} from '@/lib/network/port-checker';

export type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

function normalizeActionInput(input: unknown): unknown {
  if (typeof FormData !== 'undefined' && input instanceof FormData) {
    const raw: Record<string, unknown> = {};
    for (const [key, val] of input.entries()) {
      if (typeof val === 'string') {
        const trimmed = val.trim();
        if (trimmed === '') {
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
 * Consulta os parâmetros ativos de ambiente e infraestrutura do servidor
 * sem vazar senhas ou segredos ao navegador.
 */
export async function getEnvironmentSettingsAction(): Promise<ActionResult<SafeEnvironmentConfig>> {
  await requireRole(CAN_MANAGE_USERS);

  try {
    const stored = await getSystemSetting<{ updatedAt?: string }>(ENVIRONMENT_CONFIG_KEY);
    const diskWritable = await isEnvDiskWritable();

    const config: SafeEnvironmentConfig = {
      siteUrl: process.env.APP_URL || process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
      port: Number(process.env.PORT || 3000),
      logLevel: (process.env.LOG_LEVEL as LogLevel) || 'info',
      s3Endpoint: process.env.S3_ENDPOINT || 'http://localhost:9000',
      s3Region: process.env.S3_REGION || 'us-east-1',
      s3BucketName: process.env.S3_BUCKET_NAME || 'whitememo-local',
      s3AccessKey: process.env.S3_ACCESS_KEY || 'admin',
      hasS3SecretKey: Boolean(process.env.S3_SECRET_KEY && process.env.S3_SECRET_KEY.trim().length > 0),
      clientId: process.env.CLIENT_ID || 'acervo-demo',
      activeClient: process.env.MEMORIA_CLIENT || 'arquivo-demo',
      hasEncryptionKey: Boolean(process.env.ENCRYPTION_KEY && process.env.ENCRYPTION_KEY.trim().length > 0),
      auditGenesisHash: process.env.AUDIT_GENESIS_HASH || undefined,
      sessionTtlSeconds: Number(process.env.AUTH_SESSION_TTL_SECONDS || 28800),
      sessionBindUserAgent: process.env.AUTH_SESSION_BIND_USER_AGENT !== 'false',
      maxFailedAttempts: Number(process.env.AUTH_MAX_FAILED_ATTEMPTS || 5),
      lockoutDurationMinutes: Number(process.env.AUTH_LOCKOUT_DURATION_MINUTES || 15),
      presignedTtlSeconds: Number(process.env.STORAGE_PRESIGNED_TTL_SECONDS || 600),
      rateLimitEnabled: process.env.RATE_LIMIT_ENABLED !== 'false',
      rateLimitMaxRequests: Number(process.env.RATE_LIMIT_MAX_REQUESTS || 60),
      rateLimitWindowSeconds: Number(process.env.RATE_LIMIT_WINDOW_SECONDS || 60),
      maxUploadSizeMb: Number(process.env.MAX_UPLOAD_SIZE_MB || 25),
      maxVideoUploadSizeGb: Number(process.env.MAX_VIDEO_UPLOAD_SIZE_GB || 50),
      ocrEnabled: process.env.OCR_ENABLED !== 'false',
      maintenanceMode: process.env.MAINTENANCE_MODE === 'true',
      readOnlyMode: process.env.READ_ONLY_MODE === 'true',
      hasSecurityWebhook: Boolean(process.env.SECURITY_ALERT_WEBHOOK_URL && process.env.SECURITY_ALERT_WEBHOOK_URL.trim().length > 0),
      isDiskWritable: diskWritable,
      envFilePath: getEnvFilePath(),
      updatedAt: stored?.updatedAt,
    };

    return {
      success: true,
      data: config,
    };
  } catch (error) {
    logger.error({ error, context: 'getEnvironmentSettingsAction' }, 'Falha ao consultar configurações de ambiente.');
    return {
      success: false,
      error: 'Erro interno ao consultar configurações de ambiente.',
    };
  }
}

/**
 * Atualiza variáveis de ambiente do sistema com segurança nível NSA:
 * - Validação rigorosa Zod
 * - Escrita atômica no arquivo .env
 * - Atualização imediata em memória no processo Node.js (Hot Reload)
 * - Registro imutável de auditoria no AuditLog
 */
export async function updateEnvironmentSettingsAction(
  input: unknown
): Promise<ActionResult<SafeEnvironmentConfig>> {
  const admin = await requireRole(CAN_MANAGE_USERS);

  const parsed = environmentSettingsSchema.safeParse(normalizeActionInput(input));
  if (!parsed.success) {
    return {
      success: false,
      error: 'Dados de configuração de ambiente inválidos.',
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const {
    siteUrl,
    port,
    logLevel,
    s3Endpoint,
    s3Region,
    s3BucketName,
    s3AccessKey,
    s3SecretKey,
  } = parsed.data;

  try {
    const envUpdates: Record<string, string> = {
      APP_URL: siteUrl,
      PORT: String(port),
      LOG_LEVEL: logLevel,
      S3_ENDPOINT: s3Endpoint,
      S3_REGION: s3Region,
      S3_BUCKET_NAME: s3BucketName,
      S3_ACCESS_KEY: s3AccessKey,
    };

    // Sincroniza também NEXT_PUBLIC_SITE_URL se presente no ambiente para compatibilidade
    if (process.env.NEXT_PUBLIC_SITE_URL !== undefined) {
      envUpdates.NEXT_PUBLIC_SITE_URL = siteUrl;
    }

    if (s3SecretKey && s3SecretKey.trim().length > 0) {
      envUpdates.S3_SECRET_KEY = s3SecretKey.trim();
    }

    // 1. Atualização do arquivo .env físico e da memória de execução
    const updateResult = await updateEnvFile(envUpdates);
    refreshS3ClientConfig();

    // 2. Persistência de timestamp no banco de dados como redundância
    const nowIso = new Date().toISOString();
    await setSystemSetting(ENVIRONMENT_CONFIG_KEY, {
      updatedAt: nowIso,
      updatedBy: admin.id,
      updatedKeys: updateResult.updatedKeys,
    });

    // 3. Auditoria detalhada
    await audit({
      userId: admin.id,
      action: AuditAction.CONFIGURACAO_AMBIENTE_ATUALIZADA,
      entity: AuditEntity.SystemSetting,
      entityId: ENVIRONMENT_CONFIG_KEY,
      after: {
        siteUrl,
        port,
        logLevel,
        s3Endpoint,
        s3Region,
        s3BucketName,
        s3AccessKey,
        hasS3SecretKey: Boolean(s3SecretKey || process.env.S3_SECRET_KEY),
        diskWritten: updateResult.diskWritten,
        backupCreated: updateResult.backupCreated,
      },
    });

    revalidatePath('/admin/ambiente');

    const diskWritable = await isEnvDiskWritable();

    return {
      success: true,
      data: {
        siteUrl,
        port,
        logLevel,
        s3Endpoint,
        s3Region,
        s3BucketName,
        s3AccessKey,
        hasS3SecretKey: Boolean(s3SecretKey || process.env.S3_SECRET_KEY),
        clientId: process.env.CLIENT_ID || 'acervo-demo',
        activeClient: process.env.MEMORIA_CLIENT || 'arquivo-demo',
        hasEncryptionKey: Boolean(process.env.ENCRYPTION_KEY),
        auditGenesisHash: process.env.AUDIT_GENESIS_HASH || undefined,
        sessionTtlSeconds: Number(process.env.AUTH_SESSION_TTL_SECONDS || 28800),
        sessionBindUserAgent: process.env.AUTH_SESSION_BIND_USER_AGENT !== 'false',
        maxFailedAttempts: Number(process.env.AUTH_MAX_FAILED_ATTEMPTS || 5),
        lockoutDurationMinutes: Number(process.env.AUTH_LOCKOUT_DURATION_MINUTES || 15),
        presignedTtlSeconds: Number(process.env.STORAGE_PRESIGNED_TTL_SECONDS || 600),
        rateLimitEnabled: process.env.RATE_LIMIT_ENABLED !== 'false',
        rateLimitMaxRequests: Number(process.env.RATE_LIMIT_MAX_REQUESTS || 60),
        rateLimitWindowSeconds: Number(process.env.RATE_LIMIT_WINDOW_SECONDS || 60),
        maxUploadSizeMb: Number(process.env.MAX_UPLOAD_SIZE_MB || 25),
        maxVideoUploadSizeGb: Number(process.env.MAX_VIDEO_UPLOAD_SIZE_GB || 50),
        ocrEnabled: process.env.OCR_ENABLED !== 'false',
        maintenanceMode: process.env.MAINTENANCE_MODE === 'true',
        readOnlyMode: process.env.READ_ONLY_MODE === 'true',
        hasSecurityWebhook: Boolean(process.env.SECURITY_ALERT_WEBHOOK_URL && process.env.SECURITY_ALERT_WEBHOOK_URL.trim().length > 0),
        isDiskWritable: diskWritable,
        envFilePath: getEnvFilePath(),
        updatedAt: nowIso,
      },
    };
  } catch (error) {
    logger.error({ error, context: 'updateEnvironmentSettingsAction' }, 'Falha ao atualizar variáveis de ambiente.');
    return {
      success: false,
      error: 'Erro inesperado ao salvar as configurações de ambiente.',
    };
  }
}

const testStorageInputSchema = z.object({
  s3Endpoint: z
    .string()
    .trim()
    .min(1, 'Endpoint do S3 é obrigatório.')
    .pipe(z.url('Endpoint deve ser uma URL válida.')),
  s3BucketName: z.string().min(1, 'Nome do bucket é obrigatório.'),
  s3Region: z.string().min(1, 'Região do datacenter é obrigatória.'),
  s3AccessKey: z.string().min(1, 'Chave de acesso (Access Key) é obrigatória.'),
  s3SecretKey: z.string().optional(),
});

/**
 * Executa uma validação em tempo real da conexão com o repositório S3/MinIO:
 * - Sonda porta TCP e detecta recusas ou timeouts
 * - Valida autenticação S3 com as credenciais informadas
 * - Testa a existência e leitura do bucket
 * - Detecta serviços estranhos que ocupam a porta
 */
export async function testStorageConnectionAction(
  input: unknown
): Promise<ActionResult<StorageConnectivityResult>> {
  await requireRole(CAN_MANAGE_USERS);

  const parsed = testStorageInputSchema.safeParse(normalizeActionInput(input));
  if (!parsed.success) {
    return {
      success: false,
      error: 'Parâmetros de teste de armazenamento inválidos.',
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  try {
    const result = await testStorageConnectivity(parsed.data);
    return {
      success: true,
      data: result,
    };
  } catch (error) {
    logger.error({ error, context: 'testStorageConnectionAction' }, 'Falha ao testar conectividade S3.');
    return {
      success: false,
      error: 'Erro interno ao realizar teste de conectividade.',
    };
  }
}

/**
 * Cria o bucket S3 especificado se ele ainda não existir no provedor de armazenamento.
 */
export async function createStorageBucketAction(
  input: unknown
): Promise<ActionResult<{ message: string }>> {
  await requireRole(CAN_MANAGE_USERS);

  const parsed = testStorageInputSchema.safeParse(normalizeActionInput(input));
  if (!parsed.success) {
    return {
      success: false,
      error: 'Parâmetros para criação de bucket inválidos.',
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  try {
    const result = await createStorageBucket(parsed.data);
    if (result.success) {
      return {
        success: true,
        data: { message: result.message },
      };
    }
    return {
      success: false,
      error: result.message,
    };
  } catch (error) {
    logger.error({ error, context: 'createStorageBucketAction' }, 'Falha ao criar bucket S3.');
    return {
      success: false,
      error: 'Erro inesperado ao solicitar criação do bucket.',
    };
  }
}

/**
 * Verifica se uma porta TCP está disponível ou se já está ocupada por outro processo no host.
 */
export async function checkPortAvailabilityAction(
  portInput: unknown
): Promise<ActionResult<PortCheckResult>> {
  await requireRole(CAN_MANAGE_USERS);

  const port = Number(portInput);
  if (isNaN(port) || port < 1 || port > 65535) {
    return {
      success: false,
      error: 'Porta TCP inválida (informe um valor numérico entre 1 e 65535).',
    };
  }

  try {
    const result = await checkPortAvailability(port);
    return {
      success: true,
      data: result,
    };
  } catch (error) {
    logger.error({ error, context: 'checkPortAvailabilityAction' }, 'Falha ao checar disponibilidade de porta.');
    return {
      success: false,
      error: 'Erro interno ao verificar disponibilidade da porta.',
    };
  }
}
