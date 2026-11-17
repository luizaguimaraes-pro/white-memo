import type { MemoriaConfig } from '@/lib/brand/contract';

export interface CollectionStructuredDataProps {
  readonly collection: {
    readonly id: string;
    readonly slug: string;
    readonly title: string;
    readonly description?: string | null;
    readonly coverUrl?: string | null;
    readonly updatedAt?: Date | null;
    readonly group?: { readonly slug: string; readonly name: string } | null;
  };
  readonly items?: ReadonlyArray<{
    readonly id: string;
    readonly slug: string;
    readonly title: string;
    readonly description?: string | null;
    readonly coverUrl?: string | null;
  }>;
  readonly config: MemoriaConfig;
  readonly baseUrl?: string;
}

/**
 * Componente Schema.org (JSON-LD) para Coleções do Acervo.
 *
 * Emite marcações CollectionPage, ItemList e BreadcrumbList
 * para otimizar indexação no Google Search Console e permitir
 * carrosséis de resultados no Google.
 */
export function CollectionStructuredData({
  collection,
  items = [],
  config,
  baseUrl: explicitBaseUrl,
}: CollectionStructuredDataProps) {
  const { institution } = config;

  const rawInstitutionUrl = institution.url?.replace(/\/$/, '');
  const fallbackUrl =
    (process.env.APP_URL || process.env.NEXT_PUBLIC_SITE_URL)?.replace(/\/$/, '') || 'http://localhost:3000';
  const baseUrl =
    explicitBaseUrl?.replace(/\/$/, '') ||
    (rawInstitutionUrl && rawInstitutionUrl.startsWith('http') ? rawInstitutionUrl : fallbackUrl);
  const canonicalUrl = `${baseUrl}/c/${encodeURIComponent(collection.slug)}`;

  const coverAbsoluteUrl = collection.coverUrl
    ? collection.coverUrl.startsWith('http')
      ? collection.coverUrl
      : `${baseUrl}${collection.coverUrl.startsWith('/') ? '' : '/'}${collection.coverUrl}`
    : undefined;

  // Trilha de pão (BreadcrumbList)
  const breadcrumbElements: Record<string, unknown>[] = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Início',
      item: baseUrl,
    },
  ];

  let currentPos = 2;
  if (collection.group) {
    breadcrumbElements.push({
      '@type': 'ListItem',
      position: currentPos++,
      name: collection.group.name,
      item: `${baseUrl}/g/${encodeURIComponent(collection.group.slug)}`,
    });
  }

  breadcrumbElements.push({
    '@type': 'ListItem',
    position: currentPos,
    name: collection.title,
    item: canonicalUrl,
  });

  // Lista de itens contidos na coleção para o carrossel do Google
  const itemListElements = items.map((item, index) => {
    const itemUrl = `${baseUrl}/item/${encodeURIComponent(item.slug)}`;
    const itemCover = item.coverUrl
      ? item.coverUrl.startsWith('http')
        ? item.coverUrl
        : `${baseUrl}${item.coverUrl.startsWith('/') ? '' : '/'}${item.coverUrl}`
      : undefined;

    return {
      '@type': 'ListItem',
      position: index + 1,
      url: itemUrl,
      name: item.title,
      description: item.description || undefined,
      image: itemCover,
    };
  });

  const modifiedIso = (collection.updatedAt ? new Date(collection.updatedAt) : new Date()).toISOString();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${canonicalUrl}#collection`,
        url: canonicalUrl,
        name: collection.title,
        headline: collection.title,
        description: collection.description || `Coleção ${collection.title} do acervo histórico`,
        inLanguage: institution.locale || 'pt-BR',
        dateModified: modifiedIso,
        image: coverAbsoluteUrl,
        isPartOf: {
          '@type': 'DataCatalog',
          '@id': `${baseUrl}/#catalog`,
          name: `Acervo do ${institution.name}`,
        },
        publisher: {
          '@type': 'Organization',
          name: institution.name,
          url: baseUrl,
        },
        ...(itemListElements.length > 0
          ? {
              mainEntity: {
                '@type': 'ItemList',
                itemListElement: itemListElements,
                numberOfItems: items.length,
              },
            }
          : {}),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${canonicalUrl}#breadcrumb`,
        itemListElement: breadcrumbElements,
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      id="collection-structured-data-jsonld"
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}
