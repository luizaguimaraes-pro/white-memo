import type { Metadata } from 'next';
import { prisma } from '@/lib/db';
import { PublishStatus, type Prisma } from '@/generated/prisma';
import { CAN_EDIT, requireRole } from '@/lib/auth';
import { PagesClient, type PageStats } from './client';

export const metadata: Metadata = {
  title: 'Páginas Personalizáveis | Curadoria White Memo',
};

interface PageProps {
  readonly searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function AdminPagesPage({ searchParams }: PageProps): Promise<React.JSX.Element> {
  await requireRole(CAN_EDIT, '/admin');
  const rawParams = await searchParams;

  const getString = (val: string | string[] | undefined): string => {
    if (Array.isArray(val)) return val[0] ?? '';
    return typeof val === 'string' ? val.trim() : '';
  };

  const q = getString(rawParams.q);
  const rawStatus = getString(rawParams.status);
  const statusParam = (
    Object.values(PublishStatus).includes(rawStatus as PublishStatus) ? rawStatus : ''
  ) as PublishStatus | '';

  const where: Prisma.PageWhereInput = {};
  if (statusParam) {
    where.status = statusParam;
  }
  if (q) {
    where.OR = [
      { title: { contains: q, mode: 'insensitive' } },
      { slug: { contains: q, mode: 'insensitive' } },
      { description: { contains: q, mode: 'insensitive' } },
    ];
  }

  const [pages, total, allCount, statusGroupCounts] = await Promise.all([
    prisma.page.findMany({
      where,
      orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
    }),
    prisma.page.count({ where }),
    prisma.page.count(),
    prisma.page.groupBy({ by: ['status'], _count: { _all: true } }),
  ]);

  const countOf = (val: PublishStatus): number =>
    statusGroupCounts.find((row) => row.status === val)?._count._all ?? 0;

  const stats: PageStats = {
    all: allCount,
    rascunho: countOf(PublishStatus.RASCUNHO),
    publicado: countOf(PublishStatus.PUBLICADO),
    emRevisao: countOf(PublishStatus.EM_REVISAO),
    aprovado: countOf(PublishStatus.APROVADO),
    arquivado: countOf(PublishStatus.ARQUIVADO),
  };

  const formattedPages = pages.map((page) => ({
    id: page.id,
    slug: page.slug,
    title: page.title,
    description: page.description,
    status: page.status,
    publishedAt: page.publishedAt ? page.publishedAt.toISOString() : null,
    showInNav: page.showInNav,
    position: page.position,
    hideSiteChrome: page.hideSiteChrome,
    coverUrl: page.coverUrl,
    sectionsCount: Array.isArray(page.sections) ? page.sections.length : 0,
    updatedAt: page.updatedAt.toISOString(),
  }));

  return (
    <PagesClient
      initialPages={formattedPages}
      total={total}
      currentStatus={statusParam}
      currentQuery={q}
      stats={stats}
    />
  );
}
