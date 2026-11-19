"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { prisma } from "@/lib/db";
import { Role } from "@/generated/prisma";
import { createSession, audit, hashPassword } from "@/lib/auth";
import { AuditAction, AuditEntity } from "@/lib/constants";
import { getTenantConfig } from "@/lib/brand/tenant";
import { registerSchema } from "@/lib/schemas";
import { checkRateLimit } from "@/lib/security/rate-limiter";
import { extractClientIp } from "@/lib/security/request-guards";

export interface RegisterState {
    error?: string;
}

const GENERIC_REGISTER_ERROR =
    "Não foi possível criar a conta. Verifique os dados e tente novamente.";

async function getSafeClientIp(): Promise<string | undefined> {
    try {
        const headerList = await headers();
        const ip = extractClientIp(headerList);
        return ip === "unknown" ? undefined : ip;
    } catch {
        return undefined;
    }
}

export async function register(_state: RegisterState, formData: FormData): Promise<RegisterState> {
    // Guard: só funciona se o toggle estiver ativo
    const config = await getTenantConfig();
    if (!config.features.publicRegistration) {
        return { error: "O cadastro público não está habilitado." };
    }

    if (!formData || typeof formData.get !== "function") {
        return { error: "Formato de dados inválido." };
    }

    const clientIp = await getSafeClientIp();
    const rateIpKey = clientIp ? `register:ip:${clientIp}` : "register:ip:unknown";
    const ipLimit = checkRateLimit(rateIpKey, {
        maxRequests: 5,
        windowSeconds: 900,
    });
    if (!ipLimit.success) {
        return {
            error: "Muitas tentativas de cadastro. Aguarde alguns minutos e tente novamente.",
        };
    }

    const raw = {
        nome: String(formData.get("nome") ?? ""),
        email: String(formData.get("email") ?? "")
            .trim()
            .toLowerCase(),
        senha: String(formData.get("senha") ?? ""),
        confirmar: String(formData.get("confirmar") ?? ""),
    };

    const parsed = registerSchema.safeParse(raw);
    if (!parsed.success) {
        return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
    }

    const { nome, email, senha } = parsed.data;

    const emailLimit = checkRateLimit(`register:email:${email}`, {
        maxRequests: 5,
        windowSeconds: 900,
    });
    if (!emailLimit.success) {
        return {
            error: "Muitas tentativas de cadastro. Aguarde alguns minutos e tente novamente.",
        };
    }

    try {
        // Verifica duplicidade — mensagem genérica para não expor quais e-mails existem
        const existing = await prisma.user.findUnique({ where: { email } });
        if (existing) {
            return { error: GENERIC_REGISTER_ERROR };
        }

        const passwordHash = await hashPassword(senha);

        const user = await prisma.user.create({
            data: {
                name: nome,
                email,
                passwordHash,
                role: Role.CONSULTA,
                active: true,
            },
        });

        await createSession(user.id, Role.CONSULTA);
        await audit({
            userId: user.id,
            action: AuditAction.REGISTER,
            entity: AuditEntity.User,
            entityId: user.id,
        });
    } catch {
        return { error: GENERIC_REGISTER_ERROR };
    }

    redirect("/");
}
