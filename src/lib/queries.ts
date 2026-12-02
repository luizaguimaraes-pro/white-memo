import {
  Prisma,
  PublishStatus,
  CollectionKind,
  type MediaType,
  type DatePrecision,
} from '@/generated/prisma';
import { prisma } from '@/lib/db';
import { logger } from '@/lib/logger';
import type { NavItem } from '@/lib/brand/contract';
import { getItemCoverUrl } from '@/lib/acervo';
import { getPortalCustomConfig } from '@/lib/brand/portal-config';

/** Só conteúdo publicado chega ao visitante. Rascunho é assunto da curadoria. */
const PUBLICADO = { status: PublishStatus.PUBLICADO } as const;

/**
 * Coleção que aparece nas vitrines.
 *
 * A de personalidade fica de fora: ela existe para reunir o acervo de uma
 * pessoa e se chega a ela pelo verbete. Numa listagem geral, trinta coleções de
 * nomes próprios afogam a taxonomia que o visitante veio procurar.
 */
const LISTAVEL = { ...PUBLICADO, kind: CollectionKind.PADRAO } as const;

export async function getFeaturedCollections(limit = 6, slugs?: string[]) {
  if (slugs?.length) {
    return prisma.collection.findMany({
      where: { slug: { in: slugs }, ...PUBLICADO },
      orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
      take: limit,
      include: { _count: { select: { items: true } } },
    });
  }

  const featured = await prisma.collection.findMany({
    where: { featured: true, ...LISTAVEL },
    orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
    take: limit,
    include: { _count: { select: { items: true } } },
  });

  if (featured.length > 0 && featured.length < limit) {
    const remaining = limit - featured.length;
    const featuredIds = featured.map((c) => c.id).filter(Boolean);
    const fallback = await prisma.collection.findMany({
      where: {
        ...(featuredIds.length ? { id: { notIn: featuredIds } } : {}),
        ...LISTAVEL,
      },
      orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
      take: remaining,
      include: { _count: { select: { items: true } } },
    });
    return [...featured, ...fallback];
  }

  return featured;
}

export async function getFeaturedPeople(limit = 12) {
  const [people, portalConfig] = await Promise.all([
    prisma.person.findMany({
      where: { featured: true, ...PUBLICADO },
      orderBy: { name: 'asc' },
      take: limit,
      include: { _count: { select: { items: true } } },
    }),
    getPortalCustomConfig(),
  ]);

  const customOrder = portalConfig.featuredPeopleOrder ?? [];
  if (customOrder.length === 0) return people;

  return people.sort((a, b) => {
    const idxA = customOrder.indexOf(a.slug);
    const idxB = customOrder.indexOf(b.slug);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return a.name.localeCompare(b.name);
  });
}

export async function getPublishedPeople(limit = 100) {
  return prisma.person.findMany({
    where: PUBLICADO,
    orderBy: [{ featured: 'desc' }, { name: 'asc' }],
    take: limit,
    include: { _count: { select: { items: true } } },
  });
}

export interface GetPeopleForGridOptions {
  roleTitles?: string[];
  slugs?: string[];
  order?: 'mandate' | 'name' | 'manual';
  limit?: number;
}

/**
 * Consulta personalidades para a grade da home / páginas customizadas.
 *
 * Filtra sempre por PUBLICADO. Suporta filtragem por título de cargo (PersonRole)
 * ou lista curada de slugs, com ordenação por mandato (cronológico), nome ou manual.
 */
