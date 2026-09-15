import { LicensePlan } from '@/lib/schemas/license';

/**
 * Funcionalidades modulares habilitadas via licenciamento institucional.
 * Centralizado para permitir expansão sem refatoração de contratos.
 */
export const LICENSE_FEATURES = [
  'OCR_DEEP_SEARCH',
  'AUDIT_CHAIN',
  'CUSTOM_DOMAIN',
  'VOICE_READING',
  'API_ACCESS',
  'REALTIME_TELEMETRY',
  'ADVANCED_ANALYTICS',
  'GEOLOCATION_MAPS',
  'DUBLIN_CORE_SEO',
] as const;

export type LicenseFeature = (typeof LICENSE_FEATURES)[number];

export const LICENSE_FEATURE_LABELS = {
  OCR_DEEP_SEARCH: 'Busca Textual Profunda em Imagens (OCR)',
  AUDIT_CHAIN: 'Trilha de Auditoria e Integridade Imutável',
  CUSTOM_DOMAIN: 'Domínio Institucional Customizado (CNAME)',
  VOICE_READING: 'Leitura de Acervo por Síntese de Voz (TTS)',
  API_ACCESS: 'Acesso Programático via REST API v1',
  REALTIME_TELEMETRY: 'Transmissão Contínua de Telemetria e Saúde',
  ADVANCED_ANALYTICS: 'Relatórios Estatísticos de Acesso e Uso',
  GEOLOCATION_MAPS: 'Mapeamento Geográfico de Acervos e Eventos',
  DUBLIN_CORE_SEO: 'Metadados Estruturados Dublin Core & JSON-LD',
} as const satisfies Record<LicenseFeature, string>;

/**
 * Interface estrita de pré-definição de limites contratuais por plano.
 * NOTA DE ARQUITETURA (Self-Hosted):
 * - `defaultMaxStorageGb` refere-se ao volume contratual de armazenamento em disco/mídias do acervo.
 * - Recursos de hardware (memória RAM/CPU) são geridos de forma autônoma pelo ambiente auto-hospedado do cliente.
 */
export interface PlanPresetConfig {
  readonly plan: LicensePlan;
  readonly label: string;
  readonly defaultMaxItems: number;
  readonly defaultMaxStorageGb: number;
  readonly defaultMaxUsers: number;
  readonly defaultGracePeriodDays: number;
  readonly defaultFeatures: readonly LicenseFeature[];
}

/**
 * Tabela mestra de configurações contratuais pré-definidas para cada plano de licenciamento.
 */
export const PLAN_PRESETS = {
  [LicensePlan.STANDALONE]: {
    plan: LicensePlan.STANDALONE,
    label: 'Instalação Local (Standalone)',
    defaultMaxItems: 10000,
    defaultMaxStorageGb: 20,
    defaultMaxUsers: 5,
    defaultGracePeriodDays: 7,
    defaultFeatures: ['DUBLIN_CORE_SEO'],
  },
  [LicensePlan.PRO]: {
    plan: LicensePlan.PRO,
    label: 'Profissional B2G (Pro)',
    defaultMaxItems: 50000,
    defaultMaxStorageGb: 100,
    defaultMaxUsers: 20,
    defaultGracePeriodDays: 15,
    defaultFeatures: [
      'OCR_DEEP_SEARCH',
      'AUDIT_CHAIN',
      'CUSTOM_DOMAIN',
      'VOICE_READING',
      'API_ACCESS',
      'REALTIME_TELEMETRY',
      'DUBLIN_CORE_SEO',
    ],
  },
  [LicensePlan.ENTERPRISE]: {
    plan: LicensePlan.ENTERPRISE,
    label: 'Corporativo (Enterprise)',
    defaultMaxItems: 250000,
    defaultMaxStorageGb: 500,
    defaultMaxUsers: 100,
    defaultGracePeriodDays: 30,
    defaultFeatures: [
      'OCR_DEEP_SEARCH',
      'AUDIT_CHAIN',
      'CUSTOM_DOMAIN',
      'VOICE_READING',
      'API_ACCESS',
      'REALTIME_TELEMETRY',
      'ADVANCED_ANALYTICS',
      'GEOLOCATION_MAPS',
      'DUBLIN_CORE_SEO',
    ],
  },
  [LicensePlan.GOV]: {
    plan: LicensePlan.GOV,
    label: 'Governo & Alta Escala (Gov)',
    defaultMaxItems: 1000000,
    defaultMaxStorageGb: 2000,
    defaultMaxUsers: 500,
    defaultGracePeriodDays: 60,
    defaultFeatures: [
      'OCR_DEEP_SEARCH',
      'AUDIT_CHAIN',
      'CUSTOM_DOMAIN',
      'VOICE_READING',
      'API_ACCESS',
      'REALTIME_TELEMETRY',
      'ADVANCED_ANALYTICS',
      'GEOLOCATION_MAPS',
      'DUBLIN_CORE_SEO',
    ],
  },
} as const satisfies Record<LicensePlan, PlanPresetConfig>;

/**
 * Estados de saúde operacional de instâncias na rede.
 */
export const INSTANCE_HEALTH_STATES = [
  'HEALTHY',
  'DEGRADED',
  'OFFLINE',
  'SUSPENDED',
] as const;

export type InstanceHealthState = (typeof INSTANCE_HEALTH_STATES)[number];

export const INSTANCE_HEALTH_LABELS = {
  HEALTHY: 'Operação Nominal (Saudável)',
  DEGRADED: 'Operação Degradada',
  OFFLINE: 'Incomunicável (Offline)',
  SUSPENDED: 'Nó Suspenso por Violação',
} as const satisfies Record<InstanceHealthState, string>;

/**
 * Níveis de criticidade para auditoria forense.
 */
export const AUDIT_SEVERITY_LEVELS = [
  'INFO',
  'LOW',
  'MEDIUM',
  'HIGH',
  'CRITICAL',
] as const;

export type AuditSeverity = (typeof AUDIT_SEVERITY_LEVELS)[number];
