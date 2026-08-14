'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db';
import { createSession, audit } from '@/lib/auth';
import { getTenantConfig } from '@/lib/brand/tenant';

export interface RegisterState {
  error?: string;
}

const registerSchema = z
  .object({
    nome: z.string().min(2, 'O nome deve ter pelo menos 2 caracteres.'),
    email: z.string().email('Informe um e-mail válido.'),
    senha: z.string().min(6, 'A senha deve ter pelo menos 6 caracteres.'),
    confirmar: z.string(),
  })
  .refine((data) => data.senha === data.confirmar, {
    message: 'As senhas não coincidem.',
    path: ['confirmar'],
  });

export async function register(
  _state: RegisterState,
  formData: FormData,
): Promise<RegisterState> {
  // Guard: só funciona se o toggle estiver ativo
  const config = await getTenantConfig();
  if (!config.features.publicRegistration) {
    return { error: 'O cadastro público não está habilitado.' };
  }

  const raw = {
    nome: String(formData.get('nome') ?? ''),
    email: String(formData.get('email') ?? '').trim().toLowerCase(),
    senha: String(formData.get('senha') ?? ''),
    confirmar: String(formData.get('confirmar') ?? ''),
  };

  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' };
  }

  const { nome, email, senha } = parsed.data;

  // Verifica duplicidade — mensagem genérica para não expor quais e-mails existem
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { error: 'Não foi possível criar a conta. Verifique os dados e tente novamente.' };
  }

  const passwordHash = await bcrypt.hash(senha, 10);

  const user = await prisma.user.create({
    data: {
      name: nome,
      email,
      passwordHash,
      role: 'CONSULTA',
      active: true,
    },
  });

  await createSession(user.id);
  await audit({
    userId: user.id,
    action: 'REGISTER',
    entity: 'User',
    entityId: user.id,
  });

  redirect('/');
}
