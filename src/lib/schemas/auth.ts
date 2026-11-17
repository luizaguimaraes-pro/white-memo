import { z } from 'zod';
import { strongPasswordSchema } from './user';
import { sanitizeRedirectUrl } from '@/lib/utils/navigation';

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, 'Campo obrigatório.')
    .pipe(z.email('Informe um e-mail válido.')),
  senha: z.string().min(1, 'Campo obrigatório.'),
  proximo: z
    .string()
    .transform((val) => sanitizeRedirectUrl(val, '/admin'))
    .optional(),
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

/**
 * Solicitação de recuperação de senha (Forgot Password)
 */
export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, 'Informe seu e-mail.')
    .pipe(z.email('Informe um e-mail válido.')),
});

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

/**
 * Conclusão de redefinição de senha com token seguro
 */
export const resetPasswordSchema = z
  .object({
    token: z.string().min(32, 'Token de recuperação inválido ou ausente.'),
    senha: strongPasswordSchema,
    confirmar: z.string().min(1, 'Confirmação de senha obrigatória.'),
  })
  .refine((data) => data.senha === data.confirmar, {
    message: 'As senhas não coincidem.',
    path: ['confirmar'],
  });

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

/**
 * Confirmação de conta com token
 */
export const confirmAccountSchema = z.object({
  token: z.string().min(32, 'Token de confirmação inválido ou ausente.'),
});

export type ConfirmAccountInput = z.infer<typeof confirmAccountSchema>;
