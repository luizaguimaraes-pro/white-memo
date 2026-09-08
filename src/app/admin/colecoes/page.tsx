import { prisma } from '@/lib/db';
import { PublishStatus, CollectionKind, type Prisma } from '@/generated/prisma';
import { getTenantVocabulary } from '@/lib/brand/tenant';
import { CollectionsClient, type CollectionStats } from './client';

export async function generateMetadata() {
  const vocabulary = await getTenantVocabulary();
  return { title: `${vocabulary.collection.many} | Curadoria White Memo` };
}

interface PageProps {
  readonly searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function CollectionsPage({ searchParams }: PageProps): Promise<React.JSX.Element> {
  const vocabulary = await getTenantVocabulary();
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

  const groupId = getString(rawParams.groupId);
  const featured = getString(rawParams.featured);
  const rawKind = getString(rawParams.kind);
  const kindParam = (
    Object.values(CollectionKind).includes(rawKind as CollectionKind) ? rawKind : ''
  ) as CollectionKind | '';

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
  const where: Prisma.CollectionWhereInput = {};

  if (statusParam) {
    where.status = statusParam;
  }

  if (groupId) {
    where.groupId = groupId;
  }

  if (featured === 'true') {
    where.featured = true;
  } else if (featured === 'false') {
    where.featured = false;
  }

  if (kindParam) {
    where.kind = kindParam;
  }

  if (q) {
    where.OR = [
      { title: { contains: q, mode: 'insensitive' } },
      { description: { contains: q, mode: 'insensitive' } },
      { group: { name: { contains: q, mode: 'insensitive' } } },
    ];
  }

  // Ordenação Prisma `orderBy`
  let orderBy: Prisma.CollectionOrderByWithRelationInput | Prisma.CollectionOrderByWithRelationInput[] = [
    { group: { position: 'asc' } },
    { position: 'asc' },
  ];

  if (sort === 'recentes') {
    orderBy = { updatedAt: 'desc' };
  } else if (sort === 'antigos') {
    orderBy = { updatedAt: 'asc' };
  } else if (sort === 'az') {
    orderBy = { title: 'asc' };
  } else if (sort === 'za') {
    orderBy = { title: 'desc' };
  } else if (sort === 'itens') {
    orderBy = { items: { _count: 'desc' } };
  }

  const effectiveTake = pageSize === 'all' ? undefined : pageSize;
  const effectiveSkip = pageSize === 'all' ? undefined : (page - 1) * pageSize;

  // Consultas paralelas otimizadas
  const [
    collections,
    total,
    allCount,
    statusGroupCounts,
    groups,
  ] = await Promise.all([
    prisma.collection.findMany({
      where,
      orderBy,
      skip: effectiveSkip,
      take: effectiveTake,
      include: {
        group: { select: { id: true, name: true } },
        _count: { select: { items: true } },
      },
    }),
    prisma.collection.count({ where }),
    prisma.collection.count(),
    prisma.collection.groupBy({ by: ['status'], _count: { _all: true } }),
    prisma.group.findMany({
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  const countOf = (val: PublishStatus): number =>
    statusGroupCounts.find((row) => row.status === val)?._count._all ?? 0;

  const stats: CollectionStats = {
    all: allCount,
    rascunho: countOf(PublishStatus.RASCUNHO),
    emRevisao: countOf(PublishStatus.EM_REVISAO),
    aprovado: countOf(PublishStatus.APROVADO),
    publicado: countOf(PublishStatus.PUBLICADO),
    arquivado: countOf(PublishStatus.ARQUIVADO),
  };

  return (
    <CollectionsClient
      initialCollections={collections}
      total={total}
      currentPage={page}
      pageSize={pageSize}
      currentStatus={statusParam}
      currentGroupId={groupId}
      currentFeatured={featured}
      currentKind={kindParam}
      currentSort={sort}
      currentQuery={q}
      currentViewMode={modo}
      stats={stats}
      groups={groups}
      vocabulary={vocabulary}
    />
  );
}
