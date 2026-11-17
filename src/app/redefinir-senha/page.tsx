import type { Metadata } from "next";
import Link from "next/link";
import {
  HiOutlineLockClosed,
  HiOutlineExclamationTriangle,
  HiArrowLeft,
  HiArrowPath,
  HiShieldCheck,
} from "react-icons/hi2";
import { getTenantConfig } from "@/lib/brand/tenant";
import { Logo } from "@/components/logo";
import { validateResetTokenAction } from "@/app/actions/auth-recovery";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = {
  title: "Definir Nova Senha",
  description: "Defina uma nova senha para sua conta com proteção criptográfica avançada.",
  robots: { index: false, follow: false },
};

interface ResetPasswordPageProps {
  searchParams: Promise<{ token?: string }>;
}

export default async function ResetPasswordPage({ searchParams }: ResetPasswordPageProps) {
  const { token } = await searchParams;
  const config = await getTenantConfig();

  if (!token) {
    return (
      <main className="relative isolate flex min-h-[calc(100vh-4rem)] items-center justify-center overflow-hidden px-4 py-12 sm:px-6">
        <div
          aria-hidden
          className="absolute inset-0 -z-20"
          style={{
            background:
              "linear-gradient(180deg, var(--t-hero-from) 0%, var(--t-surface-page) 85%)",
          }}
        />
        <div className="w-full max-w-md animate-in fade-in zoom-in-95 duration-200">
          <div className="relative overflow-hidden rounded-3xl border border-line-subtle/80 bg-raised/85 p-8 text-center shadow-2xl backdrop-blur-xl">
            <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-danger/10 text-danger-ink ring-8 ring-danger/5">
              <HiOutlineExclamationTriangle className="size-7" />
            </div>
            <h1 className="mt-4 text-xl font-bold text-ink font-display">Token Ausente</h1>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              Nenhum token de redefinição foi detectado na solicitação. Por razões de segurança, solicite um novo link institucional.
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <Link
                href="/esqueci-senha"
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-action text-xs font-bold text-on-action shadow-sm transition-all hover:bg-action-hover"
              >
                <HiArrowPath className="size-4" /> Solicitar novo link
              </Link>
              <Link
                href="/entrar"
                className="inline-flex items-center justify-center gap-1.5 py-1 text-xs font-medium text-ink-muted hover:text-ink transition-colors"
              >
                <HiArrowLeft className="size-3.5" /> Voltar para o login
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const validation = await validateResetTokenAction(token);

  if (!validation.success) {
    return (
      <main className="relative isolate flex min-h-[calc(100vh-4rem)] items-center justify-center overflow-hidden px-4 py-12 sm:px-6">
        <div
          aria-hidden
          className="absolute inset-0 -z-20"
          style={{
            background:
              "linear-gradient(180deg, var(--t-hero-from) 0%, var(--t-surface-page) 85%)",
          }}
        />
        <div className="w-full max-w-md animate-in fade-in zoom-in-95 duration-200">
          <div className="relative overflow-hidden rounded-3xl border border-line-subtle/80 bg-raised/85 p-8 text-center shadow-2xl backdrop-blur-xl">
            <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-danger/10 text-danger-ink ring-8 ring-danger/5">
              <HiOutlineExclamationTriangle className="size-7" />
            </div>
            <h1 className="mt-4 text-xl font-bold text-ink font-display">Link Expirado ou Inválido</h1>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              {validation.error}
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <Link
                href="/esqueci-senha"
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-action text-xs font-bold text-on-action shadow-sm transition-all hover:bg-action-hover"
              >
                <HiArrowPath className="size-4" /> Solicitar nova redefinição
              </Link>
              <Link
                href="/entrar"
                className="inline-flex items-center justify-center gap-1.5 py-1 text-xs font-medium text-ink-muted hover:text-ink transition-colors"
              >
                <HiArrowLeft className="size-3.5" /> Voltar para o login
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="relative isolate flex min-h-[calc(100vh-4rem)] items-center justify-center overflow-hidden px-4 py-12 sm:px-6">
      {/* Background com iluminação ambiente sutil */}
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

      <div
        aria-hidden
        className="pointer-events-none absolute -top-12 left-1/2 -z-10 h-72 w-96 -translate-x-1/2 rounded-full bg-action/10 blur-3xl"
      />

      <div className="w-full max-w-md animate-in fade-in zoom-in-95 duration-200">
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
              <HiOutlineLockClosed className="h-3.5 w-3.5 text-action" aria-hidden="true" />
              <span>Proteção Criptográfica &bull; Argon2id</span>
            </div>

            <h1 className="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl font-display">
              Definir nova senha
            </h1>

            <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-line-subtle bg-surface-2/70 px-3 py-1 text-xs text-ink shadow-2xs">
              <span className="text-ink-muted text-[11px]">Conta:</span>
              <strong className="font-mono text-xs font-semibold text-ink">{validation.data.email}</strong>
            </div>

            <p className="mt-2 text-xs text-ink-muted leading-relaxed max-w-xs">
              Crie uma senha de alta entropia conforme as diretrizes institucionais do{" "}
              <strong className="font-semibold text-ink-2">
                {config.institution.name}
              </strong>.
            </p>
          </div>

          <ResetPasswordForm token={token} />
        </div>

        {/* Link de Retorno */}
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
