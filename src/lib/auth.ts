import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db';
import type { Role, User } from '@/generated/prisma';

const COOKIE = 'memo_session';
const MAX_AGE_SECONDS = 60 * 60 * 8; // Jornada de trabalho. Curadoria não é sessão eterna.

function secret(): Uint8Array {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) {
    throw new Error(
      'AUTH_SECRET ausente ou curta demais (mínimo 32 caracteres). Gere com: openssl rand -base64 32',
    );
  }
  return new TextEncoder().encode(value);
}

/* ── Permissões ───────────────────────────────────────────────────────── */

/**
 * Preset padrão de permissões.
 *
 * O documento de arquitetura prevê papéis configuráveis por cliente; enquanto
 * isso não existe, este preset é o comportamento padrão — e é o que a maioria
 * das instituições opera. O ponto importante é que a verificação acontece num
 * lugar só, usado por página e por server action: bloquear na interface e
 * deixar a ação aberta é o erro clássico deste tipo de sistema.
 */
export const CAN_EDIT: Role[] = ['ADMIN', 'CURADOR', 'COLABORADOR'];
export const CAN_PUBLISH: Role[] = ['ADMIN', 'CURADOR', 'REVISOR'];
export const CAN_MANAGE_USERS: Role[] = ['ADMIN'];

export const ROLE_LABEL: Record<Role, string> = {
  ADMIN: 'Administrador',
  CURADOR: 'Curador',
  REVISOR: 'Revisor',
  COLABORADOR: 'Colaborador',
  CONSULTA: 'Consulta',
};

export function can(user: Pick<User, 'role'> | null, allowed: Role[]): boolean {
  return Boolean(user && allowed.includes(user.role));
}

/* ── Sessão ───────────────────────────────────────────────────────────── */

export async function createSession(userId: string) {
  const token = await new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(secret());

  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

/**
 * Usuário da requisição atual.
 *
 * O papel é relido do banco a cada requisição em vez de sair do token: se um
 * administrador rebaixar ou desativar alguém, o efeito precisa ser imediato,
 * não daqui a oito horas quando o token expirar.
 */
export async function getCurrentUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, secret());
    if (!payload.sub) return null;
    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    return user?.active ? user : null;
  } catch {
    // Token expirado ou adulterado — trata como visitante.
    return null;
  }
}

/** Exige sessão válida; redireciona para o login preservando o destino. */
export async function requireUser(destination = '/admin'): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect(`/entrar?proximo=${encodeURIComponent(destination)}`);
  return user;
}

/** Exige sessão com um dos papéis informados. */
export async function requireRole(allowed: Role[], destination = '/admin'): Promise<User> {
  const user = await requireUser(destination);
  if (!can(user, allowed)) redirect('/admin?erro=permissao');
  return user;
}

/* ── Credenciais ──────────────────────────────────────────────────────── */

export async function verifyCredentials(email: string, password: string): Promise<User | null> {
  const user = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });

  // Compara mesmo sem usuário encontrado: responder mais rápido para e-mail
  // inexistente entrega quais endereços existem no sistema.
  const hash = user?.passwordHash ?? '$2a$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalid';
  const matches = await bcrypt.compare(password, hash);

  return user && user.active && matches ? user : null;
}

/* ── Auditoria ────────────────────────────────────────────────────────── */

/**
 * Registra uma alteração. Em instituição de memória isto é requisito
 * contratual: quem alterou qual metadado, quando, e qual era o valor anterior.
 */
export async function audit(params: {
  userId: string | null;
  action: string;
  entity: string;
  entityId: string;
  before?: unknown;
  after?: unknown;
}) {
  await prisma.auditLog.create({
    data: {
      userId: params.userId,
      action: params.action,
      entity: params.entity,
      entityId: params.entityId,
      before: (params.before ?? undefined) as never,
      after: (params.after ?? undefined) as never,
    },
  });
}

export const authOptions = {
  providers: [],
  secret: process.env.AUTH_SECRET,
};

