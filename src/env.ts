import { z } from 'zod';
import { logger } from '@/lib/logger';

const optionalEnv = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((val) => (typeof val === 'string' && val.trim() === '' ? undefined : val), schema.optional());

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(3000),
  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']).default('info'),
  DATABASE_URL: z.url('A DATABASE_URL deve ser uma string de conexão válida (URL).'),

  // Segurança & Criptografia (mínimo 256 bits)
  AUTH_SECRET: z.string().min(32, 'A AUTH_SECRET deve possuir no mínimo 32 caracteres (256 bits).'),
  ENCRYPTION_KEY: optionalEnv(
    z.string().min(32, 'ENCRYPTION_KEY deve possuir no mínimo 32 caracteres (ou 64 hexadecimais).')
  ),
  AUDIT_GENESIS_HASH: optionalEnv(
    z.string().regex(/^[0-9a-fA-F]{64}$/, 'AUDIT_GENESIS_HASH deve ser um hash SHA-256 de 64 caracteres.')
  ),

  // URLs Canônicas & Allowlist de Origens
  APP_URL: optionalEnv(z.url('A APP_URL deve ser uma URL válida.')),
  NEXT_PUBLIC_SITE_URL: optionalEnv(z.url('A NEXT_PUBLIC_SITE_URL deve ser uma URL válida.')),
  ALLOWED_ORIGINS: optionalEnv(z.string()),

  // Armazenamento S3 / MinIO
  S3_ENDPOINT: z.url().default('http://localhost:9000'),
  S3_REGION: z.string().default('us-east-1'),
  S3_ACCESS_KEY: z.string().default('admin'),
  S3_SECRET_KEY: z.string().default('admin123'),
  S3_BUCKET_NAME: z.string().default('whitememo-local'),

  // Autenticação & Sessões
  AUTH_SESSION_TTL_SECONDS: optionalEnv(z.coerce.number().int().min(300).max(86400)).default(28800),
  AUTH_MAX_FAILED_ATTEMPTS: optionalEnv(z.coerce.number().int().min(3).max(20)).default(5),
  AUTH_LOCKOUT_DURATION_MINUTES: optionalEnv(z.coerce.number().int().min(1).max(1440)).default(15),
  AUTH_SESSION_BIND_USER_AGENT: optionalEnv(z.enum(['true', 'false']).transform((v) => v === 'true')).default(true),

  // Uploads & Storage
  STORAGE_PRESIGNED_TTL_SECONDS: optionalEnv(z.coerce.number().int().min(60).max(3600)).default(600),
  MAX_UPLOAD_SIZE_MB: optionalEnv(z.coerce.number().int().min(1).max(2048)).default(25),
  MAX_VIDEO_UPLOAD_SIZE_GB: optionalEnv(z.coerce.number().int().min(1).max(500)).default(50),
  TMP_UPLOAD_CLEANUP_HOURS: optionalEnv(z.coerce.number().int().min(1).max(168)).default(24),

  // Rate Limiting
  RATE_LIMIT_ENABLED: optionalEnv(z.enum(['true', 'false']).transform((v) => v === 'true')).default(true),
  RATE_LIMIT_MAX_REQUESTS: optionalEnv(z.coerce.number().int().min(5).max(1000)).default(60),
  RATE_LIMIT_WINDOW_SECONDS: optionalEnv(z.coerce.number().int().min(10).max(3600)).default(60),

  // Processamento & OCR
  OCR_ENABLED: optionalEnv(z.enum(['true', 'false']).transform((v) => v === 'true')).default(true),
  OCR_MAX_CONCURRENCY: optionalEnv(z.coerce.number().int().min(1).max(16)).default(2),
  OCR_TIMEOUT_SECONDS: optionalEnv(z.coerce.number().int().min(10).max(600)).default(120),

  // Política de Senhas
  AUTH_PASSWORD_MIN_LENGTH: optionalEnv(z.coerce.number().int().min(8).max(128)).default(8),

  // Resiliência & Kill-Switch
  MAINTENANCE_MODE: optionalEnv(z.enum(['true', 'false']).transform((v) => v === 'true')).default(false),
  READ_ONLY_MODE: optionalEnv(z.enum(['true', 'false']).transform((v) => v === 'true')).default(false),

  // Alertas SIEM
  SECURITY_ALERT_WEBHOOK_URL: optionalEnv(z.url()),
  CORS_ALLOWED_ORIGINS: optionalEnv(z.string()),

  // Mensageria SMTP
  SMTP_ENABLED: optionalEnv(z.enum(['true', 'false']).transform((v) => v === 'true')),
  SMTP_HOST: optionalEnv(z.string()),
  SMTP_PORT: optionalEnv(z.coerce.number().int().min(1).max(65535)),
  SMTP_SECURITY: optionalEnv(z.enum(['TLS', 'SSL', 'NONE'])),
  SMTP_USER: optionalEnv(z.string()),
  SMTP_PASS: optionalEnv(z.string()),
  SMTP_FROM: optionalEnv(z.string()),
  SMTP_FROM_NAME: optionalEnv(z.string()),
  SMTP_REPLY_TO: optionalEnv(z.string()),
  SMTP_IGNORE_TLS_ERRORS: optionalEnv(z.enum(['true', 'false']).transform((v) => v === 'true')),
}).superRefine((data, ctx) => {
  if (data.NODE_ENV === 'production') {
    const weakSecrets = [
      'whitememo-fallback-secret-for-encryption-min-32',
      'change-me-change-me-change-me-change-me',
      '12345678901234567890123456789012',
    ];
    if (weakSecrets.includes(data.AUTH_SECRET)) {
      ctx.addIssue({
        code: 'custom',
        path: ['AUTH_SECRET'],
        message: 'Em produção, AUTH_SECRET não pode utilizar segredos de exemplo.',
      });
    }

    const isLocalS3 = data.S3_ENDPOINT.includes('localhost') || data.S3_ENDPOINT.includes('127.0.0.1');
    if (!isLocalS3 && (data.S3_ACCESS_KEY === 'admin' || data.S3_SECRET_KEY === 'admin123')) {
      ctx.addIssue({
        code: 'custom',
        path: ['S3_ACCESS_KEY'],
        message: 'Em produção com S3 público/remoto, credenciais padrão do S3/MinIO (admin/admin123) são proibidas.',
      });
    }
  }
});

const isServer = typeof window === 'undefined';
const _env = isServer ? envSchema.safeParse(process.env) : { success: true as const, data: process.env as unknown as z.infer<typeof envSchema> };

if (!_env.success) {
  logger.fatal({ errors: z.formatError(_env.error) }, '❌ [Config] Variáveis de ambiente inválidas ou ausentes');
  process.exit(1);
}

export const env = _env.data;
