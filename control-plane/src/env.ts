import { z } from 'zod';
import { logger } from './lib/logger';

const optionalEnv = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((val) => (typeof val === 'string' && val.trim() === '' ? undefined : val), schema.optional());

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().default(3005),
    LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']).default('info'),
    DATABASE_URL: z.string().min(1, 'DATABASE_URL é obrigatória').default('postgresql://postgres:postgres@localhost:5432/memo_control_plane?schema=public'),

    // Chaves Assimétricas Ed25519 do Control Plane
    CONTROL_PLANE_PRIVATE_KEY: optionalEnv(z.string().min(64, 'CONTROL_PLANE_PRIVATE_KEY deve ser uma chave PEM válida')),
    CONTROL_PLANE_PUBLIC_KEY: optionalEnv(z.string().min(64, 'CONTROL_PLANE_PUBLIC_KEY deve ser uma chave PEM válida')),

    // Chave Administrativa de Emissão (mínimo 32 caracteres / 256 bits)
    ADMIN_API_KEY: z.string().min(32, 'ADMIN_API_KEY deve possuir no mínimo 32 caracteres (256 bits de entropia)').default('memo_control_plane_dev_secret_key_2026_min_32_chars'),

    // Parâmetros Operacionais de Governança e Telemetria
    HEARTBEAT_WINDOW_MINUTES: z.coerce.number().int().positive().default(15),
    DEFAULT_LICENSE_VALIDITY_DAYS: z.coerce.number().int().positive().default(365),
    DEFAULT_GRACE_PERIOD_DAYS: z.coerce.number().int().min(0).max(90).default(15),
    CONTROL_PLANE_SERVICE_NAME: z.string().default('white-memo-control-plane'),
    CONTROL_PLANE_VERSION: z.string().default('1.5.0'),
    MAX_AUDIT_QUERY_LIMIT: z.coerce.number().int().positive().default(100),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === 'production') {
      const weakKeys = [
        'memo_control_plane_dev_secret_key_2026_min_32_chars',
        'memo_control_plane_dev_secret_key_2026',
        'change-me-change-me-change-me-change-me',
        '12345678901234567890123456789012',
      ];

      if (weakKeys.includes(data.ADMIN_API_KEY)) {
        ctx.addIssue({
          code: 'custom',
          path: ['ADMIN_API_KEY'],
          message: 'Em produção, ADMIN_API_KEY não pode utilizar segredos de exemplo.',
        });
      }

      if (!data.CONTROL_PLANE_PRIVATE_KEY || !data.CONTROL_PLANE_PUBLIC_KEY) {
        ctx.addIssue({
          code: 'custom',
          path: ['CONTROL_PLANE_PRIVATE_KEY'],
          message: 'Em produção, o par de chaves assimétricas Ed25519 (CONTROL_PLANE_PRIVATE_KEY e CONTROL_PLANE_PUBLIC_KEY) é obrigatório.',
        });
      }
    }
  });

const _env = envSchema.safeParse(process.env);

if (!_env.success) {
  logger.fatal({ errors: _env.error.format() }, '❌ [ControlPlane] Variáveis de ambiente inválidas');
  throw new Error('Configuração de ambiente inválida no Control Plane');
}

export const env = _env.data;
