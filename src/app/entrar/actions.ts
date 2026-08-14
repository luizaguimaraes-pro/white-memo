'use server';

import { redirect } from 'next/navigation';
import { createSession, destroySession, verifyCredentials, audit } from '@/lib/auth';

export interface LoginState {
  error?: string;
}

export async function login(_state: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get('email') ?? '');
  const password = String(formData.get('senha') ?? '');
  const next = String(formData.get('proximo') ?? '/admin');

  if (!email || !password) {
    return { error: 'Informe e-mail e senha.' };
  }

  const user = await verifyCredentials(email, password);
  if (!user) {
    // Mensagem única para credencial errada: distinguir "e-mail não existe" de
    // "senha incorreta" entrega a lista de usuários da instituição.
    return { error: 'E-mail ou senha incorretos.' };
  }

  await createSession(user.id);
  await audit({ userId: user.id, action: 'LOGIN', entity: 'User', entityId: user.id });

  // Redireciona usuários CONSULTA para a home e equipe para o painel admin
  const defaultDestination = user.role === 'CONSULTA' ? '/' : '/admin';
  const destination = next && next !== '/admin' ? next : defaultDestination;

  redirect(destination.startsWith('/') && !destination.startsWith('//') ? destination : defaultDestination);
}

export async function logout() {
  await destroySession();
  redirect('/');
}
