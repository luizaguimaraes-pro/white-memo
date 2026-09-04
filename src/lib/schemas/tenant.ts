import { z } from 'zod';

const HEX_COLOR_REGEX = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

/**
 * Validação de segurança para URLs externas:
 * Permite string vazia/opcional ou URL válida obrigatoriamente com protocolo HTTP ou HTTPS.
 * Bloqueia expressamente esquemas perigosos como javascript:, data:, vbscript: e caracteres de injeção.
 */
export const safeUrlSchema = z
  .string()
  .trim()
  .max(500, 'A URL não pode exceder 500 caracteres.')
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Informe uma URL válida com protocolo http:// ou https://' }
  )
  .optional()
  .or(z.literal(''));

export const hexColorSchema = z
  .string()
  .trim()
  .regex(HEX_COLOR_REGEX, 'Informe uma cor hexadecimal válida (ex.: #004E91 ou #FFF)');

export const optionalHexColorSchema = z
  .string()
  .trim()
  .refine((val) => !val || HEX_COLOR_REGEX.test(val), {
    message: 'Informe uma cor hexadecimal válida (ex.: #6366F1)',
  })
  .optional()
  .or(z.literal(''));

export const termSchema = z.object({
  one: z
    .string()
    .trim()
    .max(40, 'O termo no singular não pode ter mais de 40 caracteres.')
    .refine((val) => !/<[^>]*>/g.test(val), 'Tags HTML não são permitidas.')
    .optional()
    .or(z.literal('')),
  many: z
    .string()
    .trim()
    .max(40, 'O termo no plural não pode ter mais de 40 caracteres.')
    .refine((val) => !/<[^>]*>/g.test(val), 'Tags HTML não são permitidas.')
    .optional()
    .or(z.literal('')),
  gender: z.enum(['m', 'f'] as const, {
    message: 'Gênero inválido. Escolha masculino (m) ou feminino (f).',
  }).default('m'),
});

export const tenantFormSchema = z.object({
  institution: z.object({
    name: z
      .string({ message: 'O nome do centro de memória é obrigatório.' })
      .trim()
      .min(1, 'O nome do centro de memória é obrigatório.')
      .max(120, 'O nome não pode exceder 120 caracteres.')
      .refine((val) => !/<[^>]*>/g.test(val), 'Tags HTML não são permitidas.'),
    shortName: z
      .string()
      .trim()
      .max(60, 'O nome curto não pode exceder 60 caracteres.')
      .refine((val) => !/<[^>]*>/g.test(val), 'Tags HTML não são permitidas.')
      .optional()
      .or(z.literal('')),
    organization: z
      .string()
      .trim()
      .max(150, 'A organização mantenedora não pode exceder 150 caracteres.')
      .refine((val) => !/<[^>]*>/g.test(val), 'Tags HTML não são permitidas.')
      .optional()
      .or(z.literal('')),
    legalName: z
      .string()
      .trim()
      .max(150, 'A razão social não pode exceder 150 caracteres.')
      .refine((val) => !/<[^>]*>/g.test(val), 'Tags HTML não são permitidas.')
      .optional()
      .or(z.literal('')),
    tagline: z
      .string()
      .trim()
      .max(250, 'A assinatura/tagline não pode exceder 250 caracteres.')
      .refine((val) => !/<[^>]*>/g.test(val), 'Tags HTML não são permitidas.')
      .optional()
      .or(z.literal('')),
    description: z
      .string()
      .trim()
      .max(1500, 'A descrição não pode exceder 1500 caracteres.')
      .refine((val) => !/<[^>]*>/g.test(val), 'Tags HTML não são permitidas.')
      .optional()
      .or(z.literal('')),
    url: safeUrlSchema,
    locale: z.enum(['pt-BR', 'en-US', 'es-ES'] as const, {
      message: 'Selecione um idioma/região válido.',
    }).default('pt-BR'),
  }),

  brand: z.object({
    primary: hexColorSchema,
    secondary: optionalHexColorSchema,
    neutralTint: z.enum(['pure', 'warm', 'cool', 'brand'] as const, {
      message: 'Matiz dos neutros inválido.',
    }).default('cool'),
    headerStyle: z.enum(['band', 'clean'] as const, {
      message: 'Estilo do cabeçalho inválido.',
    }).default('band'),
  }),

  skin: z.enum(
    [
      'institucional-moderno',
      'arquivo-publico',
      'fundacao-memoria',
      'museu-contemporaneo',
      'acervo-academico',
      'memoria-empresarial',
    ] as const,
    {
      message: 'Selecione uma skin válida do catálogo.',
    }
  ),

  appearance: z.enum(['light', 'dark', 'system'] as const, {
    message: 'Selecione uma aparência válida (claro, escuro ou automático).',
  }).default('light'),

  form: z.object({
    radius: z.enum(['sharp', 'soft', 'round'] as const, {
      message: 'Raio dos cantos inválido.',
    }).default('soft'),
    elevation: z.enum(['flat', 'layered'] as const, {
      message: 'Elevação inválida.',
    }).default('layered'),
  }),

  motion: z.enum(['none', 'subtle', 'expressive'] as const, {
    message: 'Intensidade de animações inválida.',
  }).default('subtle'),

  typography: z.object({
    display: z.string().trim().max(80).optional(),
    displayKind: z.enum(['sans', 'serif'] as const).optional(),
    body: z.string().trim().max(80).optional(),
    bodyKind: z.enum(['sans', 'serif'] as const).optional(),
    scale: z.enum(['compact', 'default', 'editorial'] as const).optional(),
    baseSize: z.coerce
      .number()
      .int()
      .refine((v) => [15, 16, 17].includes(v), {
        message: 'O tamanho base deve ser 15, 16 ou 17px.',
      })
      .optional(),
    stylesheet: safeUrlSchema,
  }).optional(),

  vocabulary: z.object({
    group: termSchema.optional(),
    collection: termSchema.optional(),
    item: termSchema.optional(),
    person: termSchema.optional(),
    archive: termSchema.optional(),
  }).optional(),

  features: z.object({
    publicRegistration: z.boolean().default(false),
    downloads: z.boolean().default(false),
    semanticSearch: z.boolean().default(false),
    poweredBy: z.boolean().default(true),
  }),
});

export type TenantFormInput = z.input<typeof tenantFormSchema>;
export type TenantFormValues = z.output<typeof tenantFormSchema>;
