import { z } from 'zod';

const optionalEnv = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((val) => (typeof val === 'string' && val.trim() === '' ? undefined : val), schema.optional());

const envSchema = z.object({
  // Ambiente de execução Node
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  
  // Porta de exposição
  PORT: z.coerce.number().default(3000),

  // Nível de Logs (Pino)
  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']).default('info'),
  
  // Banco de Dados
  DATABASE_URL: z.string().url('A DATABASE_URL deve ser uma string de conexão válida (URL).'),
  
  // Segurança (Sessões/JWT)
  AUTH_SECRET: z.string().min(16, 'A AUTH_SECRET deve ter pelo menos 16 caracteres para segurança mínima.'),

  // Criptografia Dedicada em Repouso (AES-256-GCM / Opcional - se omitida deriva com segurança de AUTH_SECRET)
  ENCRYPTION_KEY: optionalEnv(
    z.string().min(16, 'ENCRYPTION_KEY deve possuir no mínimo 16 caracteres de entropia se informada.')
  ),

  // URL Canônica Oficial da Aplicação (Para sitemaps, robots e links em e-mails transacionais)
  APP_URL: optionalEnv(
    z.string().url('A APP_URL deve ser uma URL válida (ex: https://memoria.instituicao.gov.br).')
  ),
  NEXT_PUBLIC_SITE_URL: optionalEnv(
    z.string().url('A NEXT_PUBLIC_SITE_URL deve ser uma URL válida (ex: https://memoria.instituicao.gov.br).')
  ),

  // Storage (S3 / MinIO - Opcional, com fallback para armazenamento local no disco)
  S3_ENDPOINT: z.string().url().default('http://localhost:9000'),
  S3_REGION: z.string().default('us-east-1'),
  S3_ACCESS_KEY: z.string().default('admin'),
  S3_SECRET_KEY: z.string().default('admin123'),
  S3_BUCKET_NAME: z.string().default('whitememo-local'),

  // E-mail & Mensageria SMTP (Opcional - pode ser configurado via .env ou via painel /admin/email)
  SMTP_ENABLED: optionalEnv(
    z.enum(['true', 'false']).transform((v) => v === 'true')
  ),
  SMTP_HOST: optionalEnv(z.string()),
  SMTP_PORT: optionalEnv(z.coerce.number().int().min(1).max(65535)),
  SMTP_SECURITY: optionalEnv(z.enum(['TLS', 'SSL', 'NONE'])),
  SMTP_USER: optionalEnv(z.string()),
  SMTP_PASS: optionalEnv(z.string()),
  SMTP_FROM: optionalEnv(z.string()),
  SMTP_FROM_NAME: optionalEnv(z.string()),
  SMTP_REPLY_TO: optionalEnv(z.string()),
  SMTP_IGNORE_TLS_ERRORS: optionalEnv(
    z.enum(['true', 'false']).transform((v) => v === 'true')
  ),
});

// A validação ocorre em Runtime (Boot).
const isServer = typeof window === 'undefined';
const _env = isServer ? envSchema.safeParse(process.env) : { success: true as const, data: process.env as unknown as z.infer<typeof envSchema> };

if (!_env.success) {
  // Fail-Fast: O processo node aborta o startup se o ambiente for hostil/inválido
  console.error('❌ [Config] Variáveis de ambiente inválidas ou ausentes:', _env.error.format());
  process.exit(1);
}

export const env = _env.data;
