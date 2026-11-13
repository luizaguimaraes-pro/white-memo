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
    <div className="flex min-h-screen flex-col md:flex-row">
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

      <main className="flex-1 bg-page w-full min-w-0 overflow-x-hidden">{children}</main>
    </div>
  );
}

