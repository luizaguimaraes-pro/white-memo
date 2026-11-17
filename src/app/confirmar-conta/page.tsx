import type { Metadata } from "next";
import Link from "next/link";
import {
  HiCheckCircle,
  HiOutlineExclamationTriangle,
  HiArrowRight,
  HiShieldCheck,
} from "react-icons/hi2";
import { confirmAccountAction } from "@/app/actions/auth-recovery";

export const metadata: Metadata = {
  title: "Confirmação de Conta",
  description: "Confirmação e ativação segura de conta institucional.",
  robots: { index: false, follow: false },
};

interface ConfirmAccountPageProps {
  searchParams: Promise<{ token?: string }>;
}

export default async function ConfirmAccountPage({ searchParams }: ConfirmAccountPageProps) {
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
            Nenhum token de confirmação foi fornecido no link acessado.
          </p>
          <Link
            href="/entrar"
            className="mt-6 inline-flex items-center gap-2 rounded-pill bg-action px-5 py-2.5 text-sm font-semibold text-on-action hover:bg-action-hover"
          >
            Ir para o login
          </Link>
        </div>
      </main>
    );
  }

  const result = await confirmAccountAction(token);

  if (!result.success) {
    return (
      <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center p-4">
        <div className="w-full max-w-md rounded-card border border-line-subtle bg-raised p-8 text-center shadow-overlay">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger/10 text-danger-ink">
            <HiOutlineExclamationTriangle size={24} />
          </div>
          <h1 className="mt-4 text-xl font-bold text-ink">Falha na Ativação</h1>
          <p className="mt-2 text-sm text-ink-muted leading-relaxed">
            {result.error}
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <Link
              href="/entrar"
              className="inline-flex items-center justify-center gap-2 rounded-pill bg-action px-5 py-2.5 text-sm font-semibold text-on-action hover:bg-action-hover"
            >
              Ir para o login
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
        <div className="rounded-card border border-line-subtle bg-raised p-8 text-center shadow-overlay backdrop-blur-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600">
            <HiCheckCircle size={32} />
          </div>

          <div className="mt-5 space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700">
              <HiShieldCheck size={14} />
              Conta Verificada
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-ink">
              E-mail confirmado com sucesso!
            </h1>
            <p className="text-sm text-ink-muted leading-relaxed">
              Olá, <strong className="font-semibold text-ink">{result.data.name}</strong>. Sua conta institucional vinculada ao e-mail <strong className="font-semibold text-ink">{result.data.email}</strong> está ativada.
            </p>
          </div>

          <div className="mt-8 flex flex-col gap-3">
            <Link
              href="/entrar"
              className="flex items-center justify-center gap-2 rounded-pill bg-action px-6 py-3 text-sm font-semibold text-on-action shadow-md shadow-action/20 transition-all hover:bg-action-hover"
            >
              <span>Acessar a Plataforma</span>
              <HiArrowRight size={16} />
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
