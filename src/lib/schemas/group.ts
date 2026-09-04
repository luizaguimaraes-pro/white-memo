import { z } from 'zod';

export const groupFormSchema = z.object({
  id: z.string().optional(),
  name: z
    .string()
    .trim()
    .min(1, 'O nome é obrigatório.')
    .min(2, 'O nome precisa de pelo menos 2 caracteres.')
    .max(255, 'O nome deve ter no máximo 255 caracteres.'),
  slug: z
    .string()
    .trim()
    .max(255, 'O slug deve ter no máximo 255 caracteres.')
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      'Slug inválido. Use apenas letras minúsculas, números e hífens.'
    )
    .or(z.literal(''))
    .optional()
    .nullable(),
  eyebrow: z
    .string()
    .max(100, 'O rótulo curto deve ter no máximo 100 caracteres.')
    .optional()
    .nullable(),
  description: z
    .string()
    .max(5000, 'A descrição deve ter no máximo 5.000 caracteres.')
    .optional()
    .nullable(),
  position: z.coerce.number().int().default(0),
  featured: z.boolean().optional().default(false),
});

export type GroupFormValues = z.infer<typeof groupFormSchema>;
export type GroupFormInput = z.input<typeof groupFormSchema>;
