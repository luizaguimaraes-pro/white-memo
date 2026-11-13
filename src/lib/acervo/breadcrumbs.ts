import type { MediaType } from '@/generated/prisma';

export type BreadcrumbKind =
  | 'home'
  | 'group'
  | 'collection'
  | 'person'
  | 'item'
  | 'search'
  | 'page'
  | 'custom';

export interface BreadcrumbSegment {
  readonly label: string;
  readonly href?: string;
  readonly kind?: BreadcrumbKind;
  readonly mediaType?: MediaType;
}

export interface AlternateCollection {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly groupName?: string | null;
  readonly groupSlug?: string | null;
}

export interface ResolveItemBreadcrumbsInput {
  readonly item: {
    readonly slug: string;
    readonly title: string;
    readonly type?: MediaType;
    readonly collections: ReadonlyArray<{
      readonly collection: {
        readonly id: string;
        readonly slug: string;
        readonly title: string;
        readonly group?: {
          readonly id: string;
          readonly slug: string;
          readonly name: string;
        } | null;
      };
    }>;
    readonly people?: ReadonlyArray<{
      readonly person: {
        readonly id: string;
        readonly slug: string;
        readonly name: string;
      };
    }>;
    readonly groups?: ReadonlyArray<{
      readonly group: {
        readonly id: string;
        readonly slug: string;
        readonly name: string;
      };
    }>;
  };
  readonly searchParams?: {
    readonly c?: string;
    readonly g?: string;
    readonly p?: string;
    readonly q?: string;
  };
  readonly vocabulary?: {
    readonly archive?: { readonly one: string; readonly many: string };
    readonly collection?: { readonly one: string; readonly many: string };
    readonly person?: { readonly one: string; readonly many: string };
    readonly group?: { readonly one: string; readonly many: string };
  };
}

export interface ResolvedItemBreadcrumbs {
  readonly trail: ReadonlyArray<BreadcrumbSegment>;
  readonly alternateCollections: ReadonlyArray<AlternateCollection>;
  readonly activeCollection?: AlternateCollection;
  readonly activePerson?: { readonly slug: string; readonly name: string };
}

/**
 * Resolve a trilha de navegação (breadcrumb) e coleções alternativas para um item,
 * priorizando o contexto da rota ou clique de origem do visitante.
 */
export function resolveItemBreadcrumbs({
  item,
  searchParams = {},
  vocabulary,
}: ResolveItemBreadcrumbsInput): ResolvedItemBreadcrumbs {
  const { c: targetCollectionSlug, g: targetGroupSlug, p: targetPersonSlug, q: targetQuery } = searchParams;

  // 1. Contexto de Personalidade (?p=slug)
  if (targetPersonSlug && item.people && item.people.length > 0) {
    const matchedPerson = item.people.find(
      (link) => link.person.slug.toLowerCase() === targetPersonSlug.toLowerCase()
    )?.person;

    if (matchedPerson) {
      const trail: BreadcrumbSegment[] = [
        { label: 'Início', href: '/', kind: 'home' },
        {
          label: vocabulary?.person?.many ?? 'Personalidades',
          href: '/p',
          kind: 'person',
        },
        {
          label: matchedPerson.name,
          href: `/p/${matchedPerson.slug}`,
          kind: 'person',
        },
        {
          label: item.title,
          kind: 'item',
          mediaType: item.type,
        },
      ];

      const allCollections: AlternateCollection[] = item.collections.map((link) => ({
        id: link.collection.id,
        slug: link.collection.slug,
        title: link.collection.title,
        groupName: link.collection.group?.name ?? null,
        groupSlug: link.collection.group?.slug ?? null,
      }));

      return {
        trail,
        alternateCollections: allCollections,
        activePerson: { slug: matchedPerson.slug, name: matchedPerson.name },
      };
    }
  }

  // 2. Contexto de Coleção (?c=slug)
  let activeCollectionItem = targetCollectionSlug
    ? item.collections.find(
        (link) => link.collection.slug.toLowerCase() === targetCollectionSlug.toLowerCase()
      )?.collection
    : undefined;

  // Fallback canônico se não houver ?c ou se o slug não for encontrado no item
  if (!activeCollectionItem && item.collections.length > 0) {
    activeCollectionItem = item.collections[0].collection;
  }

  if (activeCollectionItem) {
    // Avalia o grupo: se ?g coincidir ou se o grupo pertencer à coleção
    const activeGroup =
      activeCollectionItem.group &&
      (!targetGroupSlug || activeCollectionItem.group.slug.toLowerCase() === targetGroupSlug.toLowerCase())
        ? activeCollectionItem.group
        : activeCollectionItem.group;

    const trail: BreadcrumbSegment[] = [{ label: 'Início', href: '/', kind: 'home' }];

    // Se o usuário veio de uma busca global, insere o nó da busca
    if (targetQuery && targetQuery.trim()) {
      trail.push({
        label: `Busca: "${targetQuery.trim()}"`,
        href: `/busca?q=${encodeURIComponent(targetQuery.trim())}`,
        kind: 'search',
      });
    }

    if (activeGroup) {
      trail.push({
        label: activeGroup.name,
        href: `/g/${activeGroup.slug}`,
        kind: 'group',
      });
    }

    trail.push({
      label: activeCollectionItem.title,
      href: `/c/${activeCollectionItem.slug}${activeGroup ? `?g=${activeGroup.slug}` : ''}`,
      kind: 'collection',
    });

    trail.push({
      label: item.title,
      kind: 'item',
      mediaType: item.type,
    });

    // Todas as outras coleções em que este item está presente
    const alternateCollections: AlternateCollection[] = item.collections
      .filter((link) => link.collection.id !== activeCollectionItem!.id)
      .map((link) => ({
        id: link.collection.id,
        slug: link.collection.slug,
        title: link.collection.title,
        groupName: link.collection.group?.name ?? null,
        groupSlug: link.collection.group?.slug ?? null,
      }));

    return {
      trail,
      alternateCollections,
      activeCollection: {
        id: activeCollectionItem.id,
        slug: activeCollectionItem.slug,
        title: activeCollectionItem.title,
        groupName: activeGroup?.name ?? null,
        groupSlug: activeGroup?.slug ?? null,
      },
    };
  }

  // 3. Item vinculado diretamente a agrupamento (ou com ?g)
  const matchedDirectGroup = targetGroupSlug
    ? item.groups?.find((link) => link.group.slug.toLowerCase() === targetGroupSlug.toLowerCase())?.group
    : item.groups?.[0]?.group;

  if (matchedDirectGroup) {
    const trail: BreadcrumbSegment[] = [
      { label: 'Início', href: '/', kind: 'home' },
      {
        label: matchedDirectGroup.name,
        href: `/g/${matchedDirectGroup.slug}`,
        kind: 'group',
      },
      {
        label: item.title,
        kind: 'item',
        mediaType: item.type,
      },
    ];

    return {
      trail,
      alternateCollections: [],
    };
  }

  // 4. Item órfão de coleção e agrupamento
  const trail: BreadcrumbSegment[] = [
    { label: 'Início', href: '/', kind: 'home' },
    {
      label: vocabulary?.archive?.one ?? 'Acervo',
      href: '/busca',
      kind: 'custom',
    },
    {
      label: item.title,
      kind: 'item',
      mediaType: item.type,
    },
  ];

  return {
    trail,
    alternateCollections: [],
  };
}

