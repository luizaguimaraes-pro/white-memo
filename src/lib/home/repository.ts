import type { MediaType } from '@/generated/prisma';
import {
  getFeaturedCollections,
  getCollectionsOfGroup,
  getGroupCollectionsWithItems,
  getRecentItems,
  getTimelineCollections,
  getPeopleForGrid,
  type GetPeopleForGridOptions,
} from '@/lib/queries';
import { formatItemDate, getItemCoverUrl } from '@/lib/acervo';

/**
 * Porta de dados da home (inversão de dependência).
 *
 * As seções dependem desta interface, não do Prisma. Duas consequências
 * práticas: um cliente pode trocar a origem do acervo (outro banco, uma API
 * legada da instituição, um cache) sem tocar em nenhum componente; e a home
 * pode ser exercitada com um repositório de teste, sem banco.
 *
 * Os tipos abaixo são modelos de apresentação, não linhas de tabela: já vêm
 * com `itemCount` e `dateLabel` prontos. Formatação de data em componente é o
 * caminho conhecido para o mesmo campo aparecer em dois formatos na página.
 */
export interface CollectionSummary {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  eyebrow: string | null;
  coverUrl: string | null;
  itemCount: number;
}

export interface ItemSummary {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  type: MediaType;
  files?: Array<{ url: string; mimeType?: string | null; fileName?: string | null; thumbnailUrl: string | null }>;
  dateLabel: string | null;
  coverUrl: string | null;
}

/** Uma coleção do grupo com os primeiros itens — a faixa de `collection-rows`. */
export interface CollectionRow extends CollectionSummary {
  items: ItemSummary[];
}

export interface TimelineEvent {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  eyebrow: string | null;
  coverUrl: string | null;
  referenceDate: Date | null;
  year: number | null;
  dateLabel: string | null;
  itemCount: number;
  groupName?: string | null;
}

export interface PersonRoleSummary {
  id: string;
  title: string;
  period: string | null;
  color: string | null;
  position: number;
}

export interface PersonSummary {
  id: string;
  slug: string;
  name: string;
  biography: string | null;
  coverUrl: string | null;
  role: string | null;
  featured: boolean;
  itemCount: number;
  roles: PersonRoleSummary[];
}

export interface HomeRepository {
  featuredCollections(limit: number, slugs?: string[]): Promise<CollectionSummary[]>;
  collectionsOfGroup(groupSlug: string, limit: number): Promise<CollectionSummary[]>;
  collectionRows(groupSlug: string, limit: number, itemsPerRow: number): Promise<CollectionRow[]>;
  recentItems(limit: number): Promise<ItemSummary[]>;
  timeline(groupSlug?: string, order?: 'asc' | 'desc'): Promise<TimelineEvent[]>;
  people(opts?: GetPeopleForGridOptions): Promise<PersonSummary[]>;
}

/* ── Implementação sobre o acervo do produto ── */

interface CollectionLike {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  eyebrow: string | null;
  coverUrl: string | null;
  _count: { items: number };
  items?: Array<{
    item: {
      type?: MediaType;
      files: Array<{ url: string; mimeType?: string | null; fileName?: string | null; thumbnailUrl: string | null }>;
    };
  }>;
}

function toCollection(collection: CollectionLike): CollectionSummary {
  const fallbackCover = collection.items?.[0]?.item ? getItemCoverUrl(collection.items[0].item) : null;
  return {
    id: collection.id,
    slug: collection.slug,
    title: collection.title,
    description: collection.description,
    eyebrow: collection.eyebrow,
    coverUrl: collection.coverUrl || fallbackCover || null,
    itemCount: collection._count.items,
  };
}

interface ItemLike {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  type: MediaType;
  datePrecision: Parameters<typeof formatItemDate>[0];
  dateStart: Date | null;
  dateEnd: Date | null;
  files: Array<{ url: string; mimeType?: string | null; fileName?: string | null; thumbnailUrl: string | null }>;
}

function toItem(item: ItemLike): ItemSummary {
  return {
    id: item.id,
    slug: item.slug,
    title: item.title,
    description: item.description,
    type: item.type,
    files: item.files,
    dateLabel: formatItemDate(item.datePrecision, item.dateStart, item.dateEnd),
    coverUrl: getItemCoverUrl(item) ?? null,
  };
}

export const acervoRepository: HomeRepository = {
  async featuredCollections(limit, slugs) {
    return (await getFeaturedCollections(limit, slugs)).map(toCollection);
  },

  async collectionsOfGroup(groupSlug, limit) {
    return (await getCollectionsOfGroup(groupSlug, limit)).map(toCollection);
  },

  async collectionRows(groupSlug, limit, itemsPerRow) {
    const collections = await getGroupCollectionsWithItems(groupSlug, limit, itemsPerRow);
    return collections.map((collection) => ({
      ...toCollection({ ...collection, _count: { items: collection.items.length } }),
      items: collection.items.map((link) => toItem(link.item)),
    }));
  },

  async recentItems(limit) {
    return (await getRecentItems(limit)).map(toItem);
  },

  async timeline(groupSlug, order = 'asc') {
    const collections = await getTimelineCollections(groupSlug, order);
    return collections.map((c) => {
      const year = c.referenceDate ? c.referenceDate.getFullYear() : null;
      const dateLabel = c.referenceDate
        ? c.referenceDate.toLocaleDateString('pt-BR', { year: 'numeric', month: 'short' })
        : null;
      return {
        id: c.id,
        slug: c.slug,
        title: c.title,
        description: c.description,
        eyebrow: c.eyebrow,
        coverUrl: c.coverUrl,
        referenceDate: c.referenceDate,
        year,
        dateLabel,
        itemCount: c._count.items,
        groupName: c.group?.name ?? null,
      };
    });
  },

  async people(opts) {
    const people = await getPeopleForGrid(opts);
    return people.map((p) => {
      const targetRoles = opts?.roleTitles;
      const filteredRoles =
        targetRoles && targetRoles.length > 0
          ? p.roles.filter((r) => targetRoles.includes(r.title))
          : p.roles;

      return {
        id: p.id,
        slug: p.slug,
        name: p.name,
        biography: p.biography,
        coverUrl: p.coverUrl,
        role: filteredRoles[0]?.title ?? p.role,
        featured: p.featured,
        itemCount: p._count.items,
        roles: filteredRoles.map((r) => ({
          id: r.id,
          title: r.title,
          period: r.period,
          color: r.color,
          position: r.position,
        })),
      };
    });
  },
};
