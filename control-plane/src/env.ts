import { z } from 'zod';
import { logger } from './lib/logger';

const envSchema = z.object({
  DATABASE_URL: z.string().default('postgresql://postgres:postgres@localhost:5432/memo_control_plane?schema=public'),
  CONTROL_PLANE_PRIVATE_KEY: z.string().optional(),
  CONTROL_PLANE_PUBLIC_KEY: z.string().optional(),
  ADMIN_API_KEY: z.string().min(16, 'ADMIN_API_KEY deve ter no mínimo 16 caracteres').default('memo_control_plane_dev_secret_key_2026'),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
});

const _env = envSchema.safeParse(process.env);

if (!_env.success) {
  logger.fatal({ errors: z.formatError(_env.error) }, '❌ [ControlPlane] Variáveis de ambiente inválidas');
  throw new Error('Configuração de ambiente inválida no Control Plane');
}

export const env = _env.data;
