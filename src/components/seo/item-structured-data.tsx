import type { MemoriaConfig } from '@/lib/brand/contract';
import { MediaType } from '@/generated/prisma';
import { formatLocation, toEmbedUrl, getYoutubeThumbnail, isImageMedia, isExternalVideoUrl, isDirectVideoUrl } from '@/lib/acervo';

export interface ItemStructuredDataProps {
  readonly item: {
    readonly id: string;
    readonly slug: string;
    readonly title: string;
    readonly description?: string | null;
    readonly type: MediaType;
    readonly rights?: string | null;
    readonly dateStart?: Date | null;
    readonly dateEnd?: Date | null;
    readonly publishedAt?: Date | null;
    readonly createdAt?: Date | null;
    readonly updatedAt?: Date | null;
    readonly locationCountry?: string | null;
    readonly locationState?: string | null;
    readonly locationCity?: string | null;
    readonly peopleText?: string | null;
    readonly embedUrl?: string | null;
    readonly files: ReadonlyArray<{
      readonly id: string;
      readonly url: string;
      readonly thumbnailUrl?: string | null;
      readonly mimeType?: string | null;
      readonly fileName?: string | null;
      readonly originalName?: string | null;
      readonly sizeBytes?: number | null;
      readonly caption?: string | null;
      readonly credit?: string | null;
    }>;
    readonly collections?: ReadonlyArray<{
      readonly collection: {
        readonly id: string;
        readonly slug: string;
        readonly title: string;
        readonly group?: { readonly slug: string; readonly name: string } | null;
      };
    }>;
    readonly people?: ReadonlyArray<{
      readonly person: {
        readonly name: string;
        readonly slug: string;
      };
    }>;
    readonly tags?: ReadonlyArray<{
      readonly tag: {
        readonly label?: string;
        readonly name?: string;
      };
    }>;
  };
  readonly config: MemoriaConfig;
  readonly baseUrl?: string;
}

/**
 * Componente Schema.org (JSON-LD) de alta fidelidade para itens do acervo.
 *
 * Mapeia mídias completas (imagens em alta resolução, vídeos, documentos PDF)
 * mesmo que sejam apresentadas ao usuário em modais, lightboxes ou leitores interativos.
 * Habilita rich snippets no Google Search Console, Google Imagens e Google Vídeos.
 */
