"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { createSession, destroySession, authenticateWithBruteForceProtection, audit } from "@/lib/auth";
import { Role } from "@/generated/prisma";
import { AuditAction, AuditEntity } from "@/lib/constants";
import { loginSchema } from "@/lib/schemas";
import { sanitizeRedirectUrl } from "@/lib/utils";
import { extractClientIp } from "@/lib/security/request-guards";
import {
    checkLoginAccountRateLimit,
    checkLoginIpRateLimit,
} from "@/lib/security/login-rate-limit";

export interface LoginState {
    error?: string;
}

async function getClientIp(): Promise<string | undefined> {
    try {
        const headerList = await headers();
        const ip = extractClientIp(headerList);
        return ip === "unknown" ? undefined : ip;
    } catch {
        return undefined;
    }
}

export async function login(_state: LoginState, formData: FormData): Promise<LoginState> {
    const emailRaw = formData.get("email");
    const passwordRaw = formData.get("senha");
    const nextRaw = formData.get("proximo");

    if (typeof emailRaw !== "string" || typeof passwordRaw !== "string") {
        return { error: "Formato de dados inválido." };
    }

    const parsed = loginSchema.safeParse({
        email: emailRaw,
        senha: passwordRaw,
        proximo: typeof nextRaw === "string" ? nextRaw : undefined,
    });

    if (!parsed.success) {
        return { error: parsed.error.issues[0]?.message ?? "Informe e-mail e senha." };
    }

    const { email, senha, proximo } = parsed.data;
    const normalizedEmail = email.trim().toLowerCase();
    const clientIp = await getClientIp();
    const rateIp = clientIp ?? "unknown";

    const ipLimit = checkLoginIpRateLimit(rateIp);
    if (!ipLimit.success) {
        return { error: "Muitas tentativas de login. Aguarde alguns minutos e tente novamente." };
    }

    const acctLimit = checkLoginAccountRateLimit(rateIp, normalizedEmail);
    if (!acctLimit.success) {
        return { error: "Muitas tentativas para esta conta. Aguarde alguns minutos e tente novamente." };
    }

    const authResult = await authenticateWithBruteForceProtection(normalizedEmail, senha, clientIp);
    if (!authResult.success) {
        return { error: authResult.error };
    }

    const user = authResult.user;

    await createSession(user.id, user.role);
    await audit({
        userId: user.id,
        action: AuditAction.LOGIN,
        entity: AuditEntity.User,
        entityId: user.id,
        after: {
            ip: clientIp,
            timestamp: new Date().toISOString(),
        },
    });

    revalidatePath("/", "layout");

    const defaultDestination = user.role === Role.CONSULTA ? "/" : "/admin";
    const destination = proximo && proximo !== "/admin" ? proximo : defaultDestination;

    redirect(sanitizeRedirectUrl(destination, defaultDestination));
}

export async function logout() {
    await destroySession();
    revalidatePath("/", "layout");
    redirect("/");
}
