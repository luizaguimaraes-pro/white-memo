import type { Metadata } from 'next';
import Link from 'next/link';
import { getTenantVocabulary, getTenantConfig } from '@/lib/brand/tenant';
import { requireRole, CAN_EDIT } from '@/lib/auth';
import { logout } from '@/app/entrar/actions';
import { Logo } from '@/components/logo';
import { AdminSidebar } from '@/components/admin/admin-sidebar';
import { prisma as db } from '@/lib/db';
import { ContributionStatus } from '@/generated/prisma';
import { HiComputerDesktop } from 'react-icons/hi2';

export const metadata: Metadata = {
  title: { default: 'Curadoria', template: '%s | Curadoria' },
  // Painel interno nunca deve aparecer em busca.
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole(CAN_EDIT);
  const vocabulary = await getTenantVocabulary();
  const config = await getTenantConfig();

  // Contagem em tempo real de contribuições pendentes para sinalização na sidebar
  const pendingContributionsCount = await db.contribution
    .count({ where: { status: ContributionStatus.PENDENTE } })
    .catch(() => 0);

  return (
    <>
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-page p-8 text-center md:hidden">
        <HiComputerDesktop className="mb-6 text-ink-muted size-14" />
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
        <AdminSidebar
          vocabulary={vocabulary}
          user={{
            name: user.name,
            role: user.role,
            email: user.email,
          }}
          pendingContributionsCount={pendingContributionsCount}
          logo={<Logo compact />}
          brandMarkSrc={config.brand.logo?.mark?.src ?? config.brand.favicon ?? null}
          brandMarkAlt={config.institution.shortName || config.institution.name}
          institutionName={config.institution.name}
          logoutAction={logout}
        />

        <main className="flex-1 bg-page w-0 overflow-x-auto min-w-0">{children}</main>
      </div>
    </>
  );
}

