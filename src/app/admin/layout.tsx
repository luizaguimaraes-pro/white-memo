import type { Metadata } from 'next';
import Link from 'next/link';
import { getTenantVocabulary } from '@/lib/brand/tenant';
import { requireRole, CAN_EDIT, ROLE_LABEL } from '@/lib/auth';
import { logout } from '@/app/entrar/actions';
import { Logo } from '@/components/logo';
import { AdminNav } from '@/components/admin/ui';
import { LogOut, ExternalLink } from 'lucide-react';
import { Toaster } from 'sonner';

export const metadata: Metadata = {
  title: { default: 'Curadoria', template: '%s | Curadoria' },
  // Painel interno nunca deve aparecer em busca.
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole(CAN_EDIT);
  const vocabulary = await getTenantVocabulary();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-line-subtle bg-raised/90 backdrop-blur-xl">
        <div className="container-memo flex h-16 items-center gap-6">
          <Link href="/admin" aria-label="Curadoria — visão geral">
            <Logo compact />
          </Link>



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
      <Toaster richColors position="bottom-right" closeButton />
    </div>
  );
}
