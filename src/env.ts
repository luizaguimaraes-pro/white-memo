import { z } from 'zod';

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

  // Storage (S3 / MinIO - Opcional, com fallback para armazenamento local no disco)
  S3_ENDPOINT: z.string().url().default('http://localhost:9000'),
  S3_REGION: z.string().default('us-east-1'),
  S3_ACCESS_KEY: z.string().default('admin'),
  S3_SECRET_KEY: z.string().default('admin123'),
  S3_BUCKET_NAME: z.string().default('whitememo-local'),
});

// A validação ocorre em Runtime (Boot).
// Ao chamar envSchema.safeParse, não quebramos de imediato permitindo tratar o erro.
const isServer = typeof window === 'undefined';
const _env = isServer ? envSchema.safeParse(process.env) : { success: true as const, data: process.env as unknown as z.infer<typeof envSchema> };

if (!_env.success) {
  // Fail-Fast: O processo node aborta o startup se o ambiente for hostil/inválido
  console.error('❌ [Config] Variáveis de ambiente inválidas ou ausentes:', _env.error.format());
  
  // Apenas rodar exit se não estiver no meio do build script para evitar quebra silenciosa
  // ou apenas forçar o aborto no boot do container.
  process.exit(1);
}

export const env = _env.data;
