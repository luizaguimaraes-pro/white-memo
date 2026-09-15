import { z } from 'zod';
import {
  LicensePlan,
  LicenseStatus,
  ClientStatus,
  InstanceStatus,
  ReleaseChannel,
  ReleaseCriticality,
} from '../../generated/prisma';

export {
  LicensePlan,
  LicenseStatus,
  ClientStatus,
  InstanceStatus,
  ReleaseChannel,
  ReleaseCriticality,
  LicensePlan as LicenseTierEnum,
};

export const LICENSE_PLANS = [
  LicensePlan.STANDALONE,
  LicensePlan.PRO,
  LicensePlan.ENTERPRISE,
  LicensePlan.GOV,
] as const;

export const LICENSE_PLAN_LABELS = {
  [LicensePlan.STANDALONE]: 'Instalação Local (Standalone)',
  [LicensePlan.PRO]: 'Profissional B2G (Pro)',
  [LicensePlan.ENTERPRISE]: 'Corporativo (Enterprise)',
  [LicensePlan.GOV]: 'Governo & Alta Escala (Gov)',
} as const satisfies Record<LicensePlan, string>;

export const LicensePlanEnum = z.enum(LICENSE_PLANS);

export const LICENSE_STATUSES = [
  LicenseStatus.ACTIVE,
  LicenseStatus.EXPIRED,
  LicenseStatus.REVOKED,
  LicenseStatus.SUSPENDED,
] as const;

export const LICENSE_STATUS_LABELS = {
  [LicenseStatus.ACTIVE]: 'Ativa',
  [LicenseStatus.EXPIRED]: 'Expirada',
  [LicenseStatus.REVOKED]: 'Revogada',
  [LicenseStatus.SUSPENDED]: 'Suspensa',
} as const satisfies Record<LicenseStatus, string>;

export const LicenseStatusEnum = z.enum(LICENSE_STATUSES);

export const CLIENT_STATUSES = [
  ClientStatus.ACTIVE,
  ClientStatus.INACTIVE,
  ClientStatus.BLOCKED,
] as const;

export const CLIENT_STATUS_LABELS = {
  [ClientStatus.ACTIVE]: 'Ativo',
  [ClientStatus.INACTIVE]: 'Inativo',
  [ClientStatus.BLOCKED]: 'Bloqueado',
} as const satisfies Record<ClientStatus, string>;

export const ClientStatusEnum = z.enum(CLIENT_STATUSES);

export const RELEASE_CHANNELS = [
  ReleaseChannel.STABLE,
  ReleaseChannel.BETA,
  ReleaseChannel.LTS,
  ReleaseChannel.NIGHTLY,
] as const;

export const RELEASE_CHANNEL_LABELS = {
  [ReleaseChannel.STABLE]: 'Estável (Produção)',
  [ReleaseChannel.BETA]: 'Beta (Homologação)',
  [ReleaseChannel.LTS]: 'Suporte de Longo Prazo (LTS)',
  [ReleaseChannel.NIGHTLY]: 'Desenvolvimento Noturno (Nightly)',
} as const satisfies Record<ReleaseChannel, string>;

export const ReleaseChannelEnum = z.enum(RELEASE_CHANNELS);

export const RELEASE_CRITICALITIES = [
  ReleaseCriticality.LOW,
  ReleaseCriticality.RECOMMENDED,
  ReleaseCriticality.CRITICAL_SECURITY,
] as const;

export const RELEASE_CRITICALITY_LABELS = {
  [ReleaseCriticality.LOW]: 'Baixa',
  [ReleaseCriticality.RECOMMENDED]: 'Recomendada',
  [ReleaseCriticality.CRITICAL_SECURITY]: 'Correção Crítica de Segurança',
} as const satisfies Record<ReleaseCriticality, string>;

export const ReleaseCriticalityEnum = z.enum(RELEASE_CRITICALITIES);

