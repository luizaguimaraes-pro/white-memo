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
  HiOutlineClock,
  HiOutlineShieldCheck,
  HiOutlineArrowUturnLeft,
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
    reset,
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
      <div className="flex flex-col items-center gap-5 py-2 text-center animate-in fade-in zoom-in-95 duration-200">
        {/* Ícone de Sucesso com Anel Concêntrico Luminoso */}
        <div className="relative flex size-16 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 ring-8 ring-emerald-500/10 shadow-inner">
          <HiCheckCircle className="size-10 text-emerald-600" />
        </div>

        <div>
          <h2 className="text-xl font-bold tracking-tight text-ink font-display">
            Instruções despachadas!
          </h2>
          <p className="mt-1.5 text-xs text-ink-muted leading-relaxed max-w-xs mx-auto">
            A solicitação de recuperação foi processada através da fila de envio institucional.
          </p>
        </div>

        {/* Card Informativo com Timer */}
        <div className="w-full rounded-2xl border border-line-subtle bg-surface-2/60 p-4 text-left space-y-2 backdrop-blur-sm">
          <div className="flex items-center gap-2 text-xs font-bold text-ink">
            <HiOutlineClock className="size-4 text-action shrink-0" />
            <span>Validade do token: 60 minutos</span>
          </div>
          <p className="text-[11px] leading-relaxed text-ink-muted">
            Se o e-mail informado estiver ativo no acervo, você receberá um link seguro de uso único para redefinição imediata de senha.
          </p>
        </div>

        <div className="w-full flex flex-col gap-2.5 pt-1">
          <Link
            href="/entrar"
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-action text-sm font-bold text-on-action shadow-md transition-all hover:bg-action-hover active:scale-[0.99] cursor-pointer"
          >
            <HiArrowLeft className="size-4" /> Voltar para o login
          </Link>

          <button
            type="button"
            onClick={() => {
              setSubmitted(false);
              reset();
            }}
            className="inline-flex items-center justify-center gap-1.5 py-1 text-xs font-medium text-ink-muted hover:text-ink transition-colors cursor-pointer"
          >
            <HiOutlineArrowUturnLeft className="size-3.5" />
            <span>Informar outro e-mail</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mt-4 flex flex-col gap-4.5" noValidate>
      {/* Campo E-mail */}
      <div className="group flex flex-col gap-1.5">
        <label htmlFor="recovery-email" className="text-xs font-semibold uppercase tracking-wider text-ink-2 select-none">
          E-mail cadastrado
        </label>
        <div
          className={`relative flex items-center rounded-xl border bg-page/90 transition-all focus-within:border-action focus-within:ring-4 focus-within:ring-action/15 ${
            errors.email
              ? "border-danger-ink/60 focus-within:border-danger-ink focus-within:ring-danger-ink/20"
              : "border-line hover:border-line-subtle"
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
            placeholder="nome@instituicao.gov.br"
            className="h-12 w-full bg-transparent px-3 text-sm text-ink placeholder:text-ink-muted/50 focus:outline-none disabled:opacity-50"
            {...register("email")}
          />
        </div>
        {errors.email ? (
          <p role="alert" className="text-xs font-medium text-danger-ink flex items-center gap-1 animate-in fade-in-50 duration-150">
            {errors.email.message}
          </p>
        ) : (
          <p className="text-[11px] text-ink-muted">
            Informe o e-mail institucional associado à sua conta para receber o link seguro.
          </p>
        )}
      </div>

      {serverError && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-xl border border-danger-ink/20 bg-danger/10 p-3.5 text-xs font-medium text-danger-ink animate-in fade-in slide-in-from-top-1"
        >
          <HiOutlineExclamationTriangle className="h-5 w-5 shrink-0" />
          <p className="leading-snug">{serverError}</p>
        </div>
      )}

      <button
        type="submit"
        disabled={isLoading}
        className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-action text-sm font-bold text-on-action shadow-md transition-all hover:bg-action-hover active:scale-[0.99] disabled:pointer-events-none disabled:opacity-60 cursor-pointer"
      >
        {isLoading ? (
          <>
            <HiArrowPath className="h-4 w-4 animate-spin" />
            <span>Processando solicitação…</span>
          </>
        ) : (
          <span>Enviar link de recuperação</span>
        )}
      </button>

      {/* Selo de Proteção Anti-Enumeração */}
      <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-line-subtle/70 pt-4 text-[11px] text-ink-muted/80">
        <HiOutlineShieldCheck className="h-4 w-4 text-action shrink-0" aria-hidden="true" />
        <span>Proteção anti-enumeração de contas com criptografia em repouso</span>
      </div>
    </form>
  );
}
