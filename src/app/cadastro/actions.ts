"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { Role } from "@/generated/prisma";
import { createSession, audit, hashPassword } from "@/lib/auth";
import { AuditAction, AuditEntity } from "@/lib/constants";
import { getTenantConfig } from "@/lib/brand/tenant";
import { registerSchema } from "@/lib/schemas";

export interface RegisterState {
    error?: string;
}

export async function register(_state: RegisterState, formData: FormData): Promise<RegisterState> {
    // Guard: só funciona se o toggle estiver ativo
    const config = await getTenantConfig();
    if (!config.features.publicRegistration) {
        return { error: "O cadastro público não está habilitado." };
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

    // Verifica duplicidade — mensagem genérica para não expor quais e-mails existem
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
        return { error: "Não foi possível criar a conta. Verifique os dados e tente novamente." };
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

    await createSession(user.id);
    await audit({
        userId: user.id,
        action: AuditAction.REGISTER,
        entity: AuditEntity.User,
        entityId: user.id,
    });

    redirect("/");
}
