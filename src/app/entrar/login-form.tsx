"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, Lock, Eye, EyeOff, AlertCircle, Loader2 } from "lucide-react";
import { loginSchema, type LoginInput } from "@/lib/schemas";
import { login } from "./actions";

export function LoginForm({ next }: { next?: string }) {
    const [serverError, setServerError] = useState<string | null>(null);
    const [showPassword, setShowPassword] = useState(false);
    const [isPending, startTransition] = useTransition();

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<LoginInput>({
        resolver: zodResolver(loginSchema),
        defaultValues: {
            email: "",
            senha: "",
            proximo: next ?? "/admin",
        },
    });

    const onSubmit = (data: LoginInput) => {
        setServerError(null);
        startTransition(async () => {
            const formData = new FormData();
            formData.append("email", data.email);
            formData.append("senha", data.senha);
            formData.append("proximo", data.proximo ?? next ?? "/admin");

            const response = await login({}, formData);
            if (response?.error) {
                setServerError(response.error);
            }
        });
    };

    const isLoading = isPending || isSubmitting;

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 flex flex-col gap-4.5" noValidate>
            <input type="hidden" {...register("proximo")} />

            {/* Campo E-mail */}
            <div className="group flex flex-col gap-1.5">
                <label
                    htmlFor="login-email"
                    className="text-sm font-semibold text-ink-2 select-none"
                >
                    E-mail
                </label>
                <div
                    className={`relative flex items-center rounded-sm border bg-page transition-all focus-within:border-action focus-within:ring-2 focus-within:ring-action/20 ${
                        errors.email
                            ? "border-danger-ink/60 focus-within:border-danger-ink focus-within:ring-danger-ink/20"
                            : "border-line"
                    }`}
                >
                    <div className="pointer-events-none pl-3.5 flex items-center">
                        <Mail
                            className="h-4 w-4 text-ink-muted transition-colors group-focus-within:text-action"
                            aria-hidden="true"
                        />
                    </div>
                    <input
                        id="login-email"
                        type="email"
                        autoComplete="username"
                        autoFocus
                        disabled={isLoading}
                        placeholder="curadoria@instituicao.org.br"
                        className="h-11 w-full bg-transparent px-3 text-sm text-ink placeholder:text-ink-muted/50 focus:outline-none disabled:opacity-50"
                        aria-invalid={!!errors.email}
                        aria-describedby={errors.email ? "email-error" : undefined}
                        {...register("email")}
                    />
                </div>
                {errors.email && (
                    <p
                        id="email-error"
                        role="alert"
                        className="text-xs font-medium text-danger-ink flex items-center gap-1"
                    >
                        {errors.email.message}
                    </p>
                )}
            </div>

            {/* Campo Senha */}
            <div className="group flex flex-col gap-1.5">
                <label
                    htmlFor="login-senha"
                    className="text-sm font-semibold text-ink-2 select-none"
                >
                    Senha
                </label>
                <div
                    className={`relative flex items-center rounded-sm border bg-page transition-all focus-within:border-action focus-within:ring-2 focus-within:ring-action/20 ${
                        errors.senha
                            ? "border-danger-ink/60 focus-within:border-danger-ink focus-within:ring-danger-ink/20"
                            : "border-line"
                    }`}
                >
                    <div className="pointer-events-none pl-3.5 flex items-center">
                        <Lock
                            className="h-4 w-4 text-ink-muted transition-colors group-focus-within:text-action"
                            aria-hidden="true"
                        />
                    </div>
                    <input
                        id="login-senha"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        disabled={isLoading}
                        placeholder="••••••••"
                        className="h-11 w-full bg-transparent px-3 pr-2 text-sm text-ink placeholder:text-ink-muted/50 focus:outline-none disabled:opacity-50"
                        aria-invalid={!!errors.senha}
                        aria-describedby={errors.senha ? "senha-error" : undefined}
                        {...register("senha")}
                    />
                    <div className="pr-1.5 flex items-center">
                        <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            disabled={isLoading}
                            className="flex h-8 w-8 items-center justify-center rounded-sm text-ink-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action disabled:opacity-50"
                            aria-label={showPassword ? "Ocultar senha" : "Exibir senha"}
                            tabIndex={-1}
                        >
                            {showPassword ? (
                                <EyeOff className="h-5 w-5" />
                            ) : (
                                <Eye className="h-5 w-5" />
                            )}
                        </button>
                    </div>
                </div>
                {errors.senha && (
                    <p
                        id="senha-error"
                        role="alert"
                        className="text-xs font-medium text-danger-ink flex items-center gap-1"
                    >
                        {errors.senha.message}
                    </p>
                )}
            </div>

            {/* Erro Geral do Servidor */}
            {serverError && (
                <div
                    id="login-server-error"
                    role="alert"
                    className="flex items-center gap-2.5 rounded-card border border-danger-ink/20 bg-danger/10 p-3 text-sm font-medium text-danger-ink animate-in fade-in slide-in-from-top-1"
                >
                    <AlertCircle className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
                    <p className="leading-snug">{serverError}</p>
                </div>
            )}

            {/* Botão de Envio */}
            <button
                type="submit"
                disabled={isLoading}
                className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-pill bg-action font-semibold text-on-action shadow-sm transition-all hover:bg-action-hover active:scale-[0.99] disabled:pointer-events-none disabled:opacity-60"
            >
                {isLoading ? (
                    <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>Entrando…</span>
                    </>
                ) : (
                    <span>Entrar</span>
                )}
            </button>
        </form>
    );
}
