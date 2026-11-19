import { prisma } from '@/lib/db';
import { CAN_EDIT, requireRole } from '@/lib/auth';
import { type Prisma } from '@/generated/prisma';
import { getTenantVocabulary } from '@/lib/brand/tenant';
import { fuzzyMatchFields, sortByRelevance } from '@/lib/fuzzy-search';
import { GroupsClient, type GroupStats } from './client';

export async function generateMetadata() {
  const vocabulary = await getTenantVocabulary();
  return { title: `${vocabulary.group.many} | Curadoria White Memo` };
}

interface PageProps {
  readonly searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function GroupsPage({ searchParams }: PageProps): Promise<React.JSX.Element> {
  await requireRole(CAN_EDIT, '/admin/grupos');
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
  const pageSize: number | 'all' =
    rawSize === 'all' || rawSize === 'todos'
      ? 'all'
      : [12, 24, 48].includes(parseInt(rawSize, 10))
      ? (parseInt(rawSize, 10) as 12 | 24 | 48)
      : 24;

  // Montagem do filtro Prisma `where`
  const andConditions: Prisma.GroupWhereInput[] = [];

  if (featured === 'true') {
    andConditions.push({ featured: true });
  } else if (featured === 'false') {
    andConditions.push({ featured: false });
  }

  if (hasCollections === 'true') {
    andConditions.push({
      OR: [
        { collections: { some: {} } },
        { items: { some: {} } },
        { children: { some: {} } },
      ],
    });
  } else if (hasCollections === 'false') {
    andConditions.push({
      AND: [
        { collections: { none: {} } },
        { items: { none: {} } },
        { children: { none: {} } },
      ],
    });
  }

  const where: Prisma.GroupWhereInput = andConditions.length > 0 ? { AND: andConditions } : {};

  // Ordenação Prisma `orderBy`
  const orderBy: Prisma.GroupOrderByWithRelationInput =
    sort === 'recentes'
      ? { updatedAt: 'desc' }
      : sort === 'antigos'
      ? { updatedAt: 'asc' }
      : sort === 'az'
      ? { name: 'asc' }
      : sort === 'za'
      ? { name: 'desc' }
      : sort === 'colecoes'
      ? { collections: { _count: 'desc' } }
      : { position: 'asc' };

  const effectiveTake = pageSize === 'all' ? undefined : pageSize;
  const effectiveSkip = pageSize === 'all' ? undefined : (page - 1) * pageSize;

  const [
    rawGroups,
    rawTotal,
    allCount,
    featuredCount,
    notFeaturedCount,
    withCollectionsCount,
    emptyCount,
  ] = await Promise.all([
    prisma.group.findMany({
      where,
      orderBy,
      skip: q ? undefined : effectiveSkip,
      take: q ? undefined : effectiveTake,
      include: {
        parent: { select: { name: true, slug: true } },
        _count: { select: { collections: true, items: true, children: true } },
      },
    }),
    q ? Promise.resolve(0) : prisma.group.count({ where }),
    prisma.group.count(),
    prisma.group.count({ where: { featured: true } }),
    prisma.group.count({ where: { featured: false } }),
    prisma.group.count({
      where: {
        OR: [
          { collections: { some: {} } },
          { items: { some: {} } },
          { children: { some: {} } },
        ],
      },
    }),
    prisma.group.count({
      where: {
        AND: [
          { collections: { none: {} } },
          { items: { none: {} } },
          { children: { none: {} } },
        ],
      },
    }),
  ]);

  let groups = rawGroups;
  let total = rawTotal;

  if (q) {
    const matched = sortByRelevance(
      rawGroups.filter((g) => fuzzyMatchFields([g.name, g.description], q)),
      q,
      (g) => g.name,
    );
    total = matched.length;
    groups =
      effectiveSkip !== undefined && effectiveTake !== undefined
        ? matched.slice(effectiveSkip, effectiveSkip + effectiveTake)
        : matched;
  }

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
