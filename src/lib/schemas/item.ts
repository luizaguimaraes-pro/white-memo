import { z } from 'zod';
import { toEmbedUrl } from '@/lib/acervo';
import { DatePrecision, MediaType, PublishStatus } from '@/generated/prisma';

export const itemFormSchema = z
  .object({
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
    description: z
      .string()
      .max(5000, 'A descrição deve ter no máximo 5.000 caracteres.')
      .optional()
      .nullable(),
    type: z.nativeEnum(MediaType, {
      message: 'Selecione o tipo de mídia.',
    }),
    status: z.nativeEnum(PublishStatus, {
      message: 'Selecione a situação do item.',
    }),
    embedUrl: z
      .string()
      .trim()
      .max(1000, 'A URL é muito longa.')
      .refine(
        (val) => !val || Boolean(toEmbedUrl(val)),
        { message: 'Link de vídeo inválido. Use um endereço do YouTube, Vimeo, IPTVMax ou link de incorporação válido.' }
      )
      .or(z.literal(''))
      .optional()
      .nullable(),
    locationState: z
      .string()
      .max(2, 'Sigla de estado inválida.')
      .optional()
      .nullable(),
    locationCity: z
      .string()
      .max(100, 'A cidade deve ter no máximo 100 caracteres.')
      .optional()
      .nullable(),
    people: z
      .string()
      .max(1000, 'O texto de pessoas relacionadas é muito longo.')
      .optional()
      .nullable(),
    event: z
      .string()
      .max(255, 'O nome do evento deve ter no máximo 255 caracteres.')
      .optional()
      .nullable(),
    rights: z
      .string()
      .max(1000, 'O texto de direitos autorais é muito longo.')
      .optional()
      .nullable(),
    collectionIds: z.array(z.string()).optional().default([]),
    datePrecision: z
      .nativeEnum(DatePrecision)
      .or(z.literal(''))
      .optional()
      .nullable(),
    datePeriodType: z
      .enum(['ANO', 'MES', 'DIA'])
      .or(z.literal(''))
      .optional()
      .nullable(),
    dateDay: z.string().optional().nullable(),
    dateMonth: z.string().optional().nullable(),
    dateYear: z.string().optional().nullable(),
    dateYearStart: z.string().optional().nullable(),
    dateYearEnd: z.string().optional().nullable(),
    dateMonthStart: z.string().optional().nullable(),
    dateMonthEnd: z.string().optional().nullable(),
    dateDayStart: z.string().optional().nullable(),
    dateDayEnd: z.string().optional().nullable(),
  })
  .superRefine((data, ctx) => {
    if (data.datePrecision === DatePrecision.PERIODO) {
      const periodType =
        data.datePeriodType ||
        (data.dateMonthStart || data.dateMonthEnd
          ? 'MES'
          : data.dateDayStart || data.dateDayEnd
            ? 'DIA'
            : 'ANO');

      if (periodType === 'ANO') {
        const start = data.dateYearStart ? parseInt(data.dateYearStart, 10) : null;
        const end = data.dateYearEnd ? parseInt(data.dateYearEnd, 10) : null;

        if (!start) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Informe o ano inicial do período.',
            path: ['dateYearStart'],
          });
        }

        if (start && end && end < start) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'O ano final não pode ser anterior ao ano inicial.',
            path: ['dateYearEnd'],
          });
        }
      } else if (periodType === 'MES') {
        const start = data.dateMonthStart?.trim();
        const end = data.dateMonthEnd?.trim();

        if (!start) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Informe o mês inicial do período.',
            path: ['dateMonthStart'],
          });
        }

        if (start && end && end < start) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'O mês final não pode ser anterior ao mês inicial.',
            path: ['dateMonthEnd'],
          });
        }
      } else if (periodType === 'DIA') {
        const start = data.dateDayStart?.trim();
        const end = data.dateDayEnd?.trim();

        if (!start) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Informe a data inicial do período.',
            path: ['dateDayStart'],
          });
        }

        if (start && end && end < start) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'A data final não pode ser anterior à data inicial.',
            path: ['dateDayEnd'],
          });
        }
      }
    }
  });

export type ItemFormValues = z.infer<typeof itemFormSchema>;
