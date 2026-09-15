import { z } from 'zod';

export const LicensePlanEnum = z.enum(['STANDALONE', 'PRO', 'ENTERPRISE', 'GOV']);
export type LicensePlan = z.infer<typeof LicensePlanEnum>;

export const LicenseStatusEnum = z.enum(['ACTIVE', 'EXPIRED', 'REVOKED', 'SUSPENDED']);
export type LicenseStatus = z.infer<typeof LicenseStatusEnum>;

export const ClientStatusEnum = z.enum(['ACTIVE', 'INACTIVE', 'BLOCKED']);
export type ClientStatus = z.infer<typeof ClientStatusEnum>;

export const ReleaseChannelEnum = z.enum(['STABLE', 'BETA', 'LTS', 'NIGHTLY']);
export type ReleaseChannel = z.infer<typeof ReleaseChannelEnum>;

export const ReleaseCriticalityEnum = z.enum(['LOW', 'RECOMMENDED', 'CRITICAL_SECURITY']);
export type ReleaseCriticality = z.infer<typeof ReleaseCriticalityEnum>;

/** Schema de emissão de licença */
export const issueLicenseSchema = z.object({
  clientId: z.string().min(1, 'ID do cliente é obrigatório'),
  plan: LicensePlanEnum.default('PRO'),
  validFrom: z.string().datetime().optional(),
  validUntil: z.string().datetime({ message: 'Data de validade deve ser uma data ISO válida' }),
  gracePeriodDays: z.number().int().min(0).max(90).default(15),
  maxItems: z.number().int().positive().default(50000),
  maxStorageGb: z.number().int().positive().default(100),
  maxUsers: z.number().int().positive().default(20),
  features: z
    .object({
      ocrDeepSearch: z.boolean().default(true),
      auditChain: z.boolean().default(true),
      customDomain: z.boolean().default(true),
      voiceReading: z.boolean().default(true),
      apiAccess: z.boolean().default(true),
    })
    .catchall(z.boolean())
    .default({
      ocrDeepSearch: true,
      auditChain: true,
      customDomain: true,
      voiceReading: true,
      apiAccess: true,
    }),
  allowedDomains: z.array(z.string().min(1)).default(['*']),
});
export type IssueLicenseInput = z.infer<typeof issueLicenseSchema>;

/** Schema de criação de cliente */
export const createClientSchema = z.object({
  name: z.string().min(2, 'Nome da instituição deve ter no mínimo 2 caracteres'),
  slug: z
    .string()
    .min(2, 'Slug deve ter no mínimo 2 caracteres')
    .regex(/^[a-z0-9-]+$/, 'Slug deve conter apenas letras minúsculas, números e hífens'),
  document: z.string().optional(),
  contactName: z.string().optional(),
  contactEmail: z.string().trim().pipe(z.email('E-mail de contato inválido')).optional().or(z.literal('')),
  contactPhone: z.string().optional(),
  plan: LicensePlanEnum.default('PRO'),
  notes: z.string().optional(),
});
export type CreateClientInput = z.infer<typeof createClientSchema>;

/** Schema de payload de telemetria e heartbeat */
export const heartbeatPayloadSchema = z.object({
  licenseKey: z.string().min(1, 'Chave de licença obrigatória'),
  instanceFingerprint: z.string().optional(),
  hostname: z.string().optional(),
  ipAddress: z.string().optional(),
  appVersion: z.string().min(1, 'Versão da aplicação obrigatória'),
  metrics: z.object({
    itemCount: z.number().int().min(0).default(0),
    groupCount: z.number().int().min(0).default(0),
    collectionCount: z.number().int().min(0).default(0),
    storageBytes: z.coerce.number().min(0).default(0),
    userCount: z.number().int().min(0).default(0),
    dbHealthy: z.boolean().default(true),
    storageHealthy: z.boolean().default(true),
    ocrJobsPending: z.number().int().min(0).default(0),
    systemUptimeSeconds: z.number().int().min(0).default(0),
  }),
});
export type HeartbeatPayload = z.infer<typeof heartbeatPayloadSchema>;

/** Schema de publicação de release de software */
export const publishReleaseSchema = z.object({
  version: z
    .string()
    .min(1, 'Versão é obrigatória')
    .regex(/^v?\d+\.\d+\.\d+(-[a-z0-9.]+)?$/, 'Formato de versão semver inválido (ex: 1.5.0)'),
  channel: ReleaseChannelEnum.default('STABLE'),
  criticality: ReleaseCriticalityEnum.default('RECOMMENDED'),
  releaseNotes: z.string().min(5, 'Notas de versão devem ter no mínimo 5 caracteres'),
  minDbVersion: z.string().optional(),
  downloadUrl: z.url('URL de download inválida').optional().or(z.literal('')),
  checksumSha256: z.string().length(64, 'Checksum SHA-256 deve ter 64 caracteres hexadecimais').optional().or(z.literal('')),
});
export type PublishReleaseInput = z.infer<typeof publishReleaseSchema>;