export async function getPeopleForGrid(opts: GetPeopleForGridOptions = {}) {
  const hasSlugs = Boolean(opts.slugs && opts.slugs.length > 0);
  const hasRoles = Boolean(opts.roleTitles && opts.roleTitles.length > 0);

  // O bloco Grade de Pessoas só exibe as personalidades explicitamente selecionadas
  // ou filtradas por cargo. Se nenhum slug ou cargo for especificado, não lista aleatoriamente.
  if (!hasSlugs && !hasRoles) {
    return [];
  }

  const where: Prisma.PersonWhereInput = {
    ...PUBLICADO,
  };

  if (opts.slugs && opts.slugs.length > 0) {
    where.slug = { in: opts.slugs };
  } else if (opts.roleTitles && opts.roleTitles.length > 0) {
    where.roles = {
      some: {
        title: { in: opts.roleTitles },
      },
    };
  }

  const people = await prisma.person.findMany({
    where,
    include: {
      roles: {
        orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
      },
      _count: {
        select: { items: true },
      },
    },
    take: opts.limit ?? 100,
  });

  if (opts.order === 'name') {
    return people.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }

  if (opts.order === 'manual' && opts.slugs && opts.slugs.length > 0) {
    const slugMap = new Map(opts.slugs.map((s, idx) => [s, idx]));
    return people.sort((a, b) => (slugMap.get(a.slug) ?? 999) - (slugMap.get(b.slug) ?? 999));
  }

  // Padrão ou 'mandate': ordenar por período do mandato / cargo
  return people.sort((a, b) => {
    const roleA =
      opts.roleTitles && opts.roleTitles.length > 0
        ? a.roles.find((r) => opts.roleTitles!.includes(r.title)) ?? a.roles[0]
        : a.roles[0];
    const roleB =
      opts.roleTitles && opts.roleTitles.length > 0
        ? b.roles.find((r) => opts.roleTitles!.includes(r.title)) ?? b.roles[0]
        : b.roles[0];

    const yearA = roleA?.period ? parseInt(roleA.period.match(/\d{4}/)?.[0] ?? '', 10) : NaN;
    const yearB = roleB?.period ? parseInt(roleB.period.match(/\d{4}/)?.[0] ?? '', 10) : NaN;

    if (!isNaN(yearA) && !isNaN(yearB) && yearA !== yearB) {
      return yearA - yearB;
    }

    if (roleA && roleB && roleA.position !== roleB.position) {
      return roleA.position - roleB.position;
    }

    return a.name.localeCompare(b.name, 'pt-BR');
  });
}

/**
 * Grupo com as coleções que o visitante vê.
 *
 * `LISTAVEL`, e não só `PUBLICADO`: a página do grupo é vitrine, e uma coleção
 * de personalidade publicada dentro dele apareceria aqui mesmo estando fora de
 * todas as outras listagens. Era a única vitrine que ainda escapava do filtro.
 */
export async function getGroupWithCollections(slug: string) {
  const group = await prisma.group.findUnique({
    where: { slug },
    include: {
      parent: true,
      children: {
        orderBy: { position: 'asc' },
        include: { _count: { select: { collections: true, collectionLinks: true, items: true, children: true } } },
      },
      collections: {
        where: LISTAVEL,
        orderBy: [{ position: 'asc' }, { referenceDate: 'desc' }],
        include: { _count: { select: { items: true } } },
      },
      collectionLinks: {
        where: { collection: LISTAVEL },
        orderBy: { position: 'asc' },
        include: {
          collection: {
            include: { _count: { select: { items: true } } },
          },
        },
      },
    },
  });

  if (!group) return null;

  if (group.collectionLinks.length > 0) {
    const linkedMap = new Map(
      group.collectionLinks.map((cl) => [
        cl.collection.id,
        { ...cl.collection, position: cl.position },
      ]),
    );
    for (const c of group.collections) {
      if (!linkedMap.has(c.id)) {
        linkedMap.set(c.id, c);
      }
    }
    group.collections = Array.from(linkedMap.values()).sort(
      (a, b) => a.position - b.position || a.createdAt.getTime() - b.createdAt.getTime() || a.id.localeCompare(b.id),
    );
  }

  return group;
}

export async function getGroupWithPaginatedCollections(
  slug: string,
  options: { page?: number; perPage?: number; query?: string } = {},
) {
  const { page = 1, perPage = 24, query } = options;
  const skip = (page - 1) * perPage;
  const q = query?.trim();

  const group = await prisma.group.findUnique({
    where: { slug },
    include: {
      parent: true,
    },
  });

  if (!group) return null;

  const childWhere: Prisma.GroupWhereInput = {
    parentId: group.id,
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { description: { contains: q, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const collectionWhere: Prisma.CollectionWhereInput = {
    OR: [
      { groupId: group.id },
      { groupLinks: { some: { groupId: group.id } } },
    ],
    ...LISTAVEL,
    ...(q
      ? {
          AND: [
            {
              OR: [
                { title: { contains: q, mode: 'insensitive' } },
                { description: { contains: q, mode: 'insensitive' } },
              ],
            },
          ],
        }
      : {}),
  };

  const directItemWhere: Prisma.GroupOnItemWhereInput = {
    groupId: group.id,
    item: {
      ...PUBLICADO,
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: 'insensitive' } },
              { description: { contains: q, mode: 'insensitive' } },
            ],
          }
        : {}),
    },
  };

  const [rawChildren, rawCollections, totalCollections, directGroupItems, totalDirectItems] = await Promise.all([
    prisma.group.findMany({
      where: childWhere,
      orderBy: { position: 'asc' },
      include: {
        _count: {
          select: {
            collections: true,
            collectionLinks: true,
            items: true,
            children: true,
          },
        },
      },
    }),
    prisma.collection.findMany({
      where: collectionWhere,
      orderBy: [{ position: 'asc' }, { referenceDate: 'desc' }],
      include: {
        _count: { select: { items: true } },
        groupLinks: {
          where: { groupId: group.id },
          select: { position: true },
        },
        items: {
          where: { item: PUBLICADO },
          take: 1,
          include: { item: { include: { files: { orderBy: { position: 'asc' } } } } },
        },
      },
    }),
    prisma.collection.count({
      where: collectionWhere,
    }),
    prisma.groupOnItem.findMany({
      where: directItemWhere,
      orderBy: [{ position: 'asc' }, { item: { createdAt: 'asc' } }, { itemId: 'asc' }],
      skip,
      take: perPage,
      include: {
        item: {
          include: {
            files: {
              orderBy: { position: 'asc' },
            },
          },
        },
      },
    }),
    prisma.groupOnItem.count({
      where: directItemWhere,
    }),
  ]);

  const children = rawChildren.map((child) => ({
    ...child,
    _count: {
      ...child._count,
      collections: Math.max(child._count.collections, child._count.collectionLinks),
    },
  }));

  const collections = rawCollections
    .map((c) => ({
      ...c,
      position: c.groupLinks[0]?.position ?? c.position,
    }))
    .sort((a, b) => a.position - b.position || a.createdAt.getTime() - b.createdAt.getTime() || a.id.localeCompare(b.id))
    .slice(skip, skip + perPage);

  const directItems = directGroupItems.map((gi) => ({ ...gi.item, position: gi.position }));
  const total = children.length + totalCollections + totalDirectItems;

  return {
    group,
    children,
    collections,
    directItems,
    totalDirectItems,
    total,
    pages: Math.ceil(total / perPage),
  };
}

