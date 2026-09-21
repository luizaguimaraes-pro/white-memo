import { z } from 'zod';
import { PublishStatus } from '@/generated/prisma';

export const personFormSchema = z.object({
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
  role: z
    .string()
    .max(255, 'O cargo deve ter no máximo 255 caracteres.')
    .optional()
    .nullable(),
  roles: z
    .array(
      z.object({
        id: z.string().optional(),
        title: z.string().trim().min(1, 'Informe o nome do cargo.'),
        period: z.string().trim().optional().nullable(),
        color: z
          .string()
          .trim()
          .regex(/^#(?:[0-9a-fA-F]{3}){1,2}$/, 'Cor inválida. Use formato hexadecimal (ex: #E11D48).')
          .or(z.literal(''))
          .optional()
          .nullable(),
      })
    )
    .optional(),
  biography: z
    .string()
    .max(10000, 'A biografia deve ter no máximo 10.000 caracteres.')
    .optional()
    .nullable(),
  status: z.enum(PublishStatus, {
    message: 'Selecione a situação da personalidade.',
  }).default(PublishStatus.RASCUNHO),
  birthDate: z.string().optional().nullable(),
  deathDate: z.string().optional().nullable(),
  featured: z.boolean().optional().default(false),
  showCollections: z.boolean().optional().default(true),
  showItems: z.boolean().optional().default(true),
});

export type PersonFormValues = z.infer<typeof personFormSchema>;
export type PersonFormInput = z.input<typeof personFormSchema>;
