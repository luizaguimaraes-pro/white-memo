import 'server-only';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { Role } from '@/generated/prisma';
import { authOptions, can, getCurrentUser } from '@/lib/auth';

export const SAFE_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  active: true,
  createdAt: true,
  updatedAt: true,
} as const;

export interface AuthorizedApiActor {
  readonly id?: string;
  readonly role: Role;
}

/**
 * Resolve o ator autenticado em rotas API com papel autorizado (DRY).
 * Prioriza a sessão JWT principal (`getCurrentUser`) com fallback para NextAuth.
 */
export async function getAuthorizedApiActor(
  allowed: readonly Role[],
): Promise<AuthorizedApiActor | null> {
  const currentUser = await getCurrentUser();
  if (currentUser && can(currentUser, allowed)) {
    return { id: currentUser.id, role: currentUser.role };
  }

  const session = await getServerSession(authOptions);
  const sessionUser = session?.user as { id?: string; role?: Role } | undefined;
  if (sessionUser?.role && allowed.includes(sessionUser.role)) {
    return { id: sessionUser.id, role: sessionUser.role };
  }

  return null;
}

export async function requireApiAdmin(): Promise<AuthorizedApiActor | null> {
  return getAuthorizedApiActor([Role.ADMIN]);
}

export function buildUnauthorizedResponse(message = 'Não autenticado.'): NextResponse {
  return NextResponse.json({ error: message }, { status: 401 });
}

export function buildForbiddenResponse(message = 'Permissão insuficiente.'): NextResponse {
  return NextResponse.json({ error: message }, { status: 403 });
}
