import { z } from 'zod';
import { CollectionKind, PublishStatus } from '@/generated/prisma';

export const collectionFormSchema = z.object({
  id: z.string().optional(),
  title: z
    .string()
    .trim()
    .min(1, 'O título é obrigatório.')
    .max(255, 'O título deve ter no máximo 255 caracteres.'),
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
  kind: z.nativeEnum(CollectionKind).default(CollectionKind.PADRAO),
  status: z.nativeEnum(PublishStatus, {
    message: 'Selecione a situação da coleção.',
  }).default(PublishStatus.RASCUNHO),
  groupId: z.string().optional().nullable(),
  referenceDate: z.string().optional().nullable(),
  position: z.coerce.number().int().default(0),
  featured: z.boolean().optional().default(false),
  personIds: z.array(z.string()).optional().default([]),
});

export type CollectionFormValues = z.infer<typeof collectionFormSchema>;
export type CollectionFormInput = z.input<typeof collectionFormSchema>;
