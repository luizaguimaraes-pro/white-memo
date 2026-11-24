import 'server-only';
import fs from 'node:fs/promises';
import path from 'node:path';
import { logger } from '@/lib/logger';

/** Chaves de ambiente gerenciáveis pelo painel administrativo. */
export const ALLOWED_ENV_KEYS = new Set([
  'APP_URL',
  'NEXT_PUBLIC_SITE_URL',
  'PORT',
  'LOG_LEVEL',
  'S3_ENDPOINT',
  'S3_REGION',
  'S3_ACCESS_KEY',
  'S3_SECRET_KEY',
  'S3_BUCKET_NAME',
  'MEMORIA_CLIENT',
  'ENCRYPTION_KEY',
  'AUDIT_GENESIS_HASH',
  'AUTH_SESSION_TTL_SECONDS',
  'AUTH_MAX_FAILED_ATTEMPTS',
  'AUTH_LOCKOUT_DURATION_MINUTES',
  'STORAGE_PRESIGNED_TTL_SECONDS',
  'MAX_UPLOAD_SIZE_MB',
  'MAX_VIDEO_UPLOAD_SIZE_GB',
  'TMP_UPLOAD_CLEANUP_HOURS',
  'RATE_LIMIT_ENABLED',
  'RATE_LIMIT_MAX_REQUESTS',
  'RATE_LIMIT_WINDOW_SECONDS',
  'AUTH_SESSION_BIND_USER_AGENT',
  'OCR_ENABLED',
  'OCR_MAX_CONCURRENCY',
  'OCR_TIMEOUT_SECONDS',
  'AUTH_PASSWORD_MIN_LENGTH',
  'MAINTENANCE_MODE',
  'READ_ONLY_MODE',
  'SECURITY_ALERT_WEBHOOK_URL',
  'CORS_ALLOWED_ORIGINS',
  'SMTP_ENABLED',
  'SMTP_HOST',
  'SMTP_PORT',
  'SMTP_SECURITY',
  'SMTP_USER',
  'SMTP_PASS',
  'SMTP_FROM',
  'SMTP_FROM_NAME',
  'SMTP_REPLY_TO',
  'SMTP_IGNORE_TLS_ERRORS',
]);

/** Caminho absoluto do arquivo .env. */
export function getEnvFilePath(): string {
  return path.resolve(process.cwd(), '.env');
}

/** Verifica se o .env ou o diretório pai possui permissão de escrita. */
export async function isEnvDiskWritable(targetPath = getEnvFilePath()): Promise<boolean> {
  try {
    await fs.access(targetPath, fs.constants.W_OK);
    return true;
  } catch {
    try {
      const parentDir = path.dirname(targetPath);
      await fs.access(parentDir, fs.constants.W_OK);
      return true;
    } catch {
      return false;
    }
  }
}

/** Sanitiza valor contra injeção CRLF. */
function sanitizeEnvValue(raw: unknown): string {
  if (raw === undefined || raw === null) return '';
  const str = String(raw);
  if (/[\r\n]/.test(str)) {
    throw new Error('Tentativa de injeção CRLF detectada. O valor da variável não pode conter quebras de linha.');
  }
  return str.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

export interface UpdateEnvResult {
  readonly success: boolean;
  readonly updatedKeys: readonly string[];
  readonly backupCreated: boolean;
  readonly diskWritten: boolean;
  readonly error?: string;
}

/** Atualiza o .env de forma atômica com backup (.env.bak) e hot-reload em process.env. */
export async function updateEnvFile(
  updates: Record<string, string | number | boolean | undefined>,
  targetPath = getEnvFilePath()
): Promise<UpdateEnvResult> {
  const sanitizedUpdates: Record<string, string> = {};
  const updatedKeys: string[] = [];

  for (const [key, value] of Object.entries(updates)) {
    if (!ALLOWED_ENV_KEYS.has(key)) {
      logger.warn({ key, context: 'updateEnvFile' }, 'Chave rejeitada por não pertencer à whitelist de variáveis gerenciáveis.');
      continue;
    }
    if (value !== undefined) {
      sanitizedUpdates[key] = sanitizeEnvValue(value);
      updatedKeys.push(key);
    }
  }

  if (updatedKeys.length === 0) {
    return {
      success: true,
      updatedKeys: [],
      backupCreated: false,
      diskWritten: false,
    };
  }

  let originalContent = '';
  let fileExisted = false;

  try {
    originalContent = await fs.readFile(/*turbopackIgnore: true*/ targetPath, 'utf-8');
    fileExisted = true;
  } catch (err: unknown) {
    const error = err as { code?: string };
    if (error.code !== 'ENOENT') {
      logger.error({ error: err, targetPath, context: 'updateEnvFile:readFile' }, 'Falha ao ler o arquivo .env.');
    }
  }

  // Backup do .env
  let backupCreated = false;
  if (fileExisted) {
    try {
      const backupPath = `${targetPath}.bak`;
      await fs.writeFile(/*turbopackIgnore: true*/ backupPath, originalContent, 'utf-8');
      backupCreated = true;
    } catch (backupErr) {
      logger.warn({ error: backupErr, context: 'updateEnvFile:backup' }, 'Não foi possível gerar backup .env.bak (permissão de escrita restrita).');
    }
  }

  // Atualiza linhas existentes mantendo formato
  const lines = originalContent.length > 0 ? originalContent.split(/\r?\n/) : [];
  const processedKeys = new Set<string>();

  const newLines = lines.map((line) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('#') || trimmed.length === 0) {
      return line;
    }

    const match = line.match(/^(\s*(?:export\s+)?)([A-Za-z0-9_]+)=(.*)$/);
    if (!match) {
      return line;
    }

    const [, prefix, lineKey] = match;
    if (lineKey in sanitizedUpdates) {
      processedKeys.add(lineKey);
      const val = sanitizedUpdates[lineKey];
      return `${prefix}${lineKey}="${val}"`;
    }

    return line;
  });

  // Adiciona variáveis novas
  for (const key of updatedKeys) {
    if (!processedKeys.has(key)) {
      const val = sanitizedUpdates[key];
      newLines.push(`${key}="${val}"`);
    }
  }

  const finalContent = newLines.join('\n') + (newLines[newLines.length - 1] === '' ? '' : '\n');

  let diskWritten = false;
  try {
    await fs.writeFile(/*turbopackIgnore: true*/ targetPath, finalContent, 'utf-8');
    diskWritten = true;
  } catch (writeErr) {
    logger.error(
      { error: writeErr, targetPath, context: 'updateEnvFile:writeFile' },
      'Não foi possível escrever o arquivo .env no disco (sistema de arquivos em modo somente leitura).'
    );
  }

  // Hot-reload no process.env
  for (const [key, val] of Object.entries(sanitizedUpdates)) {
    process.env[key] = val;
  }

  logger.info(
    { updatedKeys, diskWritten, backupCreated, context: 'updateEnvFile' },
    '[EnvManager] Variáveis de ambiente sincronizadas com sucesso.'
  );

  return {
    success: true,
    updatedKeys,
    backupCreated,
    diskWritten,
  };
}