export async function getCollectionsOfGroup(groupSlug: string, limit = 6) {
  const rows = await prisma.collection.findMany({
    where: {
      OR: [
        { group: { slug: groupSlug } },
        { groupLinks: { some: { group: { slug: groupSlug } } } },
      ],
      ...LISTAVEL,
    },
    orderBy: [{ position: 'asc' }, { referenceDate: 'desc' }],
    include: {
      _count: { select: { items: true } },
      groupLinks: {
        where: { group: { slug: groupSlug } },
        select: { position: true },
      },
      items: {
        where: { item: PUBLICADO },
        take: 1,
        include: { item: { include: { files: { orderBy: { position: 'asc' } } } } },
      },
    },
  });

  return rows
    .map((c) => ({
      ...c,
      position: c.groupLinks[0]?.position ?? c.position,
    }))
    .sort((a, b) => a.position - b.position)
    .slice(0, limit);
}

/**
 * Coleções de um grupo, cada uma já com os primeiros itens.
 *
 * Serve às faixas da home (uma linha por coleção). Uma consulta só: o padrão
 * "busca coleções e depois um `findMany` por coleção" multiplica ida ao banco
 * por linha renderizada e é o que derruba o tempo de resposta da home.
 */
export async function getGroupCollectionsWithItems(
  groupSlug: string,
  limitCollections = 6,
  limitItems = 12,
) {
  const rows = await prisma.collection.findMany({
    where: {
      OR: [
        { group: { slug: groupSlug } },
        { groupLinks: { some: { group: { slug: groupSlug } } } },
      ],
      ...LISTAVEL,
    },
    orderBy: [{ position: 'asc' }, { referenceDate: 'desc' }],
    include: {
      groupLinks: {
        where: { group: { slug: groupSlug } },
        select: { position: true },
      },
      items: {
        where: { item: PUBLICADO },
        orderBy: [{ position: 'asc' }, { item: { dateStart: 'desc' } }, { item: { createdAt: 'asc' } }, { itemId: 'asc' }],
        take: limitItems,
        include: { item: { include: { files: { orderBy: { position: 'asc' } } } } },
      },
    },
  });

  return rows
    .map((c) => ({
      ...c,
      position: c.groupLinks[0]?.position ?? c.position,
    }))
    .sort((a, b) => a.position - b.position)
    .slice(0, limitCollections);
}

export async function getCollection(slug: string) {
  const collection = await prisma.collection.findUnique({
    where: { slug },
    include: {
      group: true,
      // Só as personalidades já publicadas. Uma pessoa em rascunho ainda não
      // tem verbete conferido, e citá-la aqui publica o nome dela pela porta
      // dos fundos — sem ninguém ter aprovado a ficha.
      people: {
        where: { person: PUBLICADO },
        orderBy: { person: { name: 'asc' } },
        include: { person: { select: { slug: true, name: true, role: true, coverUrl: true } } },
      },
      items: {
        where: { item: PUBLICADO },
        orderBy: [{ position: 'asc' }, { item: { dateStart: 'desc' } }, { item: { createdAt: 'asc' } }, { itemId: 'asc' }],
        include: { item: { include: { files: { orderBy: { position: 'asc' } } } } },
      },
    },
  });

  if (!collection || (collection.status && collection.status !== PublishStatus.PUBLICADO)) {
    return null;
  }

  return collection;
}

