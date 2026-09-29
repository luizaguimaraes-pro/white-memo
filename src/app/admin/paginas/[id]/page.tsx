import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CAN_EDIT, requireRole } from '@/lib/auth';
import { getPageById } from '@/lib/pages';
import { getTenantConfig, getTenantSkin } from '@/lib/brand/tenant';
import { CustomPageEditorClient } from './editor-client';
import type { PageSection } from '@/lib/brand/contract';

interface PageProps {
  readonly params: Promise<{ readonly id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const page = await getPageById(id);
  if (!page) return { title: 'Página não encontrada' };
  return { title: `Editar: ${page.title} | Curadoria White Memo` };
}

export default async function AdminPageEditPage({ params }: PageProps): Promise<React.JSX.Element> {
  await requireRole(CAN_EDIT, '/admin');
  const { id } = await params;
  const page = await getPageById(id);

  if (!page) {
    notFound();
  }

  const config = await getTenantConfig();
  const skin = await getTenantSkin();

  const sections = (Array.isArray(page.sections) ? page.sections : []) as unknown as PageSection[];

  return (
    <CustomPageEditorClient
      page={{
        id: page.id,
        slug: page.slug,
        title: page.title,
        status: page.status,
        sections,
      }}
      config={config}
      skin={skin}
    />
  );
}
