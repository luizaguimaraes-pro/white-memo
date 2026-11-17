import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getTenantConfig } from '@/lib/brand/tenant';
import { getCurrentUser } from '@/lib/auth';
import { RegisterForm } from './register-form';

export const metadata: Metadata = {
  title: 'Criar conta',
  robots: { index: false, follow: false },
};

export default async function RegisterPage() {
  const config = await getTenantConfig();

  // Se o cadastro público está desativado, manda para o login.
  if (!config.features.publicRegistration) redirect('/entrar');

  // Quem já tem sessão não precisa se cadastrar.
  if (await getCurrentUser()) redirect('/');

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
          <h1 className="text-2xl font-bold tracking-tight">Criar conta</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Cadastre-se para acessar o acervo do {config.institution.name}.
          </p>

          <RegisterForm />
        </div>

        <p className="mt-6 text-center text-sm text-ink-muted">
          <Link href="/" className="underline-offset-4 hover:text-link hover:underline">
            ← Voltar ao acervo público
          </Link>
        </p>
      </div>
    </div>
  );
}
