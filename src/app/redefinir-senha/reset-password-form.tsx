"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import {
  HiOutlineLockClosed,
  HiOutlineEye,
  HiOutlineEyeSlash,
  HiOutlineExclamationTriangle,
  HiCheckCircle,
  HiArrowRight,
  HiArrowPath,
  HiCheck,
  HiXMark,
  HiOutlineShieldCheck,
} from "react-icons/hi2";
import { resetPasswordSchema, type ResetPasswordInput } from "@/lib/schemas/auth";
import { resetPasswordAction } from "@/app/actions/auth-recovery";

interface ResetPasswordFormProps {
  token: string;
}

export function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [success, setSuccess] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      token,
      senha: "",
      confirmar: "",
    },
  });

  const senha = watch("senha") || "";

  // Critérios rigorosos de segurança institucional
  const rules = [
    { label: "Mínimo de 8 caracteres", met: senha.length >= 8 },
    { label: "Uma letra maiúscula (A-Z)", met: /[A-Z]/.test(senha) },
    { label: "Uma letra minúscula (a-z)", met: /[a-z]/.test(senha) },
    { label: "Um número (0-9)", met: /[0-9]/.test(senha) },
    { label: "Um caractere especial (!@#$)", met: /[^A-Za-z0-9]/.test(senha) },
  ];

  const metCount = rules.filter((r) => r.met).length;
  const strengthColor =
    metCount <= 2 ? "bg-red-500" : metCount <= 4 ? "bg-amber-500" : "bg-emerald-500";
  const strengthLabel =
    metCount <= 2
      ? "Fraca"
      : metCount <= 4
        ? "Boa"
        : "Excelente (Padrão de Alta Segurança)";

  const onSubmit = (data: ResetPasswordInput) => {
    setServerError(null);
    startTransition(async () => {
      const formData = new FormData();
      formData.append("token", data.token);
      formData.append("senha", data.senha);
      formData.append("confirmar", data.confirmar);

      const result = await resetPasswordAction(formData);
      if (result.success) {
        setSuccess(true);
      } else {
        setServerError(result.error);
      }
    });
  };

  const isLoading = isPending || isSubmitting;

  if (success) {
    return (
      <div className="flex flex-col items-center gap-5 py-2 text-center animate-in fade-in zoom-in-95 duration-200">
        <div className="relative flex size-16 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 ring-8 ring-emerald-500/10 shadow-inner">
          <HiCheckCircle className="size-10 text-emerald-600" />
        </div>

        <div>
          <h2 className="text-xl font-bold tracking-tight text-ink font-display">
            Senha redefinida com sucesso!
          </h2>
          <p className="mt-1.5 text-xs text-ink-muted leading-relaxed max-w-xs mx-auto">
            Sua nova senha de acesso foi protegida com cifra Argon2id. O token de uso único foi invalidado.
          </p>
        </div>

        <div className="w-full rounded-2xl border border-line-subtle bg-surface-2/60 p-4 text-left space-y-2 backdrop-blur-sm">
          <div className="flex items-center gap-2 text-xs font-bold text-ink">
            <HiOutlineShieldCheck className="size-4 text-emerald-600 shrink-0" />
            <span>Credenciais atualizadas com segurança</span>
          </div>
          <p className="text-[11px] leading-relaxed text-ink-muted">
            Você já pode utilizar sua nova senha para acessar o painel de curadoria do acervo digital.
          </p>
        </div>

        <div className="w-full pt-1">
          <Link
            href="/entrar"
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-action text-sm font-bold text-on-action shadow-md transition-all hover:bg-action-hover active:scale-[0.99] cursor-pointer"
          >
            <span>Ir para o login</span>
            <HiArrowRight className="size-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mt-4 flex flex-col gap-4.5" noValidate>
      <input type="hidden" {...register("token")} />

      {/* Nova Senha */}
      <div className="group flex flex-col gap-1.5">
        <label htmlFor="nova-senha" className="text-xs font-semibold uppercase tracking-wider text-ink-2 select-none">
          Nova senha institucional
        </label>
        <div
          className={`relative flex items-center rounded-xl border bg-page/90 transition-all focus-within:border-action focus-within:ring-4 focus-within:ring-action/15 ${
            errors.senha
              ? "border-danger-ink/60 focus-within:border-danger-ink focus-within:ring-danger-ink/20"
              : "border-line hover:border-line-subtle"
          }`}
        >
          <div className="pointer-events-none pl-3.5 flex items-center">
            <HiOutlineLockClosed className="h-5 w-5 text-ink-muted transition-colors group-focus-within:text-action" />
          </div>
          <input
            id="nova-senha"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            autoFocus
            disabled={isLoading}
            placeholder="Informe sua nova senha"
            className="h-12 w-full bg-transparent px-3 pr-10 text-sm text-ink placeholder:text-ink-muted/50 focus:outline-none disabled:opacity-50"
            {...register("senha")}
          />
          <button
            type="button"
            onClick={() => setShowPassword((p) => !p)}
            className="absolute right-3 flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:text-ink hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action transition-colors cursor-pointer"
            aria-label={showPassword ? "Ocultar senha" : "Exibir senha"}
          >
            {showPassword ? <HiOutlineEyeSlash size={18} /> : <HiOutlineEye size={18} />}
          </button>
        </div>

        {/* Medidor dinâmico de força da senha com anúncio para leitores de tela */}
        {senha.length > 0 && (
          <div
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="mt-1.5 space-y-2.5 rounded-2xl border border-line-subtle bg-surface-2/60 p-3.5 backdrop-blur-sm animate-in fade-in-50 duration-200"
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-ink-2">Entropia da senha:</span>
              <span className="text-ink-muted font-medium text-[11px]">
                {strengthLabel}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5 h-1.5" aria-hidden="true">
              {[1, 2, 3, 4, 5].map((idx) => (
                <div
                  key={idx}
                  className={`rounded-full transition-all duration-300 ${
                    idx <= metCount ? strengthColor : "bg-line-subtle"
                  }`}
                />
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 text-[11px]">
              {rules.map((rule) => (
                <div
                  key={rule.label}
                  className={`flex items-center gap-1.5 transition-colors ${
                    rule.met ? "text-emerald-600 font-semibold" : "text-ink-muted"
                  }`}
                >
                  {rule.met ? (
                    <HiCheck size={14} className="shrink-0 text-emerald-600 stroke-2" />
                  ) : (
                    <HiXMark size={14} className="shrink-0 text-ink-muted/70" />
                  )}
                  <span>{rule.label}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {errors.senha ? (
          <p role="alert" className="text-xs font-medium text-danger-ink flex items-center gap-1 animate-in fade-in-50 duration-150">
            {errors.senha.message}
          </p>
        ) : (
          <p className="text-[11px] text-ink-muted">
            Informe uma senha com no mínimo 8 caracteres com letras maiúsculas, números e símbolos.
          </p>
        )}
      </div>

      {/* Confirmar Nova Senha */}
      <div className="group flex flex-col gap-1.5">
        <label htmlFor="confirmar-senha" className="text-xs font-semibold uppercase tracking-wider text-ink-2 select-none">
          Confirmar nova senha
        </label>
        <div
          className={`relative flex items-center rounded-xl border bg-page/90 transition-all focus-within:border-action focus-within:ring-4 focus-within:ring-action/15 ${
            errors.confirmar
              ? "border-danger-ink/60 focus-within:border-danger-ink focus-within:ring-danger-ink/20"
              : "border-line hover:border-line-subtle"
          }`}
        >
          <div className="pointer-events-none pl-3.5 flex items-center">
            <HiOutlineLockClosed className="h-5 w-5 text-ink-muted transition-colors group-focus-within:text-action" />
          </div>
          <input
            id="confirmar-senha"
            type={showConfirmPassword ? "text" : "password"}
            autoComplete="new-password"
            disabled={isLoading}
            placeholder="Informe a confirmação da nova senha"
            className="h-12 w-full bg-transparent px-3 pr-10 text-sm text-ink placeholder:text-ink-muted/50 focus:outline-none disabled:opacity-50"
            {...register("confirmar")}
          />
          <button
            type="button"
            onClick={() => setShowConfirmPassword((p) => !p)}
            className="absolute right-3 flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:text-ink hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action transition-colors cursor-pointer"
            aria-label={showConfirmPassword ? "Ocultar confirmação" : "Exibir confirmação"}
          >
            {showConfirmPassword ? <HiOutlineEyeSlash size={18} /> : <HiOutlineEye size={18} />}
          </button>
        </div>
        {errors.confirmar ? (
          <p role="alert" className="text-xs font-medium text-danger-ink flex items-center gap-1 animate-in fade-in-50 duration-150">
            {errors.confirmar.message}
          </p>
        ) : (
          <p className="text-[11px] text-ink-muted">
            Digite novamente a mesma senha para confirmação de segurança.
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
            <span>Criptografando nova credencial…</span>
          </>
        ) : (
          <span>Redefinir senha</span>
        )}
      </button>

      {/* Selo de Criptografia */}
      <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-line-subtle/70 pt-4 text-[11px] text-ink-muted/80">
        <HiOutlineShieldCheck className="h-4 w-4 text-action shrink-0" aria-hidden="true" />
        <span>Hashing com Argon2id (64 MiB, 3 iterações) e invalidação atômica de token</span>
      </div>
    </form>
  );
}
