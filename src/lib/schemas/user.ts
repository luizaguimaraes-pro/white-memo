import { z } from 'zod';
import { Role } from '@/generated/prisma';

export const userFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Nome é obrigatório.')
    .max(255, 'Nome muito longo.'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, 'E-mail é obrigatório.')
    .pipe(z.email('Informe um e-mail válido.')),
  role: z.nativeEnum(Role, {
    message: 'Selecione uma função válida.',
  }),
});

export type UserFormValues = z.infer<typeof userFormSchema>;