export function ItemStructuredData({ item, config, baseUrl: explicitBaseUrl }: ItemStructuredDataProps) {
  const { institution } = config;

  const rawInstitutionUrl = institution.url?.replace(/\/$/, '');
  const fallbackUrl =
    (process.env.APP_URL || process.env.NEXT_PUBLIC_SITE_URL)?.replace(/\/$/, '') || 'http://localhost:3000';
  const baseUrl =
    explicitBaseUrl?.replace(/\/$/, '') ||
    (rawInstitutionUrl && rawInstitutionUrl.startsWith('http') ? rawInstitutionUrl : fallbackUrl);
  const canonicalUrl = `${baseUrl}/item/${encodeURIComponent(item.slug)}`;

  const location = formatLocation(
    item.locationState ?? null,
    item.locationCity ?? null,
    item.locationCountry ?? null,
  );
  const primaryCollection = item.collections?.[0]?.collection;
  const primaryGroup = primaryCollection?.group;

  // Mapeamento semântico do tipo Schema.org conforme o tipo do acervo
  const schemaType = (() => {
    switch (item.type) {
      case MediaType.IMAGEM:
        return 'VisualArtwork';
      case MediaType.VIDEO:
        return 'VideoObject';
      case MediaType.LIVRO:
        return 'Book';
      case MediaType.DOCUMENTO:
        return 'DigitalDocument';
      case MediaType.AUDIO:
        return 'AudioObject';
      default:
        return 'ArchiveComponent';
    }
  })();

  // Lista de criadores / autores
  const creatorNames = (item.peopleText ?? item.people?.map((p) => p.person.name).join(', ') ?? '')
    .split(',')
    .map((n) => n.trim())
    .filter(Boolean);

  const creators =
    creatorNames.length > 0
      ? creatorNames.map((name) => ({
          '@type': 'Person',
          name,
        }))
      : [
          {
            '@type': 'Organization',
            name: institution.name,
            url: baseUrl,
          },
        ];

  // Palavras-chave semânticas
  const keywords = [
    item.type,
    ...(item.tags?.map((t) => t.tag.label || t.tag.name || '') || []),
    ...(item.people?.map((p) => p.person.name) || []),
    primaryCollection?.title,
    primaryGroup?.name,
    institution.name,
  ].filter(Boolean) as string[];

  const publishedDate = item.publishedAt || item.createdAt;
  const publishedIso = publishedDate ? new Date(publishedDate).toISOString() : new Date().toISOString();
  const modifiedDate = item.updatedAt || item.publishedAt || item.createdAt;
  const modifiedIso = modifiedDate ? new Date(modifiedDate).toISOString() : publishedIso;
  const createdIso = item.dateStart ? new Date(item.dateStart).toISOString() : publishedIso;

  // Formata todas as mídias anexadas (inclusive as vistas em modais / leitores de tela)
  const associatedMedia: Record<string, unknown>[] = [];
  const imageObjects: string[] = [];

  for (const file of item.files) {
    const isImg = isImageMedia(file.mimeType, file.fileName || file.url);
    const isVid = file.mimeType?.startsWith('video/') || isExternalVideoUrl(file.url);
    const isDoc = file.mimeType === 'application/pdf' || file.fileName?.endsWith('.pdf');
    const isAud = file.mimeType?.startsWith('audio/');

    const fileAbsoluteUrl = file.url.startsWith('http') ? file.url : `${baseUrl}${file.url.startsWith('/') ? '' : '/'}${file.url}`;
    const thumbAbsolute = file.thumbnailUrl
      ? file.thumbnailUrl.startsWith('http')
        ? file.thumbnailUrl
        : `${baseUrl}${file.thumbnailUrl.startsWith('/') ? '' : '/'}${file.thumbnailUrl}`
      : undefined;

    if (isImg) {
      imageObjects.push(fileAbsoluteUrl);
      associatedMedia.push({
        '@type': 'ImageObject',
        '@id': `${canonicalUrl}#media-${file.id}`,
        contentUrl: fileAbsoluteUrl,
        thumbnailUrl: thumbAbsolute || fileAbsoluteUrl,
        name: file.caption || file.originalName || item.title,
        caption: file.caption || item.title,
        encodingFormat: file.mimeType || 'image/jpeg',
        contentSize: file.sizeBytes ? `${file.sizeBytes}` : undefined,
        creditText: file.credit || item.rights || undefined,
        copyrightNotice: item.rights || undefined,
      });
    } else if (isVid) {
      const embed = toEmbedUrl(file.url);
      const ytThumb = getYoutubeThumbnail(file.url);
      associatedMedia.push({
        '@type': 'VideoObject',
        '@id': `${canonicalUrl}#video-${file.id}`,
        name: file.caption || item.title,
        description: item.description || item.title,
        thumbnailUrl: thumbAbsolute || ytThumb || imageObjects[0] || `${baseUrl}/favicon.png`,
        uploadDate: publishedIso,
        contentUrl: !embed ? fileAbsoluteUrl : undefined,
        embedUrl: embed || undefined,
        encodingFormat: file.mimeType || 'video/mp4',
        creditText: file.credit || item.rights || undefined,
      });
    } else if (isDoc) {
      associatedMedia.push({
        '@type': 'DigitalDocument',
        '@id': `${canonicalUrl}#doc-${file.id}`,
        name: file.caption || file.originalName || item.title,
        url: fileAbsoluteUrl,
        encodingFormat: 'application/pdf',
        contentSize: file.sizeBytes ? `${file.sizeBytes}` : undefined,
      });
    } else if (isAud) {
      associatedMedia.push({
        '@type': 'AudioObject',
        '@id': `${canonicalUrl}#audio-${file.id}`,
        name: file.caption || item.title,
        contentUrl: fileAbsoluteUrl,
        encodingFormat: file.mimeType || 'audio/mpeg',
      });
    }
  }

  // Suporte a vídeo incorporado principal (ex: YouTube/Vimeo ou upload nativo no item)
  if (item.embedUrl && !associatedMedia.some((m) => m['@type'] === 'VideoObject')) {
    const embed = toEmbedUrl(item.embedUrl);
    const isDirect = !embed && (item.type === MediaType.VIDEO || isDirectVideoUrl(item.embedUrl));
    const absoluteVideoUrl = item.embedUrl.startsWith('http')
      ? item.embedUrl
      : `${baseUrl}${item.embedUrl.startsWith('/') ? '' : '/'}${item.embedUrl}`;
    const ytThumb = getYoutubeThumbnail(item.embedUrl);
    associatedMedia.unshift({
      '@type': 'VideoObject',
      '@id': `${canonicalUrl}#video-principal`,
      name: item.title,
      description: item.description || item.title,
      thumbnailUrl: ytThumb || thumbAbsoluteFallback(item.files, baseUrl) || `${baseUrl}/favicon.png`,
      uploadDate: publishedIso,
      ...(embed ? { embedUrl: embed } : isDirect ? { contentUrl: absoluteVideoUrl } : { embedUrl: absoluteVideoUrl }),
    });
  }

  // Construção do BreadcrumbList
  const breadcrumbElements: Record<string, unknown>[] = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Início',
      item: baseUrl,
    },
  ];

  let currentPos = 2;
  if (primaryGroup) {
    breadcrumbElements.push({
      '@type': 'ListItem',
      position: currentPos++,
      name: primaryGroup.name,
      item: `${baseUrl}/g/${encodeURIComponent(primaryGroup.slug)}`,
    });
  }
  if (primaryCollection) {
    breadcrumbElements.push({
      '@type': 'ListItem',
      position: currentPos++,
      name: primaryCollection.title,
      item: `${baseUrl}/c/${encodeURIComponent(primaryCollection.slug)}`,
    });
  }
  breadcrumbElements.push({
    '@type': 'ListItem',
    position: currentPos,
    name: item.title,
    item: canonicalUrl,
  });

  const primaryVideo =
    item.type === MediaType.VIDEO
      ? associatedMedia.find((m) => m['@type'] === 'VideoObject')
      : undefined;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      // Entidade principal do Item
      {
        '@type': schemaType,
        '@id': `${canonicalUrl}#item`,
        url: canonicalUrl,
        name: item.title,
        headline: item.title,
        description: item.description || item.title,
        inLanguage: institution.locale || 'pt-BR',
        dateCreated: createdIso,
        datePublished: publishedIso,
        dateModified: modifiedIso,
        ...(primaryVideo
          ? {
              thumbnailUrl: primaryVideo.thumbnailUrl,
              uploadDate: primaryVideo.uploadDate,
              embedUrl: primaryVideo.embedUrl,
              contentUrl: primaryVideo.contentUrl,
              encodingFormat: primaryVideo.encodingFormat,
            }
          : {}),
        copyrightHolder: {
          '@type': 'Organization',
          name: institution.name,
          url: baseUrl,
        },
        license: item.rights || undefined,
        creditText: item.rights || undefined,
        creator: creators,
        keywords: keywords.length > 0 ? keywords.join(', ') : undefined,
        spatialCoverage: location
          ? {
              '@type': 'Place',
              name: location,
            }
          : undefined,
        isPartOf: {
          '@type': 'DataCatalog',
          '@id': `${baseUrl}/#catalog`,
          name: `Acervo do ${institution.name}`,
        },
        image: imageObjects.length > 0 ? imageObjects : undefined,
        associatedMedia: associatedMedia.length > 0 ? associatedMedia : undefined,
      },
      // Navegação em Breadcrumb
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
      id="item-structured-data-jsonld"
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}

function thumbAbsoluteFallback(
  files: ReadonlyArray<{ readonly url: string; readonly thumbnailUrl?: string | null }>,
  baseUrl: string,
): string | undefined {
  const first = files[0];
  if (!first) return undefined;
  const raw = first.thumbnailUrl || first.url;
  return raw.startsWith('http') ? raw : `${baseUrl}${raw.startsWith('/') ? '' : '/'}${raw}`;
}
