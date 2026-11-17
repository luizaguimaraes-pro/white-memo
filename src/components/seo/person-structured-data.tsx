import type { MemoriaConfig } from '@/lib/brand/contract';

export interface PersonStructuredDataProps {
  readonly person: {
    readonly id: string;
    readonly slug: string;
    readonly name: string;
    readonly role?: string | null;
    readonly biography?: string | null;
    readonly birthDate?: Date | null;
    readonly deathDate?: Date | null;
    readonly coverUrl?: string | null;
    readonly updatedAt?: Date | null;
    readonly roles?: ReadonlyArray<{
      readonly title: string;
      readonly period?: string | null;
    }>;
    readonly albumImages?: ReadonlyArray<{
      readonly id: string;
      readonly url: string;
      readonly caption?: string | null;
      readonly originalName?: string | null;
    }>;
  };
  readonly config: MemoriaConfig;
  readonly baseUrl?: string;
}

/**
 * Componente Schema.org (JSON-LD) para Páginas de Personalidades / Biografias.
 *
 * Emite ProfilePage e entidade Person completa, além de mapear as fotografias
 * do álbum da personalidade como ImageObjects associados para o Google Imagens.
 */
export function PersonStructuredData({ person, config, baseUrl: explicitBaseUrl }: PersonStructuredDataProps) {
  const { institution } = config;

  const rawInstitutionUrl = institution.url?.replace(/\/$/, '');
  const fallbackUrl =
    (process.env.APP_URL || process.env.NEXT_PUBLIC_SITE_URL)?.replace(/\/$/, '') || 'http://localhost:3000';
  const baseUrl =
    explicitBaseUrl?.replace(/\/$/, '') ||
    (rawInstitutionUrl && rawInstitutionUrl.startsWith('http') ? rawInstitutionUrl : fallbackUrl);
  const canonicalUrl = `${baseUrl}/p/${encodeURIComponent(person.slug)}`;

  const cleanBio = person.biography
    ? person.biography.replace(/<[^>]*>/g, '').trim()
    : undefined;

  const coverAbsoluteUrl = person.coverUrl
    ? person.coverUrl.startsWith('http')
      ? person.coverUrl
      : `${baseUrl}${person.coverUrl.startsWith('/') ? '' : '/'}${person.coverUrl}`
    : undefined;

  // Fotografias do álbum para indexação no Google Imagens
  const albumImages = (person.albumImages || [])
    .filter((img) => !img.caption?.includes('custom_cover') && !img.url?.endsWith('.pdf'))
    .map((img) => {
    const imgUrl = img.url.startsWith('http')
      ? img.url
      : `${baseUrl}${img.url.startsWith('/') ? '' : '/'}${img.url}`;
    return {
      '@type': 'ImageObject',
      '@id': `${canonicalUrl}#photo-${img.id}`,
      url: imgUrl,
      contentUrl: imgUrl,
      caption: img.caption || `Fotografia de ${person.name}`,
      name: img.caption || img.originalName || `Fotografia de ${person.name}`,
    };
  });

  const jobTitle = person.roles && person.roles.length > 0
    ? person.roles.map((r) => r.title + (r.period ? ` (${r.period})` : '')).join(', ')
    : person.role || undefined;

  const breadcrumbElements: Record<string, unknown>[] = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Início',
      item: baseUrl,
    },
    {
      '@type': 'ListItem',
      position: 2,
      name: 'Personalidades',
      item: `${baseUrl}/p`,
    },
    {
      '@type': 'ListItem',
      position: 3,
      name: person.name,
      item: canonicalUrl,
    },
  ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ProfilePage',
        '@id': `${canonicalUrl}#webpage`,
        url: canonicalUrl,
        name: person.name,
        headline: person.name,
        description: cleanBio?.slice(0, 200) || person.role || `Perfil biográfico de ${person.name}`,
        inLanguage: institution.locale || 'pt-BR',
        dateModified: (person.updatedAt ? new Date(person.updatedAt) : new Date()).toISOString(),
        isPartOf: {
          '@type': 'DataCatalog',
          '@id': `${baseUrl}/#catalog`,
          name: `Acervo do ${institution.name}`,
        },
        mainEntity: {
          '@type': 'Person',
          '@id': `${canonicalUrl}#person`,
          name: person.name,
          jobTitle,
          description: cleanBio || undefined,
          birthDate: person.birthDate ? person.birthDate.toISOString().split('T')[0] : undefined,
          deathDate: person.deathDate ? person.deathDate.toISOString().split('T')[0] : undefined,
          image: coverAbsoluteUrl,
          ...(albumImages.length > 0
            ? {
                subjectOf: albumImages,
              }
            : {}),
        },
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
      id="person-structured-data-jsonld"
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}