export interface CollectionSearchOptions {
  query?: string;
  type?: MediaType | null;
  sort?: 'padrao' | 'recentes' | 'antigos' | 'titulo';
  page?: number;
  perPage?: number;
}

/**
 * Consulta de coleção com paginação, filtros de tipo e busca textual por item.
 *
 * Utilizado para coleções com dezenas ou centenas de registros fotográficos/documentais,
 * otimizando I/O de banco e tempo de renderização do DOM.
 */
export async function getCollectionWithPaginatedItems(
  slug: string,
  options: CollectionSearchOptions = {}
) {
  const { query, type = null, sort = 'padrao', page = 1, perPage = 24 } = options;
  const term = query?.trim() ?? '';
  const offset = Math.max(0, (page - 1) * perPage);

  const collection = await prisma.collection.findUnique({
    where: { slug },
    include: {
      group: true,
      groupLinks: {
        include: { group: true },
      },
      people: {
        where: { person: PUBLICADO },
        orderBy: { person: { name: 'asc' } },
        include: { person: { select: { slug: true, name: true, role: true, coverUrl: true } } },
      },
    },
  });

  if (!collection || (collection.status && collection.status !== PublishStatus.PUBLICADO)) {
    return null;
  }

  const itemWhere: Prisma.ItemWhereInput = {
    ...PUBLICADO,
    ...(type ? { type } : {}),
    ...(term
      ? {
          OR: [
            { title: { contains: term, mode: 'insensitive' } },
            { description: { contains: term, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const whereCondition: Prisma.CollectionOnItemWhereInput = {
    collectionId: collection.id,
    item: itemWhere,
  };

  const orderByCondition: Prisma.CollectionOnItemOrderByWithRelationInput[] =
    sort === 'recentes'
      ? [{ item: { dateStart: 'desc' } }, { position: 'asc' }, { item: { createdAt: 'asc' } }, { itemId: 'asc' }]
      : sort === 'antigos'
        ? [{ item: { dateStart: 'asc' } }, { position: 'asc' }, { item: { createdAt: 'asc' } }, { itemId: 'asc' }]
        : sort === 'titulo'
          ? [{ item: { title: 'asc' } }, { itemId: 'asc' }]
          : [{ position: 'asc' }, { item: { dateStart: 'desc' } }, { item: { createdAt: 'asc' } }, { itemId: 'asc' }];

  const [items, total, countsByType] = await Promise.all([
    prisma.collectionOnItem.findMany({
      where: whereCondition,
      orderBy: orderByCondition,
      skip: offset,
      take: perPage,
      include: {
        item: {
          include: {
            files: { orderBy: { position: 'asc' } },
          },
        },
      },
    }),
    prisma.collectionOnItem.count({ where: whereCondition }),
    prisma.item.groupBy({
      by: ['type'],
      where: {
        ...PUBLICADO,
        collections: { some: { collectionId: collection.id } },
      },
      _count: true,
    }),
  ]);

  const typeCounts = Object.fromEntries(
    countsByType.map((c) => [c.type, typeof c._count === 'number' ? c._count : (c._count as { _all?: number })?._all ?? 0])
  ) as Record<MediaType, number>;

  return {
    collection,
    items,
    total,
    page,
    perPage,
    pages: Math.max(1, Math.ceil(total / perPage)),
    typeCounts,
  };
}

/**
 * Retorna todos os itens publicados e respectivos arquivos de uma coleção
 * para alimentar o modal de Download em Massa (.zip).
 */
export async function getCollectionDownloadableItems(collectionId: string) {
  if (!prisma.collectionOnItem?.findMany) return [];
  const rows = await prisma.collectionOnItem.findMany({
    where: {
      collectionId,
      item: PUBLICADO,
    },
    orderBy: [{ position: 'asc' }, { item: { dateStart: 'desc' } }, { item: { createdAt: 'asc' } }, { itemId: 'asc' }],
    include: {
      item: {
        include: {
          files: { orderBy: { position: 'asc' } },
        },
      },
    },
  });

  return rows.map(({ item }) => ({
    id: item.id,
    title: item.title,
    type: item.type,
    coverUrl: getItemCoverUrl(item),
    files: item.files.map((f) => ({
      id: f.id,
      url: f.url,
      fileName: f.fileName,
      originalName: f.originalName,
      thumbnailUrl: f.thumbnailUrl,
      caption: f.caption,
      mimeType: f.mimeType,
    })),
  }));
}

/**
 * Retorna todas as coleções publicadas (e itens diretos) de um agrupamento
 * com seus arquivos para alimentar o modal de Download em Massa (.zip).
 */
export async function getGroupDownloadableCollections(groupId: string, groupName: string) {
  const [collections, directGroupItems] = await Promise.all([
    prisma.collection.findMany({
      where: {
        OR: [{ groupId }, { groupLinks: { some: { groupId } } }],
        ...LISTAVEL,
      },
      orderBy: [{ position: 'asc' }, { referenceDate: 'desc' }],
      include: {
        groupLinks: {
          where: { groupId },
          select: { position: true },
        },
        items: {
          where: { item: PUBLICADO },
          orderBy: [{ position: 'asc' }, { item: { dateStart: 'desc' } }, { item: { createdAt: 'asc' } }, { itemId: 'asc' }],
          include: {
            item: {
              include: {
                files: { orderBy: { position: 'asc' } },
              },
            },
          },
        },
      },
    }),
    prisma.groupOnItem.findMany({
      where: {
        groupId,
        item: PUBLICADO,
      },
      orderBy: [{ position: 'asc' }, { item: { createdAt: 'asc' } }, { itemId: 'asc' }],
      include: {
        item: {
          include: {
            files: { orderBy: { position: 'asc' } },
          },
        },
      },
    }),
  ]);

  const sortedCollections = collections
    .map((c) => ({
      ...c,
      position: c.groupLinks[0]?.position ?? c.position,
    }))
    .sort((a, b) => a.position - b.position)
    .map((c) => ({
      id: c.id,
      title: c.title,
      coverUrl: c.coverUrl,
      items: c.items.map(({ item }) => ({
        id: item.id,
        title: item.title,
        type: item.type,
        coverUrl: getItemCoverUrl(item),
        files: item.files.map((f) => ({
          id: f.id,
          url: f.url,
          fileName: f.fileName,
          originalName: f.originalName,
          thumbnailUrl: f.thumbnailUrl,
          caption: f.caption,
          mimeType: f.mimeType,
        })),
      })),
    }));

  if (directGroupItems.length > 0) {
    sortedCollections.push({
      id: `direct-${groupId}`,
      title: `${groupName} (Itens avulsos)`,
      coverUrl: null,
      items: directGroupItems.map(({ item }) => ({
        id: item.id,
        title: item.title,
        type: item.type,
        coverUrl: getItemCoverUrl(item),
        files: item.files.map((f) => ({
          id: f.id,
          url: f.url,
          fileName: f.fileName,
          originalName: f.originalName,
          thumbnailUrl: f.thumbnailUrl,
          caption: f.caption,
          mimeType: f.mimeType,
        })),
      })),
    });
  }

  return sortedCollections;
}

export interface PersonQueryOptions {
  itemsPage?: number;
  itemsPerPage?: number;
}

/**
 * Verbete público de uma personalidade.
 *
 * Reúne as três pontas que apontam para a mesma pessoa: o álbum curado, os
 * itens em que ela aparece e as coleções que se referem a ela. É a consulta
 * "ver tudo sobre esta pessoa" que o comentário do modelo `Person` já
 * nomeava — e é o que torna `kind: PERSONALIDADE` navegável, em vez de
 * esconder a coleção sem dar caminho nenhum até ela.
 *
 * Permite paginar a consulta de `items` vinculados à personalidade para evitar
 * carregar dezenas ou centenas de registros de uma só vez na memória e no DOM.
 */
export async function getPerson(slug: string, options?: PersonQueryOptions) {
  const itemsPage = options?.itemsPage ?? 1;
  const itemsPerPage = options?.itemsPerPage;
  const skip = itemsPerPage ? Math.max(0, (itemsPage - 1) * itemsPerPage) : undefined;
  const take = itemsPerPage ? itemsPerPage : undefined;

  const includeConfig = {
    _count: {
      select: {
        items: { where: { item: PUBLICADO } },
      },
    },
    albumImages: {
      where: {
        AND: [
          { NOT: { caption: { contains: 'custom_cover' } } },
          { NOT: { url: { endsWith: '.pdf' } } },
        ],
      },
      orderBy: { position: 'asc' as const },
    },
    roles: { orderBy: { position: 'asc' as const } },
    items: {
      where: { item: PUBLICADO },
      orderBy: [{ item: { dateStart: 'desc' as const } }, { item: { createdAt: 'desc' as const } }],
      ...(skip !== undefined ? { skip } : {}),
      ...(take !== undefined ? { take } : {}),
      include: { item: { include: { files: { orderBy: { position: 'asc' as const } } } } },
    },
    collections: {
      where: { collection: PUBLICADO },
      include: {
        collection: {
          include: {
            _count: { select: { items: true } },
            items: {
              where: { item: PUBLICADO },
              take: 1,
              include: { item: { include: { files: { orderBy: { position: 'asc' as const } } } } },
            },
          },
        },
      },
    },
  };

  const bySlug = await prisma.person.findUnique({
    where: { slug },
    include: includeConfig,
  });

  if (bySlug) {
    return bySlug.status && bySlug.status !== PublishStatus.PUBLICADO ? null : bySlug;
  }

  const byId = await prisma.person.findUnique({
    where: { id: slug },
    include: includeConfig,
  });

  if (!byId || (byId.status && byId.status !== PublishStatus.PUBLICADO)) {
    return null;
  }

  return byId;
}

export async function getItem(slug: string) {
  const item = await prisma.item.findUnique({
    where: { slug },
    include: {
      files: { orderBy: { position: 'asc' } },
      collections: {
        where: { collection: PUBLICADO },
        include: { collection: { include: { group: true } } },
      },
      groups: { include: { group: true } },
      people: {
        where: { person: PUBLICADO },
        include: { person: true },
      },
      event: true,
      tags: { include: { tag: true } },
    },
  });

  if (!item || (item.status && item.status !== PublishStatus.PUBLICADO)) {
    return null;
  }

  return item;
}

/**
 * Últimas entradas no acervo público.
 *
 * Ordena por `publishedAt`, e não por `createdAt`: o que interessa ao
 * visitante é quando o item ficou visível, não quando o curador começou a
 * ficha. Um item catalogado em janeiro e publicado em agosto é novidade de
 * agosto — por `createdAt` ele nasceria velho e nunca apareceria aqui.
 *
 * É também o que faz o índice `[status, publishedAt]` servir para alguma coisa.
 * O `createdAt` fica como desempate para as linhas anteriores a este campo.
 */
export async function getRecentItems(limit = 8) {
  return prisma.item.findMany({
    where: PUBLICADO,
    orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
    take: limit,
    include: { files: { orderBy: { position: 'asc' } } },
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
    include: { files: { orderBy: { position: 'asc' } } },
  });
}

export interface PageMatchSnippet {
  readonly mediaFileId: string;
  readonly pageNumber: number;
  readonly snippet: string;
}

export interface SearchResult {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  type: MediaType;
  files?: Array<{ url: string; mimeType?: string | null; fileName?: string | null; thumbnailUrl?: string | null }>;
  datePrecision: DatePrecision | null;
  dateStart: Date | null;
  dateEnd: Date | null;
  coverUrl: string | null;
  collectionSlug: string | null;
  collectionTitle: string | null;
  rank: number;
  pageMatches?: PageMatchSnippet[];
}

export interface SearchOptions {
  query?: string;
  type?: MediaType | null;
  sort?: 'relevancia' | 'recentes' | 'antigos' | 'titulo';
  page?: number;
  perPage?: number;
}

/**
 * Busca do acervo com suporte a metadados e texto atômico de páginas (OCR).
 *
 * Estratégia de busca combinada:
 *  1. `portuguese`  — stemming correto para quem digita com acento.
 *  2. `pt_unaccent` — casamento para quem digita sem acento.
 *  3. trigrama por palavra — similaridade no título.
 *  4. OCR atômico (MediaPage) — busca no corpo de documentos escaneados e PDFs com snippets.
 */
export async function searchItems(options: SearchOptions) {
  const { query = '', type = null, sort = 'relevancia', page = 1, perPage = 24 } = options;
  const term = (query ?? '').trim();
  const offset = (page - 1) * perPage;

  if (term) {
    // Registra a busca de forma assíncrona para não travar a resposta
    prisma.searchLog
      .create({ data: { term: term.toLowerCase() } })
      .catch((err) => logger.warn({ err, term }, '[Queries] Falha não impeditiva ao registrar searchLog'));
  }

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
          files: { orderBy: { position: 'asc' } },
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
        files: item.files,
        datePrecision: item.datePrecision,
        dateStart: item.dateStart,
        dateEnd: item.dateEnd,
        coverUrl: getItemCoverUrl(item) ?? null,
        collectionSlug: item.collections[0]?.collection.slug ?? null,
        collectionTitle: item.collections[0]?.collection.title ?? null,
        rank: 0,
      })),
    };
  }

  const ordering =
    sort === 'recentes'
      ? Prisma.sql`ORDER BY i."dateStart" DESC NULLS LAST`
      : sort === 'antigos'
        ? Prisma.sql`ORDER BY i."dateStart" ASC NULLS LAST`
        : sort === 'titulo'
          ? Prisma.sql`ORDER BY i."title" ASC`
          : Prisma.sql`ORDER BY rank DESC, i."dateStart" DESC NULLS LAST`;

  const typeFilter = type ? Prisma.sql`AND i."type"::text = ${type}` : Prisma.empty;

  const searchQuery = Prisma.sql`
    SELECT
      i."id", i."slug", i."title", i."description", i."type"::text AS type,
      i."datePrecision"::text AS "datePrecision", i."dateStart", i."dateEnd",
      COALESCE(f."thumbnailUrl", f."url") AS "coverUrl",
      c."slug"  AS "collectionSlug",
      c."title" AS "collectionTitle",
      fl."files" AS "files",
      pm."pageMatches" AS "pageMatches",
      GREATEST(
        ts_rank(i."searchVector", websearch_to_tsquery('portuguese', ${term})) * 1.5,
        ts_rank(i."searchVector", websearch_to_tsquery('pt_unaccent', ${term})) * 1.5,
        word_similarity(memo_unaccent(${term}), memo_unaccent(i."title")) * 0.5,
        COALESCE((
          SELECT MAX(ts_rank(mp."searchVector", websearch_to_tsquery('portuguese', ${term})))
          FROM "MediaPage" mp WHERE mp."itemId" = i."id"
        ), 0)
      ) AS rank
    FROM "Item" i
    LEFT JOIN LATERAL (
      SELECT "url", "thumbnailUrl" FROM "MediaFile"
      WHERE "itemId" = i."id"
      ORDER BY
        CASE WHEN "thumbnailUrl" IS NOT NULL AND "thumbnailUrl" != '' THEN 0
             WHEN "mimeType" LIKE 'image/%' THEN 1
             ELSE 2 END ASC,
        "position" ASC
      LIMIT 1
    ) f ON TRUE
    LEFT JOIN LATERAL (
      SELECT COALESCE(
        json_agg(
          json_build_object(
            'url', f2."url",
            'mimeType', f2."mimeType",
            'fileName', f2."fileName",
            'thumbnailUrl', f2."thumbnailUrl"
          )
        ),
        '[]'::json
      ) AS "files"
      FROM (
        SELECT f2."url", f2."mimeType", f2."fileName", f2."thumbnailUrl"
        FROM "MediaFile" f2
        WHERE f2."itemId" = i."id"
        ORDER BY f2."position" ASC
      ) f2
    ) fl ON TRUE
    LEFT JOIN LATERAL (
      SELECT c2."slug", c2."title"
      FROM "CollectionOnItem" ci
      JOIN "Collection" c2 ON c2."id" = ci."collectionId"
      WHERE ci."itemId" = i."id"
      ORDER BY ci."position" ASC
      LIMIT 1
    ) c ON TRUE
    LEFT JOIN LATERAL (
      SELECT COALESCE(
        json_agg(
          json_build_object(
            'mediaFileId', p."mediaFileId",
            'pageNumber', p."pageNumber",
            'snippet', ts_headline(
              'portuguese',
              p."extractedText",
              websearch_to_tsquery('portuguese', ${term}),
              'StartSel=<b>, StopSel=</b>, MaxWords=25, MinWords=10, ShortWord=3'
            )
          )
        ),
        '[]'::json
      ) AS "pageMatches"
      FROM (
        SELECT p2."mediaFileId", p2."pageNumber", p2."extractedText"
        FROM "MediaPage" p2
        WHERE p2."itemId" = i."id"
          AND p2."extractedText" IS NOT NULL
          AND (
            p2."searchVector" @@ websearch_to_tsquery('portuguese', ${term})
            OR p2."searchVector" @@ websearch_to_tsquery('pt_unaccent', ${term})
          )
        ORDER BY ts_rank(p2."searchVector", websearch_to_tsquery('portuguese', ${term})) DESC
        LIMIT 3
      ) p
    ) pm ON TRUE
    WHERE i."status" = 'PUBLICADO'
      AND (
        i."searchVector" @@ websearch_to_tsquery('portuguese', ${term})
        OR i."searchVector" @@ websearch_to_tsquery('pt_unaccent', ${term})
        OR memo_unaccent(${term}) <% memo_unaccent(i."title")
        OR EXISTS (
          SELECT 1 FROM "MediaPage" mp
          WHERE mp."itemId" = i."id"
            AND (
              mp."searchVector" @@ websearch_to_tsquery('portuguese', ${term})
              OR mp."searchVector" @@ websearch_to_tsquery('pt_unaccent', ${term})
            )
        )
      )
      ${typeFilter}
    ${ordering}
    LIMIT ${Prisma.raw(perPage.toString())} OFFSET ${Prisma.raw(offset.toString())}
  `;

  const countQuery = Prisma.sql`
    SELECT COUNT(*)::bigint AS total
    FROM "Item" i
    WHERE i."status" = 'PUBLICADO'
      AND (
        i."searchVector" @@ websearch_to_tsquery('portuguese', ${term})
        OR i."searchVector" @@ websearch_to_tsquery('pt_unaccent', ${term})
        OR memo_unaccent(${term}) <% memo_unaccent(i."title")
        OR EXISTS (
          SELECT 1 FROM "MediaPage" mp
          WHERE mp."itemId" = i."id"
            AND (
              mp."searchVector" @@ websearch_to_tsquery('portuguese', ${term})
              OR mp."searchVector" @@ websearch_to_tsquery('pt_unaccent', ${term})
            )
        )
      )
      ${typeFilter}
  `;

  const [, rows, totals] = await prisma.$transaction([
    prisma.$executeRawUnsafe(`SET LOCAL pg_trgm.word_similarity_threshold = 0.45`),
    prisma.$queryRaw<SearchResult[]>(searchQuery),
    prisma.$queryRaw<Array<{ total: bigint }>>(countQuery),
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

/**
 * Resolve os itens da barra de navegação pública de forma dinâmica com base no banco de dados.
 *
 * Cada Grupo publicado que possui coleções vira um item do menu.
 * Se o grupo tiver mais de uma coleção, as coleções aparecem como submenu dropdown.
 * Se houver personalidades publicadas, inclui o link correspondente.
 * Se o acervo estiver vazio, preserva o fallback para a busca.
 */
export async function getDynamicNavigation(): Promise<NavItem[]> {
  const [groups, standaloneCollections, publishedPeopleCount, pagesInNav] = await Promise.all([
    prisma.group.findMany({
      where: {
        collections: {
          some: LISTAVEL,
        },
      },
      orderBy: [{ position: 'asc' }, { name: 'asc' }],
      include: {
        collections: {
          where: LISTAVEL,
          orderBy: [{ position: 'asc' }, { referenceDate: 'desc' }],
          select: { slug: true, title: true },
        },
      },
    }),
    prisma.collection.findMany({
      where: {
        groupId: null,
        ...LISTAVEL,
      },
      orderBy: [{ position: 'asc' }, { referenceDate: 'desc' }],
      select: { slug: true, title: true },
    }),
    prisma.person.count({
      where: PUBLICADO,
    }),
    prisma.page.findMany({
      where: {
        status: PublishStatus.PUBLICADO,
        showInNav: true,
      },
      orderBy: [{ position: 'asc' }, { title: 'asc' }],
      select: { slug: true, title: true },
    }),
  ]);

  const nav: NavItem[] = [];

  // 1. Grupos com coleções (ex: 59º Congresso Nacional com submenu por dia)
  for (const g of groups) {
    const item: NavItem = {
      label: g.name,
      href: `/g/${g.slug}`,
    };

    if (g.collections.length > 1) {
      item.children = g.collections.map((c) => ({
        label: c.title,
        href: `/c/${c.slug}`,
      }));
    }

    nav.push(item);
  }

  // 2. Coleções avulsas (sem grupo)
  for (const c of standaloneCollections) {
    nav.push({
      label: c.title,
      href: `/c/${c.slug}`,
    });
  }

  // 3. Personalidades (se houver alguma publicada)
  if (publishedPeopleCount > 0) {
    nav.push({
      label: 'Personalidades',
      href: '/p',
    });
  }

  // 4. Páginas personalizadas que a curadoria marcou para exibir no menu
  for (const p of pagesInNav) {
    nav.push({
      label: p.title,
      href: `/${p.slug}`,
    });
  }

  // 5. Se não houver nenhum grupo, coleção ou página ainda, preserva links padrão para busca
  if (nav.length === 0) {
    nav.push({ label: 'Acervo', href: '/busca' });
  }

  return nav;
}

/**
 * Retorna coleções para a linha do tempo ordenadas cronologicamente por referenceDate.
 * Se groupSlug for fornecido, restringe ao grupo especificado.
 */
export async function getTimelineCollections(
  groupSlug?: string,
  order: 'asc' | 'desc' = 'asc',
) {
  const where: Prisma.CollectionWhereInput = {
    ...PUBLICADO,
    kind: CollectionKind.PADRAO,
    ...(groupSlug ? { group: { slug: groupSlug } } : {}),
  };

  return prisma.collection.findMany({
    where,
    orderBy: [
      { referenceDate: order },
      { position: 'asc' },
      { createdAt: order },
    ],
    include: {
      group: { select: { name: true, slug: true } },
      _count: { select: { items: true } },
    },
  });
}

