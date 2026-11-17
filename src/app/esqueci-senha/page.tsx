import type { Metadata } from "next";
import Link from "next/link";
import { HiKey, HiArrowLeft } from "react-icons/hi2";
import { getTenantConfig } from "@/lib/brand/tenant";
import { Logo } from "@/components/logo";
import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata: Metadata = {
  title: "Recuperação de Acesso",
  description: "Solicitação segura de redefinição de credenciais de acesso institucional.",
  robots: { index: false, follow: false },
};

export default async function ForgotPasswordPage() {
  const config = await getTenantConfig();

  return (
    <main className="relative isolate flex min-h-[calc(100vh-4rem)] items-center justify-center overflow-hidden px-4 py-12 sm:px-6">
      {/* Background com Ambient Mesh e iluminação sutil */}
      <div
        aria-hidden
        className="absolute inset-0 -z-20"
        style={{
          background:
            "linear-gradient(180deg, var(--t-hero-from) 0%, var(--t-surface-page) 85%)",
        }}
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 opacity-40"
        style={{
          backgroundImage: "radial-gradient(var(--t-hero-dot) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
          maskImage:
            "radial-gradient(ellipse 70% 60% at 50% 0%, #000 40%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 70% 60% at 50% 0%, #000 40%, transparent 100%)",
        }}
      />

      {/* Aura de iluminação difusa de fundo */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-12 left-1/2 -z-10 h-72 w-96 -translate-x-1/2 rounded-full bg-action/10 blur-3xl"
      />

      <div className="w-full max-w-md animate-in fade-in zoom-in-95 duration-200">
        {/* Cartão Executivo com Glassmorphism */}
        <div className="relative overflow-hidden rounded-3xl border border-line-subtle/80 bg-raised/85 p-7 shadow-2xl backdrop-blur-xl sm:p-9">
          {/* Borda superior iluminada */}
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-transparent via-action to-transparent opacity-80"
          />

          {/* Cabeçalho Institucional */}
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="mb-4 flex items-center justify-center">
              <Logo compact={false} tone="on-page" className="max-h-12" />
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-full border border-line-subtle bg-surface-2/80 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-ink-muted shadow-2xs">
              <HiKey className="h-3.5 w-3.5 text-action" aria-hidden="true" />
              <span>Recuperação de Acesso</span>
            </div>

            <h1 className="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl font-display">
              Recuperar senha
            </h1>
            <p className="mt-1.5 text-xs text-ink-muted leading-relaxed max-w-xs">
              Informe o e-mail institucional associado à sua conta do{" "}
              <strong className="font-semibold text-ink-2">
                {config.institution.name}
              </strong>
              .
            </p>
          </div>

          <ForgotPasswordForm />
        </div>

        {/* Link de Retorno ao Login */}
        <div className="mt-6 flex flex-col items-center gap-3 text-xs text-ink-muted">
          <Link
            href="/entrar"
            className="inline-flex items-center gap-1.5 font-medium transition-colors hover:text-ink hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action rounded-sm py-1"
          >
            <HiArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Voltar para o login</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
