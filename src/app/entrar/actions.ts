"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createSession, destroySession, verifyCredentials, audit } from "@/lib/auth";
import { Role } from "@/generated/prisma";
import { AuditAction, AuditEntity } from "@/lib/constants";
import { loginSchema } from "@/lib/schemas";
import { sanitizeRedirectUrl } from "@/lib/utils";

export interface LoginState {
    error?: string;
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

    const user = await verifyCredentials(email, senha);
    if (!user) {
        return { error: "E-mail ou senha incorretos." };
    }

    await createSession(user.id);
    await audit({
        userId: user.id,
        action: AuditAction.LOGIN,
        entity: AuditEntity.User,
        entityId: user.id,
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
