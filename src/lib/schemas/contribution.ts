import { z } from 'zod';

/**
 * Regex para validação de e-mail corporativo/institucional e pessoal.
 */
const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

/**
 * Schema base para validação de contribuições do acervo público.
 */
export const baseContributionSchema = z.object({
  itemId: z.string().optional(),
  content: z
    .string({ message: 'Descreva os detalhes da sua contribuição.' })
    .trim()
    .min(5, 'A contribuição deve ter no mínimo 5 caracteres.')
    .max(600, 'A contribuição não pode exceder 600 caracteres.'),
  authorName: z
    .string()
    .trim()
    .max(120, 'O nome não pode exceder 120 caracteres.')
    .optional()
    .or(z.literal('')),
  authorEmail: z
    .string()
    .trim()
    .max(255, 'O e-mail não pode exceder 255 caracteres.')
    .optional()
    .or(z.literal('')),
});

/**
 * Constrói o schema com validação condicional para visitantes anônimos vs autenticados.
 *
 * Quando o usuário não está autenticado (anônimo), seu nome e e-mail tornam-se
 * estritamente obrigatórios para moderação e auditoria, com validação de formato.
 */
export function createContributionSchema(isAnonymous: boolean) {
  return baseContributionSchema.superRefine((data, ctx) => {
    if (isAnonymous) {
      if (!data.authorName || data.authorName.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Por favor, informe seu nome (mínimo de 2 caracteres).',
          path: ['authorName'],
        });
      }

      if (!data.authorEmail || !EMAIL_REGEX.test(data.authorEmail.trim())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Por favor, informe um endereço de e-mail válido.',
          path: ['authorEmail'],
        });
      }
    } else if (data.authorEmail && data.authorEmail.trim().length > 0) {
      if (!EMAIL_REGEX.test(data.authorEmail.trim())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Por favor, informe um endereço de e-mail válido.',
          path: ['authorEmail'],
        });
      }
    }
  });
}

export type ContributionFormValues = {
  itemId?: string;
  content: string;
  authorName?: string;
  authorEmail?: string;
};
