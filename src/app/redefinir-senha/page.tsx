import type { Metadata } from "next";
import Link from "next/link";
import {
  HiOutlineLockClosed,
  HiOutlineExclamationTriangle,
  HiArrowLeft,
  HiArrowPath,
} from "react-icons/hi2";
import { validateResetTokenAction } from "@/app/actions/auth-recovery";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = {
  title: "Definir Nova Senha",
  description: "Defina uma nova senha para sua conta com segurança criptográfica.",
};

interface ResetPasswordPageProps {
  searchParams: Promise<{ token?: string }>;
}

export default async function ResetPasswordPage({ searchParams }: ResetPasswordPageProps) {
  const { token } = await searchParams;

  if (!token) {
    return (
      <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center p-4">
        <div className="w-full max-w-md rounded-card border border-line-subtle bg-raised p-8 text-center shadow-overlay">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger/10 text-danger-ink">
            <HiOutlineExclamationTriangle size={24} />
          </div>
          <h1 className="mt-4 text-xl font-bold text-ink">Link Inválido</h1>
          <p className="mt-2 text-sm text-ink-muted leading-relaxed">
            Nenhum token de redefinição foi fornecido. Por favor, solicite um novo link de recuperação.
          </p>
          <Link
            href="/esqueci-senha"
            className="mt-6 inline-flex items-center gap-2 rounded-pill bg-action px-5 py-2.5 text-sm font-semibold text-on-action hover:bg-action-hover"
          >
            <HiArrowPath size={15} /> Solicitar novo link
          </Link>
        </div>
      </main>
    );
  }

  const validation = await validateResetTokenAction(token);

  if (!validation.success) {
    return (
      <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center p-4">
        <div className="w-full max-w-md rounded-card border border-line-subtle bg-raised p-8 text-center shadow-overlay">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger/10 text-danger-ink">
            <HiOutlineExclamationTriangle size={24} />
          </div>
          <h1 className="mt-4 text-xl font-bold text-ink">Link Expirado ou Inválido</h1>
          <p className="mt-2 text-sm text-ink-muted leading-relaxed">
            {validation.error}
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <Link
              href="/esqueci-senha"
              className="inline-flex items-center justify-center gap-2 rounded-pill bg-action px-5 py-2.5 text-sm font-semibold text-on-action hover:bg-action-hover"
            >
              <HiArrowPath size={15} /> Solicitar novo link
            </Link>
            <Link
              href="/entrar"
              className="inline-flex items-center justify-center gap-2 rounded-pill border border-line bg-page px-5 py-2.5 text-sm font-semibold text-ink-2 hover:bg-raised"
            >
              <HiArrowLeft size={15} /> Voltar para o login
            </Link>
          </div>
        </div>
      </main>
    );
  }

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
              <HiOutlineLockClosed className="h-3.5 w-3.5 text-action" aria-hidden="true" />
              Proteção Criptográfica
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Definir nova senha
            </h1>
            <p className="text-sm leading-relaxed text-ink-muted">
              Conta: <strong className="font-semibold text-ink">{validation.data.email}</strong>. Crie uma senha forte de acordo com as diretrizes institucionais.
            </p>
          </div>

          <ResetPasswordForm token={token} />
        </div>
      </div>
    </main>
  );
}