/**
 * Gera os dados estruturados Schema.org BreadcrumbList em formato JSON-LD.
 */
export function generateBreadcrumbJsonLd(
  trail: ReadonlyArray<{ readonly label: string; readonly href?: string }>,
  baseUrl: string = ''
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((item, index) => {
      const isAbsolute = item.href?.startsWith('http://') || item.href?.startsWith('https://');
      const itemUrl = item.href ? (isAbsolute ? item.href : `${baseUrl}${item.href}`) : undefined;
      return {
        '@type': 'ListItem',
        position: index + 1,
        name: item.label,
        ...(itemUrl ? { item: itemUrl } : {}),
      };
    }),
  };
}

export interface ResolvePageBreadcrumbsInput {
  readonly pageTitle: string;
  readonly searchParams?: {
    readonly g?: string;
    readonly c?: string;
    readonly p?: string;
    readonly from?: string;
    readonly q?: string;
  };
  readonly contextData?: {
    readonly group?: { readonly name: string; readonly slug: string } | null;
    readonly collection?: {
      readonly title: string;
      readonly slug: string;
      readonly group?: { readonly name: string; readonly slug: string } | null;
    } | null;
    readonly person?: { readonly name: string; readonly slug: string } | null;
    readonly fromPage?: { readonly title: string; readonly slug: string } | null;
  };
  readonly vocabulary?: {
    readonly person?: { readonly many: string };
    readonly archive?: { readonly one: string; readonly many: string };
  };
}

/**
 * Resolve a trilha de navegação (breadcrumb) para páginas personalizáveis,
 * respeitando a rota ou contexto de origem do visitante (busca, personalidade, coleção, grupo ou outra página).
 */
export function resolvePageBreadcrumbs({
  pageTitle,
  searchParams = {},
  contextData = {},
  vocabulary,
}: ResolvePageBreadcrumbsInput): ReadonlyArray<BreadcrumbSegment> {
  const {
    g: targetGroupSlug,
    c: targetCollectionSlug,
    p: targetPersonSlug,
    from: targetFromSlug,
    q: targetQuery,
  } = searchParams;
  const trail: BreadcrumbSegment[] = [{ label: 'Início', href: '/', kind: 'home' }];

  // 1. Se o visitante veio de uma busca global, insere o segmento de busca
  if (targetQuery && targetQuery.trim()) {
    trail.push({
      label: `Busca: "${targetQuery.trim()}"`,
      href: `/busca?q=${encodeURIComponent(targetQuery.trim())}`,
      kind: 'search',
    });
  }

  // 2. Contexto de Personalidade (?p=slug)
  if (targetPersonSlug && contextData.person) {
    trail.push({
      label: vocabulary?.person?.many ?? 'Personalidades',
      href: '/p',
      kind: 'person',
    });
    trail.push({
      label: contextData.person.name,
      href: `/p/${contextData.person.slug}`,
      kind: 'person',
    });
  }
  // 3. Contexto de Coleção (?c=slug)
  else if (targetCollectionSlug && contextData.collection) {
    const group = contextData.collection.group ?? contextData.group;
    if (group) {
      trail.push({
        label: group.name,
        href: `/g/${group.slug}`,
        kind: 'group',
      });
    }
    trail.push({
      label: contextData.collection.title,
      href: `/c/${contextData.collection.slug}${group ? `?g=${group.slug}` : ''}`,
      kind: 'collection',
    });
  }
  // 4. Contexto de Grupo (?g=slug)
  else if (targetGroupSlug && contextData.group) {
    trail.push({
      label: contextData.group.name,
      href: `/g/${contextData.group.slug}`,
      kind: 'group',
    });
  }
  // 5. Contexto de outra Página Personalizável (?from=slug)
  else if (targetFromSlug && contextData.fromPage) {
    trail.push({
      label: contextData.fromPage.title,
      href: `/${contextData.fromPage.slug}`,
      kind: 'page',
    });
  }

  // 6. Segmento final: a página atual (folha ativa)
  trail.push({
    label: pageTitle,
    kind: 'page',
  });

  return trail;
}

