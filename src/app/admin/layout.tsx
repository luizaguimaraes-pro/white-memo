import type { Metadata } from 'next';
import Link from 'next/link';
import { config, vocabulary } from '@config/index';
import { requireUser, ROLE_LABEL } from '@/lib/auth';
import { logout } from '@/app/entrar/actions';
import { Logo } from '@/components/logo';
import { AdminNav } from '@/components/admin/ui';
import { LogOut, ExternalLink } from 'lucide-react';

export const metadata: Metadata = {
  title: { default: 'Curadoria', template: '%s | Curadoria' },
  // Painel interno nunca deve aparecer em busca.
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // A verificação vive no layout: qualquer rota sob /admin passa por aqui.
  // As server actions repetem a checagem — proteger só a navegação deixaria
  // as mutações abertas para quem chamasse a action diretamente.
  const user = await requireUser();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-line-subtle bg-raised/90 backdrop-blur-xl">
        <div className="container-memo flex h-16 items-center gap-6">
          <Link href="/admin" aria-label="Curadoria — visão geral">
            <Logo compact />
          </Link>

          <span className="hidden rounded-pill bg-sunken px-2.5 py-1 text-[11px] font-bold tracking-wider text-ink-2 uppercase sm:inline">
            Curadoria
          </span>

          <div className="ml-auto flex items-center gap-4">
            <div className="hidden text-right leading-tight sm:block">
              <p className="text-sm font-semibold">{user.name}</p>
              <p className="text-xs text-ink-muted">{ROLE_LABEL[user.role]}</p>
            </div>
            <Link
              href="/"
              className="hidden items-center gap-1.5 text-sm font-medium text-ink-2 hover:text-link md:flex"
              target="_blank"
              rel="noreferrer"
            >
              Ver acervo
              <ExternalLink size={14} />
            </Link>
            <form action={logout}>
              <button
                type="submit"
                className="flex items-center gap-1.5 rounded-pill border border-line px-3 py-1.5 text-sm font-semibold text-ink-2 transition-colors hover:bg-surface-2-hover hover:text-ink"
              >
                <LogOut size={14} />
                Sair
              </button>
            </form>
          </div>
        </div>

        <AdminNav vocabulary={vocabulary} />
      </header>

      <main className="flex-1 bg-page">{children}</main>

      <footer className="border-t border-line-subtle bg-raised">
        <div className="container-memo flex flex-wrap items-center justify-between gap-3 py-4 text-xs text-ink-muted">
          <span>
            {config.institution.name} — painel de curadoria
          </span>
          <span>Sessão expira automaticamente após 8 horas.</span>
        </div>
      </footer>
    </div>
  );
}
