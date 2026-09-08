import { z } from 'zod';
import { Role } from '@/generated/prisma';

/**
 * Validação de senha forte de Nível NSA / OWASP / NIST SP 800-63B:
 * - Mínimo de 8 caracteres
 * - Pelo menos uma letra maiúscula
 * - Pelo menos uma letra minúscula
 * - Pelo menos um dígito numérico
 * - Pelo menos um caractere especial/símbolo
 */
export const strongPasswordSchema = z
  .string()
  .min(8, 'A senha deve conter no mínimo 8 caracteres.')
  .max(128, 'A senha não pode exceder 128 caracteres.')
  .regex(/[A-Z]/, 'A senha deve conter pelo menos uma letra maiúscula (A-Z).')
  .regex(/[a-z]/, 'A senha deve conter pelo menos uma letra minúscula (a-z).')
  .regex(/[0-9]/, 'A senha deve conter pelo menos um dígito numérico (0-9).')
  .regex(/[^A-Za-z0-9]/, 'A senha deve conter pelo menos um caractere especial (!@#$%^&* etc).');

export interface PasswordStrengthResult {
  readonly score: number; // 0 to 100
  readonly hasMinLength: boolean;
  readonly hasUpper: boolean;
  readonly hasLower: boolean;
  readonly hasNumber: boolean;
  readonly hasSpecial: boolean;
  readonly isStrong: boolean;
  readonly feedback: string;
}

export function checkPasswordStrength(password: string): PasswordStrengthResult {
  const hasMinLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);

  const checks = [hasMinLength, hasUpper, hasLower, hasNumber, hasSpecial];
  const passedCount = checks.filter(Boolean).length;
  const score = Math.round((passedCount / 5) * 100);
  const isStrong = passedCount === 5;

  let feedback = 'Muito fraca';
  if (passedCount >= 5) feedback = 'Excelente (Nível NSA / NIST)';
  else if (passedCount >= 4) feedback = 'Boa (Quase pronta)';
  else if (passedCount >= 3) feedback = 'Razoável';
  else if (passedCount >= 2) feedback = 'Fraca';

  return {
    score,
    hasMinLength,
    hasUpper,
    hasLower,
    hasNumber,
    hasSpecial,
    isStrong,
    feedback,
  };
}

/**
 * Gera senha criptograficamente segura de 16 caracteres compatível com NIST SP 800-63B
 */
export function generateSecureRandomPassword(): string {
  const uppers = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lowers = 'abcdefghijkmnpqrstuvwxyz';
  const numbers = '23456789';
  const specials = '!@#$%^&*()_+-=';
  const all = uppers + lowers + numbers + specials;

  const getRandomChar = (charset: string): string => {
    const array = new Uint32Array(1);
    crypto.getRandomValues(array);
    return charset[array[0] % charset.length];
  };

  // Garante pelo menos um de cada grupo obrigatório
  const guaranteed = [
    getRandomChar(uppers),
    getRandomChar(lowers),
    getRandomChar(numbers),
    getRandomChar(specials),
  ];

  // Completa até 16 caracteres com o conjunto total
  for (let i = guaranteed.length; i < 16; i++) {
    guaranteed.push(getRandomChar(all));
  }

  // Embaralha com Fisher-Yates seguro
  for (let i = guaranteed.length - 1; i > 0; i--) {
    const array = new Uint32Array(1);
    crypto.getRandomValues(array);
    const j = array[0] % (i + 1);
    const temp = guaranteed[i];
    guaranteed[i] = guaranteed[j];
    guaranteed[j] = temp;
  }

  return guaranteed.join('');
}

/**
 * Formata telefone/ramal institucional em tempo real
 */
export function formatPhoneNumber(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (!digits) return '';

  // Se tiver ramal (mais de 11 dígitos)
  if (digits.length > 11) {
    const ddd = digits.slice(0, 2);
    const main = digits.slice(2, 10);
    const ramal = digits.slice(10, 15);
    return `(${ddd}) ${main.slice(0, 4)}-${main.slice(4)} r. ${ramal}`;
  }

  // Celular (11 dígitos): (XX) XXXXX-XXXX
  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }

  // Fixo (10 dígitos): (XX) XXXX-XXXX
  if (digits.length === 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }

  // Formatação parcial enquanto digita
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
}


/**
 * Schema para criação avançada de usuário pelo painel administrativo
 */
export const INITIAL_PASSWORD_MODE = {
  INVITE: 'INVITE',
  PASSWORD: 'PASSWORD',
} as const;

export const INITIAL_PASSWORD_MODES = [
  INITIAL_PASSWORD_MODE.INVITE,
  INITIAL_PASSWORD_MODE.PASSWORD,
] as const;

export type InitialPasswordMode = (typeof INITIAL_PASSWORD_MODES)[number];

export const createUserSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'O nome deve ter pelo menos 2 caracteres.')
      .max(255, 'Nome muito longo.'),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .min(1, 'E-mail é obrigatório.')
      .pipe(z.email('Informe um endereço de e-mail institucional válido.')),
    role: z.nativeEnum(Role, {
      message: 'Selecione uma função de governança válida.',
    }),
    title: z.string().trim().max(100, 'Cargo muito longo.').optional().nullable(),
    department: z.string().trim().max(100, 'Departamento muito longo.').optional().nullable(),
    phone: z.string().trim().max(30, 'Telefone muito longo.').optional().nullable(),
    initialPasswordMode: z.enum(INITIAL_PASSWORD_MODES),
    password: z.string().optional(),
    forcePasswordChange: z.boolean(),
    emailVerified: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if (data.initialPasswordMode === INITIAL_PASSWORD_MODE.PASSWORD) {
      if (!data.password) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Informe a senha inicial ao escolher definição manual.',
          path: ['password'],
        });
      } else {
        const result = strongPasswordSchema.safeParse(data.password);
        if (!result.success) {
          for (const issue of result.error.issues) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: issue.message,
              path: ['password'],
            });
          }
        }
      }
    }
  });

export type CreateUserInput = z.infer<typeof createUserSchema>;

/**
 * Schema para atualização de perfil e governança de usuário pelo administrador
 */
export const updateUserSchema = z.object({
  id: z.string().min(1, 'Identificador de usuário obrigatório.'),
  name: z
    .string()
    .trim()
    .min(2, 'O nome deve ter pelo menos 2 caracteres.')
    .max(255, 'Nome muito longo.'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, 'E-mail é obrigatório.')
    .pipe(z.email('Informe um endereço de e-mail válido.')),
  role: z.nativeEnum(Role, {
    message: 'Selecione uma função válida.',
  }),
  title: z.string().trim().max(100, 'Cargo muito longo.').optional().nullable(),
  department: z.string().trim().max(100, 'Departamento muito longo.').optional().nullable(),
  phone: z.string().trim().max(30, 'Telefone muito longo.').optional().nullable(),
  active: z.boolean().default(true),
  forcePasswordChange: z.boolean().optional(),
  emailVerified: z.boolean().optional(),
});

export type UpdateUserInput = z.infer<typeof updateUserSchema>;

/**
 * Schema clássico preservado para compatibilidade retroativa
 */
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
