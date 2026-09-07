import { z } from 'zod';

const NO_CRLF_REGEX = /^[^\r\n]+$/;

export const LOG_LEVELS = ['trace', 'debug', 'info', 'warn', 'error', 'fatal'] as const;
export type LogLevel = (typeof LOG_LEVELS)[number];

export const LOG_LEVEL_LABELS: Record<LogLevel, string> = {
  trace: 'Rastreamento Exaustivo (Trace)',
  debug: 'Diagnóstico e Depuração (Debug)',
  info: 'Informativo — Padrão Recomendado para Produção (Info)',
  warn: 'Alertas e Advertências (Warn)',
  error: 'Erros e Falhas Críticas (Error)',
  fatal: 'Incidentes de Parada do Sistema (Fatal)',
};

/**
 * Schema de validação Zod para alteração segura de variáveis de ambiente.
 * Impede injeções CRLF, restringe portas numéricas e valida URLs.
 */
export const environmentSettingsSchema = z.object({
  siteUrl: z
    .string()
    .trim()
    .url('O endereço canônico da aplicação deve ser uma URL válida (ex: https://memoria.instituicao.gov.br).')
    .regex(NO_CRLF_REGEX, 'A URL não pode conter quebras de linha.'),
  port: z.coerce
    .number({ message: 'A porta de serviço deve ser um número inteiro válido.' })
    .int('A porta de serviço deve ser um número inteiro.')
    .min(80, 'A porta mínima permitida é 80.')
    .max(65535, 'A porta máxima permitida é 65535.')
    .default(3000),
  logLevel: z.enum(LOG_LEVELS).default('info'),
  s3Endpoint: z
    .string()
    .trim()
    .url('O ponto de conexão do armazenamento deve ser uma URL válida (ex: http://localhost:9000 ou https://s3.us-east-1.amazonaws.com).')
    .regex(NO_CRLF_REGEX, 'O endpoint não pode conter quebras de linha.'),
  s3Region: z
    .string()
    .trim()
    .min(1, 'A região de hospedagem é obrigatória.')
    .regex(NO_CRLF_REGEX, 'A região não pode conter quebras de linha.')
    .default('us-east-1'),
  s3BucketName: z
    .string()
    .trim()
    .min(3, 'O nome do compartimento deve ter pelo menos 3 caracteres.')
    .max(63, 'O nome do compartimento deve ter no máximo 63 caracteres.')
    .regex(/^[a-z0-9.-]+$/, 'O nome do compartimento deve conter apenas letras minúsculas, números, pontos e hifens.')
    .regex(NO_CRLF_REGEX, 'O nome do compartimento não pode conter quebras de linha.'),
  s3AccessKey: z
    .string()
    .trim()
    .min(1, 'A chave de identificação de acesso é obrigatória.')
    .regex(NO_CRLF_REGEX, 'A chave de acesso não pode conter quebras de linha.'),
  s3SecretKey: z
    .string()
    .regex(NO_CRLF_REGEX, 'A chave secreta não pode conter quebras de linha.')
    .optional()
    .or(z.literal('')),
});

export type EnvironmentSettingsInput = z.input<typeof environmentSettingsSchema>;
export type EnvironmentSettingsValues = z.infer<typeof environmentSettingsSchema>;

/**
 * Representação segura enviada para a interface administrativa (sem senhas ou segredos expostos)
 */
export interface SafeEnvironmentConfig {
  readonly siteUrl: string;
  readonly port: number;
  readonly logLevel: LogLevel;
  readonly s3Endpoint: string;
  readonly s3Region: string;
  readonly s3BucketName: string;
  readonly s3AccessKey: string;
  readonly hasS3SecretKey: boolean;
  readonly clientId: string;
  readonly activeClient: string;
  readonly hasEncryptionKey: boolean;
  readonly isDiskWritable: boolean;
  readonly envFilePath: string;
  readonly updatedAt?: string;
}
