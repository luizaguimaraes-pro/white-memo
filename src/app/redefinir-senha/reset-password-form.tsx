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
} from "react-icons/hi2";
import { resetPasswordSchema, type ResetPasswordInput } from "@/lib/schemas/auth";
import { resetPasswordAction } from "@/app/actions/auth-recovery";

interface ResetPasswordFormProps {
  token: string;
}

export function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  const [showPassword, setShowPassword] = useState(false);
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

  // Critérios de segurança da senha
  const rules = [
    { label: "Mínimo de 8 caracteres", met: senha.length >= 8 },
    { label: "Uma letra maiúscula", met: /[A-Z]/.test(senha) },
    { label: "Uma letra minúscula", met: /[a-z]/.test(senha) },
    { label: "Um número", met: /[0-9]/.test(senha) },
    { label: "Um símbolo especial (!@#$)", met: /[^A-Za-z0-9]/.test(senha) },
  ];

  const metCount = rules.filter((r) => r.met).length;
  const strengthColor =
    metCount <= 2 ? "bg-red-500" : metCount <= 4 ? "bg-amber-500" : "bg-emerald-500";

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
      <div className="flex flex-col items-center gap-4 py-4 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
          <HiCheckCircle className="h-7 w-7" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-ink">Senha redefinida com sucesso!</h2>
          <p className="mt-1.5 text-sm text-ink-muted leading-relaxed max-w-sm">
            Sua nova senha de acesso foi registrada com segurança. Você já pode fazer login na plataforma.
          </p>
        </div>
        <Link
          href="/entrar"
          className="mt-4 inline-flex items-center gap-2 rounded-pill bg-action px-6 py-2.5 text-sm font-semibold text-on-action transition-all hover:bg-action-hover"
        >
          <span>Ir para o login</span>
          <HiArrowRight size={16} />
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mt-6 flex flex-col gap-4.5" noValidate>
      <input type="hidden" {...register("token")} />

      {/* Nova Senha */}
      <div className="group flex flex-col gap-1.5">
        <label htmlFor="nova-senha" className="text-sm font-semibold text-ink-2 select-none">
          Nova senha
        </label>
        <div
          className={`relative flex items-center rounded-sm border bg-page transition-all focus-within:border-action focus-within:ring-2 focus-within:ring-action/20 ${
            errors.senha
              ? "border-danger-ink/60 focus-within:border-danger-ink focus-within:ring-danger-ink/20"
              : "border-line"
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
            className="h-11 w-full bg-transparent px-3 pr-10 text-sm text-ink placeholder:text-ink-muted/50 focus:outline-none disabled:opacity-50"
            {...register("senha")}
          />
          <button
            type="button"
            onClick={() => setShowPassword((p) => !p)}
            className="absolute right-3 text-ink-muted hover:text-ink cursor-pointer"
            tabIndex={-1}
            aria-label={showPassword ? "Ocultar senha" : "Exibir senha"}
          >
            {showPassword ? <HiOutlineEyeSlash size={18} /> : <HiOutlineEye size={18} />}
          </button>
        </div>

        {/* Medidor de força da senha */}
        {senha.length > 0 && (
          <div className="mt-2 space-y-2 rounded-lg border border-line-subtle bg-surface-2/40 p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-ink-2">Força da senha:</span>
              <span className="text-ink-muted">
                {metCount <= 2 ? "Fraca" : metCount <= 4 ? "Boa" : "Excelente (Nível NSA)"}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5 h-1.5">
              {[1, 2, 3, 4, 5].map((idx) => (
                <div
                  key={idx}
                  className={`rounded-full transition-all ${
                    idx <= metCount ? strengthColor : "bg-line-subtle"
                  }`}
                />
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 pt-1 text-[11px]">
              {rules.map((rule) => (
                <div
                  key={rule.label}
                  className={`flex items-center gap-1.5 ${
                    rule.met ? "text-emerald-600 font-medium" : "text-ink-muted"
                  }`}
                >
                  {rule.met ? <HiCheck size={13} /> : <HiXMark size={13} />}
                  <span>{rule.label}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {errors.senha ? (
          <p role="alert" className="text-xs font-medium text-danger-ink flex items-center gap-1">
            {errors.senha.message}
          </p>
        ) : (
          <p className="text-xs text-ink-muted">
            Informe uma senha forte contendo no mínimo 8 caracteres com letras maiúsculas, números e caracteres especiais.
          </p>
        )}
      </div>

      {/* Confirmar Nova Senha */}
      <div className="group flex flex-col gap-1.5">
        <label htmlFor="confirmar-senha" className="text-sm font-semibold text-ink-2 select-none">
          Confirmar nova senha
        </label>
        <div
          className={`relative flex items-center rounded-sm border bg-page transition-all focus-within:border-action focus-within:ring-2 focus-within:ring-action/20 ${
            errors.confirmar
              ? "border-danger-ink/60 focus-within:border-danger-ink focus-within:ring-danger-ink/20"
              : "border-line"
          }`}
        >
          <div className="pointer-events-none pl-3.5 flex items-center">
            <HiOutlineLockClosed className="h-5 w-5 text-ink-muted transition-colors group-focus-within:text-action" />
          </div>
          <input
            id="confirmar-senha"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            disabled={isLoading}
            placeholder="Informe a confirmação da nova senha"
            className="h-11 w-full bg-transparent px-3 text-sm text-ink placeholder:text-ink-muted/50 focus:outline-none disabled:opacity-50"
            {...register("confirmar")}
          />
        </div>
        {errors.confirmar ? (
          <p role="alert" className="text-xs font-medium text-danger-ink flex items-center gap-1">
            {errors.confirmar.message}
          </p>
        ) : (
          <p className="text-xs text-ink-muted">
            Informe novamente a mesma senha digitada acima para confirmação de segurança.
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
            <span>Redefinindo…</span>
          </>
        ) : (
          <span>Redefinir senha</span>
        )}
      </button>
    </form>
  );
}
