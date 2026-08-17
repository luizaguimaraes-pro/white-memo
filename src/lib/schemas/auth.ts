import { z } from 'zod';

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, 'Campo obrigatório.')
    .pipe(z.email('Informe um e-mail válido.')),
  senha: z.string().min(1, 'Campo obrigatório.'),
  proximo: z.string().optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    nome: z
      .string()
      .trim()
      .min(1, 'Campo obrigatório.')
      .min(2, 'O nome deve ter pelo menos 2 caracteres.'),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .min(1, 'Campo obrigatório.')
      .pipe(z.email('Informe um e-mail válido.')),
    senha: z
      .string()
      .min(1, 'Campo obrigatório.')
      .min(6, 'A senha deve ter pelo menos 6 caracteres.'),
    confirmar: z.string().min(1, 'Campo obrigatório.'),
  })
  .refine((data) => data.senha === data.confirmar, {
    message: 'As senhas não coincidem.',
    path: ['confirmar'],
  });

export type RegisterInput = z.infer<typeof registerSchema>;