export const ControlAuditAction = {
  LICENSE_ISSUED: 'LICENSE_ISSUED',
  LICENSE_REVOKED: 'LICENSE_REVOKED',
  RELEASE_PUBLISHED: 'RELEASE_PUBLISHED',
  CLIENT_CREATED: 'CLIENT_CREATED',
  CLIENT_BLOCKED: 'CLIENT_BLOCKED',
  INSTANCE_REGISTERED: 'INSTANCE_REGISTERED',
  DIRECTIVE_UPDATED: 'DIRECTIVE_UPDATED',
} as const;

export type ControlAuditAction = (typeof ControlAuditAction)[keyof typeof ControlAuditAction];

export const licenseFormSchema = z.object({
  clientId: z.string().min(1, 'ID do cliente é obrigatório'),
  plan: LicensePlanEnum,
  validUntil: z.string().min(1, 'Data de validade é obrigatória'),
  gracePeriodDays: z.coerce.number().int().min(0, 'Carência não pode ser negativa').max(90, 'Carência máxima de 90 dias'),
  maxItems: z.coerce.number().int().positive('Cota de itens deve ser positiva'),
  maxStorageGb: z.coerce.number().int().positive('Armazenamento em disco deve ser positivo'),
  maxUsers: z.coerce.number().int().positive('Número de usuários deve ser positivo'),
  features: z.object({
    ocrDeepSearch: z.boolean(),
    auditChain: z.boolean(),
    customDomain: z.boolean(),
    voiceReading: z.boolean(),
    apiAccess: z.boolean(),
  }),
});
export type LicenseFormValues = z.infer<typeof licenseFormSchema>;

export const issueLicenseSchema = z.object({
  clientId: z.string().min(1, 'ID do cliente é obrigatório'),
  plan: LicensePlanEnum,
  validFrom: z.string().optional(),
  validUntil: z.string().min(1, 'Data de validade é obrigatória'),
  gracePeriodDays: z.number().int().min(0).max(90).default(15),
  maxItems: z.number().int().positive().default(50000),
  maxStorageGb: z.number().int().positive().default(100),
  maxUsers: z.number().int().positive().default(20),
  allowedDomains: z.array(z.string()).default(['*']),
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
});
export type IssueLicenseInput = z.infer<typeof issueLicenseSchema>;

export const clientFormSchema = z.object({
  name: z.string().min(2, 'Nome da instituição deve ter no mínimo 2 caracteres'),
  slug: z
    .string()
    .min(2, 'Slug deve ter no mínimo 2 caracteres')
    .regex(/^[a-z0-9-]+$/, 'Slug deve conter apenas letras minúsculas, números e hífens'),
  document: z.string().optional(),
  contactName: z.string().optional(),
  contactEmail: z.string().trim().email('E-mail de contato inválido').optional().or(z.literal('')),
  contactPhone: z.string().optional(),
  plan: LicensePlanEnum,
  notes: z.string().optional(),
});
export type ClientFormValues = z.infer<typeof clientFormSchema>;
export const createClientSchema = clientFormSchema;
export type CreateClientInput = ClientFormValues;

export const releaseFormSchema = z.object({
  version: z
    .string()
    .min(1, 'Versão é obrigatória')
    .regex(/^v?\d+\.\d+\.\d+(-[a-z0-9.]+)?$/, 'Formato de versão semver inválido (ex: 1.5.0)'),
  channel: ReleaseChannelEnum,
  criticality: ReleaseCriticalityEnum,
  releaseNotes: z.string().min(5, 'Notas de versão devem ter no mínimo 5 caracteres'),
  minDbVersion: z.string().optional(),
  downloadUrl: z.string().url('URL de download inválida').optional().or(z.literal('')),
  checksumSha256: z.string().length(64, 'Checksum SHA-256 deve ter 64 caracteres hexadecimais').optional().or(z.literal('')),
});
export type ReleaseFormValues = z.infer<typeof releaseFormSchema>;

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
export const publishReleaseSchema = releaseFormSchema;
export type PublishReleaseInput = z.infer<typeof publishReleaseSchema>;
