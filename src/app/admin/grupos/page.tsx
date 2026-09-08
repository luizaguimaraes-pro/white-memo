import { prisma } from '@/lib/db';
import { type Prisma } from '@/generated/prisma';
import { getTenantVocabulary } from '@/lib/brand/tenant';
import { GroupsClient, type GroupStats } from './client';

export async function generateMetadata() {
  const vocabulary = await getTenantVocabulary();
  return { title: `${vocabulary.group.many} | Curadoria White Memo` };
}

interface PageProps {
  readonly searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function GroupsPage({ searchParams }: PageProps): Promise<React.JSX.Element> {
  const vocabulary = await getTenantVocabulary();
  const rawParams = await searchParams;

  const getString = (val: string | string[] | undefined): string => {
    if (Array.isArray(val)) return val[0] ?? '';
    return typeof val === 'string' ? val.trim() : '';
  };

  const q = getString(rawParams.q);
  const featured = getString(rawParams.featured);
  const hasCollections = getString(rawParams.hasCollections);
  const sort = getString(rawParams.sort) || 'posicao';
  const modo = getString(rawParams.modo) === 'grade' ? 'grade' : 'lista';

  const rawPage = parseInt(getString(rawParams.pagina) || getString(rawParams.page) || '1', 10);
  const page = isNaN(rawPage) || rawPage < 1 ? 1 : rawPage;

  const rawSize = getString(rawParams.itens) || getString(rawParams.perPage);
  let pageSize: number | 'all' = 24;
  if (rawSize === 'all' || rawSize === 'todos') {
    pageSize = 'all';
  } else {
    const parsedSize = parseInt(rawSize, 10);
    if ([12, 24, 48].includes(parsedSize)) {
      pageSize = parsedSize as 12 | 24 | 48;
    }
  }

  // Montagem do filtro Prisma `where`
  const where: Prisma.GroupWhereInput = {};

  if (featured === 'true') {
    where.featured = true;
  } else if (featured === 'false') {
    where.featured = false;
  }

  if (hasCollections === 'true') {
    where.collections = { some: {} };
  } else if (hasCollections === 'false') {
    where.collections = { none: {} };
  }

  if (q) {
    where.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { description: { contains: q, mode: 'insensitive' } },
    ];
  }

  // Ordenação Prisma `orderBy`
  let orderBy: Prisma.GroupOrderByWithRelationInput = { position: 'asc' };
  if (sort === 'recentes') {
    orderBy = { updatedAt: 'desc' };
  } else if (sort === 'antigos') {
    orderBy = { updatedAt: 'asc' };
  } else if (sort === 'az') {
    orderBy = { name: 'asc' };
  } else if (sort === 'za') {
    orderBy = { name: 'desc' };
  } else if (sort === 'colecoes') {
    orderBy = { collections: { _count: 'desc' } };
  }

  const effectiveTake = pageSize === 'all' ? undefined : pageSize;
  const effectiveSkip = pageSize === 'all' ? undefined : (page - 1) * pageSize;

  const [
    groups,
    total,
    allCount,
    featuredCount,
    notFeaturedCount,
    withCollectionsCount,
    emptyCount,
  ] = await Promise.all([
    prisma.group.findMany({
      where,
      orderBy,
      skip: effectiveSkip,
      take: effectiveTake,
      include: {
        _count: { select: { collections: true } },
      },
    }),
    prisma.group.count({ where }),
    prisma.group.count(),
    prisma.group.count({ where: { featured: true } }),
    prisma.group.count({ where: { featured: false } }),
    prisma.group.count({ where: { collections: { some: {} } } }),
    prisma.group.count({ where: { collections: { none: {} } } }),
  ]);

  const stats: GroupStats = {
    all: allCount,
    featured: featuredCount,
    notFeatured: notFeaturedCount,
    withCollections: withCollectionsCount,
    empty: emptyCount,
  };

  return (
    <GroupsClient
      initialGroups={groups}
      total={total}
      currentPage={page}
      pageSize={pageSize}
      currentFeatured={featured}
      currentHasCollections={hasCollections}
      currentSort={sort}
      currentQuery={q}
      currentViewMode={modo}
      stats={stats}
      vocabulary={vocabulary}
    />
  );
}
