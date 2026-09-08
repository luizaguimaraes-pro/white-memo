"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import {
  HiOutlineEnvelope,
  HiOutlineExclamationTriangle,
  HiCheckCircle,
  HiArrowLeft,
  HiArrowPath,
} from "react-icons/hi2";
import { forgotPasswordSchema, type ForgotPasswordInput } from "@/lib/schemas/auth";
import { requestPasswordResetAction } from "@/app/actions/auth-recovery";

export function ForgotPasswordForm() {
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = (data: ForgotPasswordInput) => {
    setServerError(null);
    startTransition(async () => {
      const formData = new FormData();
      formData.append("email", data.email);

      const result = await requestPasswordResetAction(formData);
      if (result.success) {
        setSubmitted(true);
      } else {
        setServerError(result.error);
      }
    });
  };

  const isLoading = isPending || isSubmitting;

  if (submitted) {
    return (
      <div className="flex flex-col items-center gap-4 py-4 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
          <HiCheckCircle className="h-7 w-7" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-ink">Instruções enviadas!</h2>
          <p className="mt-1.5 text-sm text-ink-muted leading-relaxed max-w-sm">
            Se o e-mail estiver cadastrado no sistema, enviamos um link seguro com validade de 1 hora para redefinir sua senha.
          </p>
        </div>
        <Link
          href="/entrar"
          className="mt-4 inline-flex items-center gap-2 rounded-pill bg-action px-6 py-2.5 text-sm font-semibold text-on-action transition-all hover:bg-action-hover"
        >
          <HiArrowLeft size={16} /> Voltar para o login
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mt-6 flex flex-col gap-4.5" noValidate>
      {/* Campo E-mail */}
      <div className="group flex flex-col gap-1.5">
        <label htmlFor="recovery-email" className="text-sm font-semibold text-ink-2 select-none">
          E-mail cadastrado
        </label>
        <div
          className={`relative flex items-center rounded-sm border bg-page transition-all focus-within:border-action focus-within:ring-2 focus-within:ring-action/20 ${
            errors.email
              ? "border-danger-ink/60 focus-within:border-danger-ink focus-within:ring-danger-ink/20"
              : "border-line"
          }`}
        >
          <div className="pointer-events-none pl-3.5 flex items-center">
            <HiOutlineEnvelope className="h-5 w-5 text-ink-muted transition-colors group-focus-within:text-action" />
          </div>
          <input
            id="recovery-email"
            type="email"
            autoComplete="email"
            autoFocus
            disabled={isLoading}
            placeholder="Informe seu e-mail institucional"
            className="h-11 w-full bg-transparent px-3 text-sm text-ink placeholder:text-ink-muted/50 focus:outline-none disabled:opacity-50"
            {...register("email")}
          />
        </div>
        {errors.email ? (
          <p role="alert" className="text-xs font-medium text-danger-ink flex items-center gap-1">
            {errors.email.message}
          </p>
        ) : (
          <p className="text-xs text-ink-muted">
            Informe o e-mail associado à sua conta para receber as instruções de recuperação de acesso.
          </p>
        )}
      </div>

      {serverError && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-card border border-danger-ink/20 bg-danger/10 p-3 text-sm font-medium text-danger-ink"
        >
          <HiOutlineExclamationTriangle className="h-5 w-5 shrink-0" />
          <p className="leading-snug">{serverError}</p>
        </div>
      )}

      <button
        type="submit"
        disabled={isLoading}
        className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-pill bg-action font-semibold text-on-action shadow-sm transition-all hover:bg-action-hover active:scale-[0.99] disabled:pointer-events-none disabled:opacity-60 cursor-pointer"
      >
        {isLoading ? (
          <>
            <HiArrowPath className="h-4 w-4 animate-spin" />
            <span>Processando…</span>
          </>
        ) : (
          <span>Enviar link de recuperação</span>
        )}
      </button>
    </form>
  );
}
