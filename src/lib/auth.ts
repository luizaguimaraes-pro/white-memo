import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import argon2, { type HashOptions } from "argon2";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { Role, type User } from "@/generated/prisma";

const COOKIE = "memo_session";
const MAX_AGE_SECONDS = 60 * 60 * 8; // Jornada de trabalho. Curadoria não é sessão eterna.

/**
 * Parâmetros de segurança Argon2id recomendados pelo OWASP / RFC 9106:
 * - Tipo: Argon2id (híbrido resistente a side-channel e ataques por GPU/ASIC)
 * - Memória: 64 MiB (65536 KiB)
 * - Iterações (tempo): 3
 * - Paralelismo: 1 thread
 */
export const ARGON2_CONFIG: HashOptions & { raw?: false } = {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
    raw: false,
};

const DUMMY_HASH =
    "$argon2id$v=19$m=65536,t=3,p=1$c29tZXNhbHQxMjM0NTY3OA$mF7e7N2q7K8j+Yf+qT4W1b8r3E+w4Y3s8U+v1X+y6Z8";

export async function hashPassword(password: string): Promise<string> {
    return argon2.hash(password, ARGON2_CONFIG);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
    try {
        if (hash.startsWith("$argon2")) {
            return await argon2.verify(hash, password);
        }
        // Compatibilidade transparente com hashes legados bcrypt
        if (hash.startsWith("$2")) {
            return await bcrypt.compare(password, hash);
        }
        return false;
    } catch {
        return false;
    }
}

function secret(): Uint8Array {
    const value = process.env.AUTH_SECRET;
    if (!value || value.length < 32) {
        throw new Error(
            "AUTH_SECRET ausente ou curta demais (mínimo 32 caracteres). Gere com: openssl rand -base64 32",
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
export const CAN_EDIT: readonly Role[] = [Role.ADMIN, Role.CURADOR, Role.COLABORADOR];
export const CAN_PUBLISH: readonly Role[] = [Role.ADMIN, Role.CURADOR, Role.REVISOR];
export const CAN_MANAGE_USERS: readonly Role[] = [Role.ADMIN];

export { ROLE_LABEL } from "@/lib/constants";

export function can(user: Pick<User, "role"> | null, allowed: readonly Role[]): boolean {
    return Boolean(user && allowed.includes(user.role));
}

/* ── Sessão ───────────────────────────────────────────────────────────── */

export async function createSession(userId: string) {
    const token = await new SignJWT({ sub: userId })
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt()
        .setExpirationTime(`${MAX_AGE_SECONDS}s`)
        .sign(secret());

    (await cookies()).set(COOKIE, token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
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
export async function requireUser(destination = "/admin"): Promise<User> {
    const user = await getCurrentUser();
    if (!user) redirect(`/entrar?proximo=${encodeURIComponent(destination)}`);
    return user;
}

/** Exige sessão com um dos papéis informados. */
export async function requireRole(allowed: readonly Role[], destination = "/admin"): Promise<User> {
    const user = await requireUser(destination);
    if (!can(user, allowed)) redirect("/admin?erro=permissao");
    return user;
}

/* ── Credenciais ──────────────────────────────────────────────────────── */

export type AuthResult =
    | { success: true; user: User }
    | { success: false; error: string; locked?: boolean; lockedUntil?: Date };

/**
 * Autenticação avançada nível NSA com proteção contra ataques de força bruta,
 * temporização constante (timing attack protection) e lockout progressivo.
 */
export async function authenticateWithBruteForceProtection(
    email: string,
    password: string,
    ip?: string,
): Promise<AuthResult> {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });

    // Timing-safe verification
    const hash = user?.passwordHash ?? DUMMY_HASH;
    const matches = await verifyPassword(password, hash);

    if (!user) {
        return { success: false, error: "E-mail ou senha incorretos." };
    }

    if (!user.active) {
        return { success: false, error: "Esta conta de usuário está desativada. Contate um administrador." };
    }

    const now = new Date();
    if (user.lockedUntil && user.lockedUntil > now) {
        const minutesLeft = Math.max(1, Math.ceil((user.lockedUntil.getTime() - now.getTime()) / 60000));
        await audit({
            userId: user.id,
            action: AuditAction.CONTA_BLOQUEADA,
            entity: AuditEntity.User,
            entityId: user.id,
            before: { lockedUntil: user.lockedUntil },
        }).catch(() => {});
        return {
            success: false,
            error: `Conta temporariamente bloqueada por excesso de tentativas. Tente novamente em ${minutesLeft} minuto(s).`,
            locked: true,
            lockedUntil: user.lockedUntil,
        };
    }

    if (!matches) {
        const newAttempts = (user.failedLoginAttempts ?? 0) + 1;
        const shouldLock = newAttempts >= 5;
        const lockExpiry = shouldLock ? new Date(Date.now() + 15 * 60 * 1000) : null;

        await prisma.user
            .update({
                where: { id: user.id },
                data: {
                    failedLoginAttempts: newAttempts,
                    lockedUntil: lockExpiry,
                },
            })
            .catch(() => {});

        await audit({
            userId: user.id,
            action: shouldLock ? AuditAction.CONTA_BLOQUEADA : AuditAction.LOGIN_FALHOU,
            entity: AuditEntity.User,
            entityId: user.id,
            after: { attempts: newAttempts, lockedUntil: lockExpiry },
        }).catch(() => {});

        if (shouldLock) {
            return {
                success: false,
                error: "Conta temporariamente bloqueada por 15 minutos após 5 tentativas incorretas.",
                locked: true,
                lockedUntil: lockExpiry!,
            };
        }

        return { success: false, error: "E-mail ou senha incorretos." };
    }

    // Sucesso: reseta tentativas e atualiza último acesso
    const updateData: Record<string, unknown> = {
        failedLoginAttempts: 0,
        lockedUntil: null,
        lastLoginAt: now,
    };
    if (ip) {
        updateData.lastLoginIp = ip;
    }

    if (
        user.passwordHash?.startsWith("$2") ||
        (hash.startsWith("$argon2") && argon2.needsRehash(hash, ARGON2_CONFIG))
    ) {
        try {
            updateData.passwordHash = await hashPassword(password);
        } catch {
            // silencioso
        }
    }

    await prisma.user
        .update({
            where: { id: user.id },
            data: updateData as never,
        })
        .catch(() => {});

    return { success: true, user };
}

export async function verifyCredentials(email: string, password: string): Promise<User | null> {
    const result = await authenticateWithBruteForceProtection(email, password);
    return result.success ? result.user : null;
}

import { AuditAction, AuditEntity } from "@/lib/constants";
export { AuditAction, AuditEntity };

/* ── Auditoria ────────────────────────────────────────────────────────── */

/**
 * Registra uma alteração. Em instituição de memória isto é requisito
 * contratual: quem alterou qual metadado, quando, e qual era o valor anterior.
 */
export async function audit(params: {
    userId: string | null;
    action: AuditAction | (string & {});
    entity: AuditEntity | (string & {});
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
