"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
    HiOutlineEnvelope,
    HiOutlineLockClosed,
    HiOutlineEye,
    HiOutlineEyeSlash,
    HiOutlineExclamationTriangle,
    HiArrowPath,
    HiOutlineShieldCheck,
} from "react-icons/hi2";
import { loginSchema, type LoginInput } from "@/lib/schemas";
import { sanitizeRedirectUrl } from "@/lib/utils/navigation";

export function LoginForm({
    next,
    defaultEmail,
    defaultError,
}: {
    next?: string;
    defaultEmail?: string;
    defaultError?: string | null;
}) {
    const safeInitialNext = sanitizeRedirectUrl(next, "/admin");
    const [serverError, setServerError] = useState<string | null>(defaultError ?? null);
    const [showPassword, setShowPassword] = useState(false);
    const [isPending, startTransition] = useTransition();

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<LoginInput>({
        resolver: zodResolver(loginSchema),
        defaultValues: {
            email: defaultEmail ?? "",
            senha: "",
            proximo: safeInitialNext,
        },
    });

    const onSubmit = (data: LoginInput) => {
        setServerError(null);
        startTransition(async () => {
            try {
                const res = await fetch("/api/auth/login", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        email: data.email,
                        senha: data.senha,
                        proximo: sanitizeRedirectUrl(data.proximo ?? safeInitialNext, "/admin"),
                    }),
                });
                const result = await res.json();
                if (!res.ok || result.error) {
                    setServerError(result.error || "E-mail ou senha incorretos.");
                } else if (result.redirect) {
                    window.location.href = sanitizeRedirectUrl(result.redirect, "/admin");
                }
            } catch {
                setServerError("Falha na comunicação com o servidor.");
            }
        });
    };

    const isLoading = isPending || isSubmitting;

    return (
        <form
            action="/api/auth/login"
            onSubmit={handleSubmit(onSubmit)}
            method="POST"
            className="mt-4 flex flex-col gap-4.5"
        >
            <input type="hidden" {...register("proximo")} />

            {/* Campo E-mail */}
            <div className="group flex flex-col gap-1.5">
                <label
                    htmlFor="login-email"
                    className="text-xs font-semibold uppercase tracking-wider text-ink-2 select-none"
                >
                    E-mail institucional
                </label>
                <div
                    className={`relative flex items-center rounded-xl border bg-page/90 transition-all focus-within:border-action focus-within:ring-4 focus-within:ring-action/15 ${
                        errors.email
                            ? "border-danger-ink/60 focus-within:border-danger-ink focus-within:ring-danger-ink/20"
                            : "border-line hover:border-line-subtle"
                    }`}
                >
                    <div className="pointer-events-none pl-3.5 flex items-center">
                        <HiOutlineEnvelope
                            className="h-5 w-5 text-ink-muted transition-colors group-focus-within:text-action"
                            aria-hidden="true"
                        />
                    </div>
                    <input
                        id="login-email"
                        type="email"
                        autoComplete="username"
                        autoFocus
                        disabled={isLoading}
                        placeholder="nome@instituicao.gov.br"
                        className="h-12 w-full bg-transparent px-3 text-sm text-ink placeholder:text-ink-muted/50 focus:outline-none disabled:opacity-50"
                        aria-invalid={!!errors.email}
                        aria-describedby={errors.email ? "email-error" : undefined}
                        {...register("email")}
                    />
                </div>
                {errors.email ? (
                    <p
                        id="email-error"
                        role="alert"
                        className="text-xs font-medium text-danger-ink flex items-center gap-1 animate-in fade-in-50 duration-150"
                    >
                        {errors.email.message}
                    </p>
                ) : (
                    <p className="text-[11px] text-ink-muted">
                        Utilize seu e-mail corporativo cadastrado na instituição para autenticação.
                    </p>
                )}
            </div>

            {/* Campo Senha */}
            <div className="group flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                    <label
                        htmlFor="login-senha"
                        className="text-xs font-semibold uppercase tracking-wider text-ink-2 select-none"
                    >
                        Senha de acesso
                    </label>
                    <Link
                        href="/esqueci-senha"
                        className="text-xs font-semibold text-action hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-action rounded-xs transition-colors"
                    >
                        Esqueceu sua senha?
                    </Link>
                </div>
                <div
                    className={`relative flex items-center rounded-xl border bg-page/90 transition-all focus-within:border-action focus-within:ring-4 focus-within:ring-action/15 ${
                        errors.senha
                            ? "border-danger-ink/60 focus-within:border-danger-ink focus-within:ring-danger-ink/20"
                            : "border-line hover:border-line-subtle"
                    }`}
                >
                    <div className="pointer-events-none pl-3.5 flex items-center">
                        <HiOutlineLockClosed
                            className="h-5 w-5 text-ink-muted transition-colors group-focus-within:text-action"
                            aria-hidden="true"
                        />
                    </div>
                    <input
                        id="login-senha"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        disabled={isLoading}
                        placeholder="Informe sua senha confidencial"
                        className="h-12 w-full bg-transparent px-3 pr-2 text-sm text-ink placeholder:text-ink-muted/50 focus:outline-none disabled:opacity-50"
                        aria-invalid={!!errors.senha}
                        aria-describedby={errors.senha ? "senha-error" : undefined}
                        {...register("senha")}
                    />
                    <div className="pr-2 flex items-center">
                        <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            disabled={isLoading}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:text-ink hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action disabled:opacity-50 cursor-pointer"
                            aria-label={showPassword ? "Ocultar senha" : "Exibir senha"}
                        >
                            {showPassword ? (
                                <HiOutlineEyeSlash className="h-5 w-5" />
                            ) : (
                                <HiOutlineEye className="h-5 w-5" />
                            )}
                        </button>
                    </div>
                </div>
                {errors.senha ? (
                    <p
                        id="senha-error"
                        role="alert"
                        className="text-xs font-medium text-danger-ink flex items-center gap-1 animate-in fade-in-50 duration-150"
                    >
                        {errors.senha.message}
                    </p>
                ) : (
                    <p className="text-[11px] text-ink-muted">
                        Credenciais criptografadas via protocolo Argon2id de alta resistência.
                    </p>
                )}
            </div>

            {/* Erro Geral do Servidor */}
            {serverError && (
                <div
                    id="login-server-error"
                    role="alert"
                    className="flex items-center gap-2.5 rounded-xl border border-danger-ink/20 bg-danger/10 p-3.5 text-xs font-medium text-danger-ink animate-in fade-in slide-in-from-top-1"
                >
                    <HiOutlineExclamationTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <p className="leading-snug">{serverError}</p>
                </div>
            )}

            {/* Botão de Envio */}
            <button
                type="submit"
                disabled={isLoading}
                className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-action text-sm font-bold text-on-action shadow-md transition-all hover:bg-action-hover active:scale-[0.99] disabled:pointer-events-none disabled:opacity-60 cursor-pointer"
            >
                {isLoading ? (
                    <>
                        <HiArrowPath className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>Autenticando sessão…</span>
                    </>
                ) : (
                    <span>Acessar Painel</span>
                )}
            </button>

            {/* Selo de Confiança e Auditoria */}
            <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-line-subtle/70 pt-4 text-[11px] text-ink-muted/80">
                <HiOutlineShieldCheck className="h-4 w-4 text-action shrink-0" aria-hidden="true" />
                <span>Sessão segura com criptografia ponta a ponta e auditoria ativa</span>
            </div>
        </form>
    );
}
