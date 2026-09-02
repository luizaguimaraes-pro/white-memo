import type { Metadata } from 'next';
import Link from 'next/link';
import { getTenantVocabulary } from '@/lib/brand/tenant';
import { requireRole, CAN_EDIT, ROLE_LABEL } from '@/lib/auth';
import { logout } from '@/app/entrar/actions';
import { Logo } from '@/components/logo';
import { AdminNav } from '@/components/admin/ui';
import { LogOut, ExternalLink, MonitorSmartphone } from 'lucide-react';

export const metadata: Metadata = {
  title: { default: 'Curadoria', template: '%s | Curadoria' },
  // Painel interno nunca deve aparecer em busca.
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole(CAN_EDIT);
  const vocabulary = await getTenantVocabulary();

  return (
    <>
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-page p-8 text-center md:hidden">
        <MonitorSmartphone className="mb-6 text-ink-muted" size={56} strokeWidth={1.5} />
        <h2 className="mb-3 text-2xl font-bold tracking-tight text-ink">Acesso Restrito</h2>
        <p className="mb-8 text-base text-ink-muted leading-relaxed max-w-sm">
          O painel de curadoria é uma ferramenta avançada projetada para telas grandes. 
          Por favor, acesse esta área utilizando um computador ou notebook para gerenciar o acervo.
        </p>
        <Link
          href="/"
          className="rounded-pill bg-action px-6 py-3 text-sm font-bold text-on-action transition-colors hover:bg-action-hover shadow-sm"
        >
          Voltar para o acervo
        </Link>
      </div>

      <div className="hidden min-h-screen md:flex">
        <aside className="sticky top-0 flex h-screen w-64 flex-col border-r border-line-subtle bg-raised">
          <div className="flex h-16 shrink-0 items-center px-6 border-b border-line-subtle">
            <Link href="/admin" aria-label="Curadoria — visão geral">
              <Logo compact />
            </Link>
          </div>

          <div className="flex-1 overflow-y-auto py-4">
            <AdminNav vocabulary={vocabulary} />
          </div>

          <div className="shrink-0 border-t border-line-subtle p-6 space-y-4">
            <div className="leading-tight">
              <p className="text-sm font-semibold truncate" title={user.name}>{user.name}</p>
              <p className="text-xs text-ink-muted">{ROLE_LABEL[user.role]}</p>
            </div>
            
            <div className="flex flex-col gap-2">
              <Link
                href="/"
                className="flex items-center justify-between gap-1.5 rounded-lg border border-transparent px-3 py-2 text-sm font-medium text-ink-2 hover:bg-surface-2-hover hover:text-ink transition-colors"
                target="_blank"
                rel="noreferrer"
              >
                Ver acervo
                <ExternalLink size={14} />
              </Link>
              <form action={logout}>
                <button
                  type="submit"
                  className="flex w-full items-center justify-between gap-1.5 rounded-lg border border-line px-3 py-2 text-sm font-semibold text-ink-2 transition-colors hover:bg-surface-2-hover hover:text-ink"
                >
                  Sair
                  <LogOut size={14} />
                </button>
              </form>
            </div>
          </div>
        </aside>

        <main className="flex-1 bg-page w-0 overflow-x-auto">{children}</main>
      </div>
    </>
  );
}
