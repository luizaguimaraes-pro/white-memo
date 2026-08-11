import { Prisma, type MediaType, type DatePrecision } from '@/generated/prisma';
import { prisma } from '@/lib/db';

/** Só conteúdo publicado chega ao visitante. Rascunho é assunto da curadoria. */
const PUBLICADO = { status: 'PUBLICADO' as const };

export async function getFeaturedCollections(limit = 6, slugs?: string[]) {
  return prisma.collection.findMany({
    where: slugs?.length ? { slug: { in: slugs }, ...PUBLICADO } : { featured: true, ...PUBLICADO },
    orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
    take: limit,
    include: { _count: { select: { items: true } } },
  });
}

export async function getGroupWithCollections(slug: string) {
  return prisma.group.findUnique({
    where: { slug },
    include: {
      collections: {
        where: PUBLICADO,
        orderBy: [{ position: 'asc' }, { referenceDate: 'desc' }],
        include: { _count: { select: { items: true } } },
      },
    },
  });
}

export async function getCollectionsOfGroup(groupSlug: string, limit = 6) {
  return prisma.collection.findMany({
    where: { group: { slug: groupSlug }, ...PUBLICADO },
    orderBy: [{ position: 'asc' }, { referenceDate: 'desc' }],
    take: limit,
    include: { _count: { select: { items: true } } },
  });
}

export async function getCollection(slug: string) {
  return prisma.collection.findUnique({
    where: { slug },
    include: {
      group: true,
      items: {
        where: { item: PUBLICADO },
        orderBy: [{ position: 'asc' }, { item: { dateStart: 'desc' } }],
        include: { item: { include: { files: { orderBy: { position: 'asc' }, take: 1 } } } },
      },
    },
  });
}

export async function getItem(slug: string) {
  return prisma.item.findUnique({
    where: { slug },
    include: {
      files: { orderBy: { position: 'asc' } },
      collections: { include: { collection: { include: { group: true } } } },
      people: { include: { person: true } },
      event: true,
      tags: { include: { tag: true } },
    },
  });
}

export async function getRecentItems(limit = 8) {
  return prisma.item.findMany({
    where: PUBLICADO,
    orderBy: { createdAt: 'desc' },
    take: limit,
    include: { files: { orderBy: { position: 'asc' }, take: 1 } },
  });
}

export async function getRelatedItems(itemId: string, collectionIds: string[], limit = 4) {
  if (collectionIds.length === 0) return [];
  return prisma.item.findMany({
    where: {
      id: { not: itemId },
      ...PUBLICADO,
      collections: { some: { collectionId: { in: collectionIds } } },
    },
    orderBy: { dateStart: 'desc' },
    take: limit,
    include: { files: { orderBy: { position: 'asc' }, take: 1 } },
  });
}

export interface SearchResult {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  type: MediaType;
  datePrecision: DatePrecision | null;
  dateStart: Date | null;
  dateEnd: Date | null;
  coverUrl: string | null;
  collectionSlug: string | null;
  collectionTitle: string | null;
  rank: number;
}

export interface SearchOptions {
  query: string;
  type?: MediaType | null;
  sort?: 'relevancia' | 'recentes' | 'antigos' | 'titulo';
  page?: number;
  perPage?: number;
}

/**
 * Busca do acervo.
 *
 * Três estratégias somadas, porque nenhuma sozinha cobre um acervo histórico:
 *
 *  1. `portuguese`  — stemming correto para quem digita com acento. Só esta
 *     configuração unifica plural e singular ("Resoluções"/"Resolução").
 *  2. `pt_unaccent` — casamento para quem digita sem acento, que é a maioria.
 *  3. trigrama por palavra — recupera erro de digitação ("mangabera") e o
 *     resíduo de plural/singular digitado sem acento, que o stemmer não pega.
 *
 * O limiar de similaridade entra como SET LOCAL para que o operador `<%` use
 * o índice GIN em vez de varrer a tabela.
 */
