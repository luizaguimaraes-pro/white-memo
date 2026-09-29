import { z } from 'zod';
import { PublishStatus } from '@/generated/prisma';
import { isReservedSlug } from '@/lib/pages/reserved-slugs';

export const pageFormSchema = z.object({
  id: z.string().optional(),
  title: z
    .string()
    .trim()
    .min(1, 'O título é obrigatório.')
    .max(255, 'O título deve ter no máximo 255 caracteres.'),
  slug: z
    .string()
    .trim()
    .min(1, 'O endereço (slug) é obrigatório.')
    .max(255, 'O slug deve ter no máximo 255 caracteres.')
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      'Slug inválido. Use apenas letras minúsculas, números e hífens (ex: sobre-a-instituicao).'
    )
    .refine(
      (slug) => !isReservedSlug(slug),
      'Este endereço é reservado pelo sistema. Por favor, escolha outro slug.'
    ),
  description: z
    .string()
    .max(5000, 'A descrição deve ter no máximo 5.000 caracteres.')
    .optional()
    .nullable(),
  status: z.enum(PublishStatus, {
    message: 'Selecione a situação da página.',
  }).default(PublishStatus.RASCUNHO),
  coverUrl: z.string().optional().nullable(),
  showInNav: z.boolean().default(false),
  position: z.coerce.number().int().default(0),
  hideSiteChrome: z.boolean().default(false),
});

export type PageFormValues = z.infer<typeof pageFormSchema>;
export type PageFormInput = z.input<typeof pageFormSchema>;
