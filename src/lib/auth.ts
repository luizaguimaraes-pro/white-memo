import "server-only";
import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import argon2, { type HashOptions } from "argon2";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { Role, type User } from "@/generated/prisma";
import {
    dispatchSecurityAlert,
    SECURITY_ALERT_TYPE,
    SECURITY_SEVERITY,
} from "@/lib/security/alerts";

const COOKIE = "memo_session";

function computeClientFingerprint(userAgent: string): string {
    return crypto.createHash("sha256").update(userAgent || "unknown-agent").digest("hex").slice(0, 16);
}

export function getSessionTtlSeconds(): number {
    const custom = Number(process.env.AUTH_SESSION_TTL_SECONDS);
    return !isNaN(custom) && custom >= 300 && custom <= 86400 ? custom : 60 * 60 * 8;
}

export function getMaxFailedAttempts(): number {
    const custom = Number(process.env.AUTH_MAX_FAILED_ATTEMPTS);
    return !isNaN(custom) && custom >= 3 && custom <= 20 ? custom : 5;
}

export function getLockoutDurationMinutes(): number {
    const custom = Number(process.env.AUTH_LOCKOUT_DURATION_MINUTES);
    return !isNaN(custom) && custom >= 1 && custom <= 1440 ? custom : 15;
}

/** Configuração Argon2id (OWASP / RFC 9106). */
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

/** Presets de papéis para autorização em páginas e Server Actions. */
export const CAN_EDIT: readonly Role[] = [Role.ADMIN, Role.CURADOR, Role.COLABORADOR];
export const CAN_PUBLISH: readonly Role[] = [Role.ADMIN, Role.CURADOR, Role.REVISOR];
export const CAN_MANAGE_USERS: readonly Role[] = [Role.ADMIN];

export { ROLE_LABEL } from "@/lib/constants";

export function can(user: Pick<User, "role"> | null, allowed: readonly Role[]): boolean {
    return Boolean(user && allowed.includes(user.role));
}

export async function createSession(userId: string, role?: Role) {
    const maxAge = getSessionTtlSeconds();

    let userAgent = "";
    try {
        userAgent = (await headers()).get("user-agent") || "";
    } catch {
        // Headers indisponíveis em tarefas assíncronas ou testes
    }
    const uaFingerprint = computeClientFingerprint(userAgent);

    const claims: Record<string, string> = { sub: userId, uaf: uaFingerprint };
    if (role) {
        claims.role = role;
    }

    const token = await new SignJWT(claims)
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt()
        .setExpirationTime(`${maxAge}s`)
        .sign(secret());

    (await cookies()).set(COOKIE, token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge,
    });
}

export async function destroySession() {
    (await cookies()).delete(COOKIE);
}

/** Retorna o usuário autenticado com validação de Session Binding e releitura de papel. */
export async function getCurrentUser(): Promise<User | null> {
    const token = (await cookies()).get(COOKIE)?.value;
    if (!token) return null;

    try {
        const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
        if (!payload.sub) return null;

        const bindEnabled = process.env.AUTH_SESSION_BIND_USER_AGENT !== "false";
        if (bindEnabled && typeof payload.uaf === "string") {
            try {
                const currentUa = (await headers()).get("user-agent") || "";
                const currentFingerprint = computeClientFingerprint(currentUa);
                if (payload.uaf !== currentFingerprint) {
                    dispatchSecurityAlert({
                        type: SECURITY_ALERT_TYPE.SESSION_HIJACK_ATTEMPT,
                        severity: SECURITY_SEVERITY.HIGH,
                        message: 'Detectada tentativa de sequestro de sessão (Session Binding mismatch).',
                        userId: payload.sub,
                    }).catch(() => {});
                    return null;
                }
            } catch {
                // Headers indisponíveis
            }
        }

        const user = await prisma.user.findUnique({ where: { id: payload.sub } });
        return user?.active ? user : null;
    } catch {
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
    if (!can(user, allowed)) {
        if (!can(user, CAN_EDIT)) {
            redirect("/?erro=permissao");
        }
        redirect("/admin?erro=permissao");
    }
    return user;
}

export type AuthResult =
    | { success: true; user: User }
    | { success: false; error: string; locked?: boolean; lockedUntil?: Date };

/** Autentica credenciais com mitigação de força bruta e timing attacks. */
export async function authenticateWithBruteForceProtection(
    email: string,
    password: string,
    ip?: string,
): Promise<AuthResult> {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });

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
        const maxAttempts = getMaxFailedAttempts();
        const baseLockoutMinutes = getLockoutDurationMinutes();
        const shouldLock = newAttempts >= maxAttempts;
        // Backoff exponencial por reincidência (15m → 30m → 60m → ... teto 24h)
        const strikeTier = shouldLock ? Math.floor((newAttempts - maxAttempts) / maxAttempts) : 0;
        const lockoutMinutes = Math.min(1440, baseLockoutMinutes * Math.pow(2, Math.min(strikeTier, 6)));
        const lockExpiry = shouldLock ? new Date(Date.now() + lockoutMinutes * 60 * 1000) : null;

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
            dispatchSecurityAlert({
                type: SECURITY_ALERT_TYPE.BRUTE_FORCE_LOCKOUT,
                severity: SECURITY_SEVERITY.WARNING,
                message: `Conta de usuário ${user.email} bloqueada temporariamente por ${lockoutMinutes} minutos após ${newAttempts} tentativas incorretas.`,
                userId: user.id,
                ip,
            }).catch(() => {});
            return {
                success: false,
                error: `Conta temporariamente bloqueada por ${lockoutMinutes} minutos após ${maxAttempts} tentativas incorretas.`,
                locked: true,
                lockedUntil: lockExpiry!,
            };
        }

        return { success: false, error: "E-mail ou senha incorretos." };
    }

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
            // Silencioso se rehash falhar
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

/** Registra evento no log de auditoria. */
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
