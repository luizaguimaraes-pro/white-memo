import type { Metadata } from "next";
import Link from "next/link";
import { HiKey, HiArrowLeft } from "react-icons/hi2";
import { getTenantConfig } from "@/lib/brand/tenant";
import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata: Metadata = {
  title: "Recuperação de Senha",
  description: "Recupere o acesso à sua conta na plataforma.",
};

export default async function ForgotPasswordPage() {
  const config = await getTenantConfig();

  return (
    <main className="relative isolate flex min-h-[calc(100vh-4rem)] items-center justify-center overflow-hidden px-4 py-12 sm:px-6">
      <div
        aria-hidden
        className="absolute inset-0 -z-20"
        style={{
          background:
            "linear-gradient(180deg, var(--t-hero-from) 0%, var(--t-surface-page) 75%)",
        }}
      />

      <div className="w-full max-w-md animate-in fade-in zoom-in-95 duration-200">
        <div className="rounded-card border border-line-subtle bg-raised p-6 shadow-overlay sm:p-8 backdrop-blur-sm">
          <div className="mb-6 flex flex-col items-start gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line-subtle bg-page px-3 py-1 text-xs font-semibold uppercase tracking-wider text-ink-muted">
              <HiKey className="h-3.5 w-3.5 text-action" aria-hidden="true" />
              Segurança
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Recuperar senha
            </h1>
            <p className="text-sm leading-relaxed text-ink-muted">
              Informe o endereço de e-mail institucional associado à sua conta do{" "}
              <strong className="font-semibold text-ink-2">
                {config.institution.name}
              </strong>
              .
            </p>
          </div>

          <ForgotPasswordForm />
        </div>

        <div className="mt-6 flex flex-col items-center gap-3 text-sm text-ink-muted">
          <Link
            href="/entrar"
            className="inline-flex items-center gap-1.5 transition-colors hover:text-ink hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action rounded-sm"
          >
            <HiArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Voltar para o login</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