export async function searchItems(options: SearchOptions) {
  const { query, type = null, sort = 'relevancia', page = 1, perPage = 24 } = options;
  const term = query.trim();
  const offset = (page - 1) * perPage;

  if (!term) {
    const [items, total] = await Promise.all([
      prisma.item.findMany({
        where: { ...PUBLICADO, ...(type ? { type } : {}) },
        orderBy:
          sort === 'antigos'
            ? { dateStart: 'asc' }
            : sort === 'titulo'
              ? { title: 'asc' }
              : { dateStart: 'desc' },
        skip: offset,
        take: perPage,
        include: {
          files: { orderBy: { position: 'asc' }, take: 1 },
          collections: {
            take: 1,
            orderBy: { position: 'asc' },
            include: { collection: { select: { slug: true, title: true } } },
          },
        },
      }),
      prisma.item.count({ where: { ...PUBLICADO, ...(type ? { type } : {}) } }),
    ]);

    return {
      total,
      results: items.map<SearchResult>((item) => ({
        id: item.id,
        slug: item.slug,
        title: item.title,
        description: item.description,
        type: item.type,
        datePrecision: item.datePrecision,
        dateStart: item.dateStart,
        dateEnd: item.dateEnd,
        coverUrl: item.files[0]?.thumbnailUrl ?? item.files[0]?.url ?? null,
        collectionSlug: item.collections[0]?.collection.slug ?? null,
        collectionTitle: item.collections[0]?.collection.title ?? null,
        rank: 0,
      })),
    };
  }

  const typeFilter = type ? Prisma.sql`AND i."type"::text = ${type}` : Prisma.empty;
  const ordering =
    sort === 'recentes'
      ? Prisma.sql`ORDER BY i."dateStart" DESC NULLS LAST`
      : sort === 'antigos'
        ? Prisma.sql`ORDER BY i."dateStart" ASC NULLS LAST`
        : sort === 'titulo'
          ? Prisma.sql`ORDER BY i."title" ASC`
          : Prisma.sql`ORDER BY rank DESC, i."dateStart" DESC NULLS LAST`;

  const matches = Prisma.sql`
    i."searchVector" @@ websearch_to_tsquery('portuguese', ${term})
    OR i."searchVector" @@ websearch_to_tsquery('pt_unaccent', ${term})
    OR memo_unaccent(${term}) <% memo_unaccent(i."title")
  `;

  const [, rows, totals] = await prisma.$transaction([
    prisma.$executeRawUnsafe(`SET LOCAL pg_trgm.word_similarity_threshold = 0.45`),
    prisma.$queryRaw<SearchResult[]>`
      SELECT
        i."id", i."slug", i."title", i."description", i."type"::text AS type,
        i."datePrecision"::text AS "datePrecision", i."dateStart", i."dateEnd",
        COALESCE(f."thumbnailUrl", f."url") AS "coverUrl",
        c."slug"  AS "collectionSlug",
        c."title" AS "collectionTitle",
        GREATEST(
          ts_rank(i."searchVector", websearch_to_tsquery('portuguese', ${term})),
          ts_rank(i."searchVector", websearch_to_tsquery('pt_unaccent', ${term})),
          word_similarity(memo_unaccent(${term}), memo_unaccent(i."title")) * 0.5
        ) AS rank
      FROM "Item" i
      LEFT JOIN LATERAL (
        SELECT "url", "thumbnailUrl" FROM "MediaFile"
        WHERE "itemId" = i."id" ORDER BY "position" ASC LIMIT 1
      ) f ON TRUE
      LEFT JOIN LATERAL (
        SELECT c2."slug", c2."title"
        FROM "CollectionOnItem" ci
        JOIN "Collection" c2 ON c2."id" = ci."collectionId"
        WHERE ci."itemId" = i."id"
        ORDER BY ci."position" ASC
        LIMIT 1
      ) c ON TRUE
      WHERE i."status" = 'PUBLICADO' AND (${matches}) ${typeFilter}
      ${ordering}
      LIMIT ${perPage} OFFSET ${offset}
    `,
    prisma.$queryRaw<Array<{ total: bigint }>>`
      SELECT COUNT(*)::bigint AS total
      FROM "Item" i
      WHERE i."status" = 'PUBLICADO' AND (${matches}) ${typeFilter}
    `,
  ]);

  return { total: Number(totals[0]?.total ?? 0), results: rows };
}

/** Contagem por tipo, para os filtros da página de busca. */
export async function countByType() {
  const rows = await prisma.item.groupBy({
    by: ['type'],
    where: PUBLICADO,
    _count: { _all: true },
  });
  return Object.fromEntries(rows.map((row) => [row.type, row._count._all])) as Record<MediaType, number>;
}
