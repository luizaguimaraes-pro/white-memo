import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getTenantConfig } from '@/lib/brand/tenant';
import { getCurrentUser } from '@/lib/auth';
import { LoginForm } from './login-form';

export const metadata: Metadata = { title: 'Entrar' };

type Props = { searchParams: Promise<{ proximo?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  const config = await getTenantConfig();
  const { proximo } = await searchParams;

  // Quem já tem sessão não precisa ver o formulário de novo.
  if (await getCurrentUser()) redirect(proximo ?? '/admin');

  return (
    <div className="relative isolate flex min-h-[calc(100vh-4rem)] items-center justify-center overflow-hidden px-5 py-16">
      <div
        aria-hidden
        className="absolute inset-0 -z-20"
        style={{ background: 'linear-gradient(180deg, var(--t-hero-from) 0%, var(--t-surface-page) 70%)' }}
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 opacity-60"
        style={{
          backgroundImage: 'radial-gradient(var(--t-hero-dot) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
          maskImage: 'radial-gradient(ellipse 60% 55% at 50% 0%, #000 30%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 60% 55% at 50% 0%, #000 30%, transparent 100%)',
        }}
      />

      <div className="w-full max-w-sm">
        <div className="rounded-card border border-line-subtle bg-raised p-8 shadow-overlay">
          <h1 className="text-2xl font-bold tracking-tight">Acesso restrito</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Área de curadoria do {config.institution.name}. Use as credenciais fornecidas pela
            instituição.
          </p>

          <LoginForm next={proximo} />
        </div>

        <p className="mt-6 text-center text-sm text-ink-muted">
          <Link href="/" className="underline-offset-4 hover:text-link hover:underline">
            ← Voltar ao acervo público
          </Link>
        </p>

        {config.features.publicRegistration && (
          <p className="mt-3 text-center text-sm text-ink-muted">
            Não tem conta?{' '}
            <Link href="/cadastro" className="font-semibold text-link underline-offset-4 hover:underline">
              Criar conta
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
