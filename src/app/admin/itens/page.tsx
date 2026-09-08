import { prisma } from '@/lib/db';
import { PublishStatus, MediaType, type Prisma } from '@/generated/prisma';
import { getTenantVocabulary } from '@/lib/brand/tenant';
import { itemsOfArchive } from '@/lib/brand/vocabulary';
import { ItemsClient, type ItemStats } from './client';

export async function generateMetadata() {
  const vocabulary = await getTenantVocabulary();
  return { title: `${itemsOfArchive(vocabulary)} | Curadoria White Memo` };
}

interface PageProps {
  readonly searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function ItemsPage({ searchParams }: PageProps): Promise<React.JSX.Element> {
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

  const rawType = getString(rawParams.type);
  const typeParam = (
    Object.values(MediaType).includes(rawType as MediaType) ? rawType : ''
  ) as MediaType | '';

  const collectionId = getString(rawParams.collectionId);
  const groupId = getString(rawParams.groupId);
  const sort = getString(rawParams.sort) || 'recentes';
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
  const where: Prisma.ItemWhereInput = {};

  if (statusParam) {
    where.status = statusParam;
  }

  if (typeParam) {
    where.type = typeParam;
  }

  if (collectionId || groupId) {
    where.collections = {
      some: {
        ...(collectionId ? { collectionId } : {}),
        ...(groupId ? { collection: { groupId } } : {}),
      },
    };
  }

  if (q) {
    where.OR = [
      { title: { contains: q, mode: 'insensitive' } },
      { description: { contains: q, mode: 'insensitive' } },
    ];
  }

  // Montagem da ordenação Prisma `orderBy`
  let orderBy: Prisma.ItemOrderByWithRelationInput = { updatedAt: 'desc' };
  if (sort === 'antigos') {
    orderBy = { updatedAt: 'asc' };
  } else if (sort === 'az') {
    orderBy = { title: 'asc' };
  } else if (sort === 'za') {
    orderBy = { title: 'desc' };
  }

  const effectiveTake = pageSize === 'all' ? undefined : pageSize;
  const effectiveSkip = pageSize === 'all' ? undefined : (page - 1) * pageSize;

  // Consultas paralelas otimizadas
  const [
    items,
    total,
    allCount,
    statusGroupCounts,
    collections,
    groups,
  ] = await Promise.all([
    prisma.item.findMany({
      where,
      orderBy,
      skip: effectiveSkip,
      take: effectiveTake,
      include: {
        collections: {
          take: 1,
          orderBy: { position: 'asc' },
          include: {
            collection: {
              select: {
                id: true,
                title: true,
                groupId: true,
                group: { select: { id: true, name: true } },
              },
            },
          },
        },
        files: {
          take: 1,
          orderBy: { position: 'asc' },
          select: { thumbnailUrl: true, url: true, mimeType: true },
        },
      },
    }),
    prisma.item.count({ where }),
    prisma.item.count(),
    prisma.item.groupBy({ by: ['status'], _count: { _all: true } }),
    prisma.collection.findMany({
      select: { id: true, title: true, groupId: true },
      orderBy: { title: 'asc' },
    }),
    prisma.group.findMany({
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  const countOf = (val: PublishStatus): number =>
    statusGroupCounts.find((row) => row.status === val)?._count._all ?? 0;

  const stats: ItemStats = {
    all: allCount,
    rascunho: countOf(PublishStatus.RASCUNHO),
    emRevisao: countOf(PublishStatus.EM_REVISAO),
    aprovado: countOf(PublishStatus.APROVADO),
    publicado: countOf(PublishStatus.PUBLICADO),
    arquivado: countOf(PublishStatus.ARQUIVADO),
  };

  return (
    <ItemsClient
      initialItems={items}
      total={total}
      currentPage={page}
      pageSize={pageSize}
      currentStatus={statusParam}
      currentType={typeParam}
      currentCollectionId={collectionId}
      currentGroupId={groupId}
      currentSort={sort}
      currentQuery={q}
      currentViewMode={modo}
      stats={stats}
      collections={collections}
      groups={groups}
      vocabulary={vocabulary}
    />
  );
}
