import { z } from 'zod';

export const EMAIL_SECURITY_MODE = {
  TLS: 'TLS',
  SSL: 'SSL',
  NONE: 'NONE',
} as const;

export const EMAIL_SECURITY_MODES = [
  EMAIL_SECURITY_MODE.TLS,
  EMAIL_SECURITY_MODE.SSL,
  EMAIL_SECURITY_MODE.NONE,
] as const;

export type EmailSecurityMode = (typeof EMAIL_SECURITY_MODES)[number];

export const EMAIL_SECURITY_LABELS = {
  [EMAIL_SECURITY_MODE.TLS]: 'STARTTLS (Recomendado — Porta 587)',
  [EMAIL_SECURITY_MODE.SSL]: 'SSL Direto (Porta 465)',
  [EMAIL_SECURITY_MODE.NONE]: 'Sem Criptografia (Porta 25 — Rede Interna)',
} as const satisfies Record<EmailSecurityMode, string>;

const NO_CRLF_REGEX = /^[^\r\n]+$/;

/**
 * Schema de validação Zod para configuração de servidor de e-mail (SMTP)
 * com defesas rigorosas de segurança (Nível NSA / OWASP: Anti-CRLF e Anti-SSRF).
 */
export const emailConfigSchema = z
  .object({
    enabled: z.boolean().default(false),
    host: z
      .string()
      .trim()
      .min(1, 'O endereço do servidor de e-mail é obrigatório.')
      .regex(NO_CRLF_REGEX, 'O endereço do servidor não pode conter quebras de linha.')
      .refine(
        (val) => !val.includes('169.254.') && !val.toLowerCase().includes('metadata.google'),
        'Endereço restrito por políticas de segurança.'
      ),
    port: z.coerce
      .number({ message: 'Informe uma porta numérica válida.' })
      .int('A porta deve ser um número inteiro.')
      .min(1, 'A porta mínima é 1.')
      .max(65535, 'A porta máxima é 65535.')
      .default(587),
    security: z.enum(EMAIL_SECURITY_MODES).default(EMAIL_SECURITY_MODE.TLS),
    authRequired: z.boolean().default(true),
    user: z
      .string()
      .trim()
      .regex(NO_CRLF_REGEX, 'O usuário não pode conter quebras de linha.')
      .optional()
      .or(z.literal('')),
    pass: z.string().optional(),
    ignoreTlsErrors: z.boolean().default(false),
    fromName: z
      .string()
      .trim()
      .min(1, 'O nome de exibição do remetente é obrigatório.')
      .max(120, 'O nome do remetente deve ter no máximo 120 caracteres.')
      .regex(NO_CRLF_REGEX, 'O nome do remetente não pode conter quebras de linha.'),
    fromEmail: z
      .string()
      .trim()
      .min(1, 'O e-mail do remetente é obrigatório.')
      .pipe(
        z
          .email('Informe um endereço de e-mail de remetente válido.')
          .regex(NO_CRLF_REGEX, 'O e-mail não pode conter quebras de linha.')
      ),
    replyTo: z
      .string()
      .trim()
      .pipe(
        z
          .email('O e-mail para respostas informado é inválido.')
          .regex(NO_CRLF_REGEX, 'O e-mail não pode conter quebras de linha.')
      )
      .or(z.literal(''))
      .optional(),
    customAppUrl: z
      .string()
      .trim()
      .pipe(z.url('O endereço do sistema deve ser uma URL válida (ex: https://memoria.instituicao.gov.br).'))
      .or(z.literal(''))
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.enabled && data.authRequired) {
      if (!data.user || data.user.trim().length === 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['user'],
          message: 'O usuário de autenticação é obrigatório quando a autenticação está ativa.',
        });
      }
    }
  });

export type EmailConfigInput = z.input<typeof emailConfigSchema>;
export type EmailConfigValues = z.infer<typeof emailConfigSchema>;

/**
 * Representação persistida no SystemSetting (com senha cifrada em repouso)
 */
export interface StoredEmailConfig {
  enabled: boolean;
  host: string;
  port: number;
  security: EmailSecurityMode;
  authRequired: boolean;
  user?: string;
  encryptedPass?: string;
  ignoreTlsErrors?: boolean;
  fromName: string;
  fromEmail: string;
  replyTo?: string;
  customAppUrl?: string;
  updatedAt?: string;
}

/**
 * Representação segura enviada para a interface administrativa (sem segredos expostos)
 */
export interface SafeEmailConfig {
  enabled: boolean;
  host: string;
  port: number;
  security: EmailSecurityMode;
  authRequired: boolean;
  user: string;
  hasPassword: boolean;
  ignoreTlsErrors: boolean;
  fromName: string;
  fromEmail: string;
  replyTo: string;
  customAppUrl: string;
  updatedAt?: string;
  configSource?: 'database' | 'env' | 'default';
}

/**
 * Schema de validação para disparo de e-mail de teste
 */
export const testEmailSchema = z.object({
  recipientEmail: z
    .string()
    .trim()
    .min(1, 'Informe o e-mail de destino para o teste.')
    .pipe(
      z
        .email('O e-mail de destino deve ser um endereço válido.')
        .regex(NO_CRLF_REGEX, 'O e-mail de destino não pode conter quebras de linha.')
    ),
});

export type TestEmailInput = z.input<typeof testEmailSchema>;
export type TestEmailValues = z.infer<typeof testEmailSchema>;

/**
 * Schema de validação para checagem de apontamentos de domínio (DNS)
 */
export const verifyDomainSchema = z.object({
  domainOrEmail: z
    .string()
    .trim()
    .min(1, 'Informe o domínio ou e-mail a ser verificado.')
    .max(253, 'O domínio excede o tamanho máximo permitido.')
    .regex(NO_CRLF_REGEX, 'O domínio não pode conter quebras de linha.'),
});

export type VerifyDomainInput = z.input<typeof verifyDomainSchema>;
export type VerifyDomainValues = z.infer<typeof verifyDomainSchema>;
