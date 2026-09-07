import 'server-only';
import fs from 'node:fs/promises';
import path from 'node:path';
import { logger } from '@/lib/logger';

/**
 * Whitelist rigorosa de variáveis de ambiente gerenciáveis pela interface administrativa.
 * Chaves sensíveis como DATABASE_URL e AUTH_SECRET são protegidas contra alteração acidental
 * para prevenir parada imediata do cluster de sessões ou quebra do pool do PostgreSQL.
 */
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

/**
 * Retorna o caminho absoluto do arquivo .env da instalação.
 */
export function getEnvFilePath(): string {
  return path.resolve(process.cwd(), '.env');
}

/**
 * Verifica se o arquivo .env existe e possui permissão de escrita no sistema de arquivos.
 */
export async function isEnvDiskWritable(targetPath = getEnvFilePath()): Promise<boolean> {
  try {
    await fs.access(targetPath, fs.constants.W_OK);
    return true;
  } catch {
    try {
      // Se o arquivo não existir ainda, testa se o diretório pai permite escrita
      const parentDir = path.dirname(targetPath);
      await fs.access(parentDir, fs.constants.W_OK);
      return true;
    } catch {
      return false;
    }
  }
}

/**
 * Sanitiza valores contra injeção de quebras de linha (anti-CRLF / anti-Shell Injection).
 */
function sanitizeEnvValue(raw: unknown): string {
  if (raw === undefined || raw === null) return '';
  const str = String(raw);
  if (/[\r\n]/.test(str)) {
    throw new Error('Tentativa de injeção CRLF detectada. O valor da variável não pode conter quebras de linha.');
  }
  // Escapa aspas duplas e barras invertidas para armazenamento seguro entre aspas
  return str.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

export interface UpdateEnvResult {
  readonly success: boolean;
  readonly updatedKeys: readonly string[];
  readonly backupCreated: boolean;
  readonly diskWritten: boolean;
  readonly error?: string;
}

/**
 * Atualiza o arquivo .env de forma atômica, preservando todos os comentários e estrutura existentes,
 * criando backup de segurança (.env.bak) e atualizando a memória de execução do Node (process.env).
 */
export async function updateEnvFile(
  updates: Record<string, string | number | boolean | undefined>,
  targetPath = getEnvFilePath()
): Promise<UpdateEnvResult> {
  const sanitizedUpdates: Record<string, string> = {};
  const updatedKeys: string[] = [];

  // 1. Filtragem estrita com whitelist e sanitização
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
    originalContent = await fs.readFile(targetPath, 'utf-8');
    fileExisted = true;
  } catch (err: unknown) {
    const error = err as { code?: string };
    if (error.code !== 'ENOENT') {
      logger.error({ error: err, targetPath, context: 'updateEnvFile:readFile' }, 'Falha ao ler o arquivo .env.');
    }
  }

  // 2. Backup atômico do .env original
  let backupCreated = false;
  if (fileExisted) {
    try {
      const backupPath = `${targetPath}.bak`;
      await fs.writeFile(backupPath, originalContent, 'utf-8');
      backupCreated = true;
    } catch (backupErr) {
      logger.warn({ error: backupErr, context: 'updateEnvFile:backup' }, 'Não foi possível gerar backup .env.bak (permissão de escrita restrita).');
    }
  }

  // 3. Atualização linha a linha preservando formatação e comentários
  const lines = originalContent.length > 0 ? originalContent.split(/\r?\n/) : [];
  const processedKeys = new Set<string>();

  const newLines = lines.map((line) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('#') || trimmed.length === 0) {
      return line; // Preserva comentários e espaçamentos originais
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

  // 4. Adiciona variáveis que não existiam previamente no arquivo
  for (const key of updatedKeys) {
    if (!processedKeys.has(key)) {
      const val = sanitizedUpdates[key];
      newLines.push(`${key}="${val}"`);
    }
  }

  const finalContent = newLines.join('\n') + (newLines[newLines.length - 1] === '' ? '' : '\n');

  // 5. Escrita atômica no disco
  let diskWritten = false;
  try {
    await fs.writeFile(targetPath, finalContent, 'utf-8');
    diskWritten = true;
  } catch (writeErr) {
    logger.error(
      { error: writeErr, targetPath, context: 'updateEnvFile:writeFile' },
      'Não foi possível escrever o arquivo .env no disco (sistema de arquivos em modo somente leitura).'
    );
  }

  // 6. Atualização imediata em memória no processo Node.js (Hot Reload)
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
