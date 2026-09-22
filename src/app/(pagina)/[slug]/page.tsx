import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PublishStatus } from '@/generated/prisma';
import { getPageBySlug } from '@/lib/pages';
import { PageSections } from '@/components/home/home-sections';
import { acervoRepository } from '@/lib/home/repository';
import type { PageSection } from '@/lib/brand/contract';

export const revalidate = 60;

interface PageProps {
  readonly params: Promise<{ readonly slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPageBySlug(slug);
  if (!page || page.status !== PublishStatus.PUBLICADO) return {};

  return {
    title: page.title,
    description: page.description ?? undefined,
    openGraph: {
      title: page.title,
      description: page.description ?? undefined,
      images: page.coverUrl ? [{ url: page.coverUrl }] : undefined,
    },
  };
}

/**
 * Rota pública para páginas personalizáveis montadas pela curadoria.
 */
export default async function PublicCustomPage({ params }: PageProps) {
  const { slug } = await params;
  const page = await getPageBySlug(slug);

  if (!page || page.status !== PublishStatus.PUBLICADO) {
    notFound();
  }

  const sections = (Array.isArray(page.sections) ? page.sections : []) as unknown as PageSection[];

  return <PageSections sections={sections} repo={acervoRepository} />;
}
