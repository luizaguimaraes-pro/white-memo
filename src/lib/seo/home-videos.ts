import { MediaType, PublishStatus } from '@/generated/prisma';
import { prisma } from '@/lib/db';
import {
  getVideoLookupKeys,
  getYoutubeThumbnail,
  isDirectVideoUrl,
  isImageMedia,
  toEmbedUrl,
} from '@/lib/acervo';
import type { PageSection } from '@/lib/brand/contract';
import {
  buildSectionVideoSlug,
  extractSectionVideoEntries,
  resolveVideoEmbedUrl,
} from '@/lib/page-sections/sync-video-items';
import { toAbsoluteUrl } from './url';

export interface HomeIndexedVideo {
  readonly id: string;
  readonly slug: string;
  readonly href: string;
  readonly title: string;
  readonly description?: string;
  readonly thumbnailUrl: string;
  readonly embedUrl?: string;
  readonly contentUrl?: string;
  readonly uploadDate: string;
}

const FALLBACK_UPLOAD_ISO = '2026-01-01T00:00:00.000Z';

/**
 * Resolve os vídeos exibidos nas seções `video-category` e `video-carousel` da Home
 * e páginas personalizáveis contra os itens publicados no banco (`type = VIDEO`),
 * retornando mapa de links rastreáveis (`/item/<slug>`) e metadados estruturados
 * completos (`embedUrl` ou `contentUrl` absolutos) para `VideoObject` JSON-LD e Sitemap.
 */
export async function resolveHomeVideoIndexing(
  sections: ReadonlyArray<PageSection>,
  baseUrl?: string,
  pagePath = '/',
): Promise<{
  hrefMap: Record<string, string>;
  videos: HomeIndexedVideo[];
}> {
  const rawEntries = extractSectionVideoEntries(sections);
  if (rawEntries.length === 0) {
    return { hrefMap: {}, videos: [] };
  }

  let dbVideos: Array<{
    slug: string;
    title: string;
    description: string | null;
    embedUrl: string | null;
    publishedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    files?: Array<{
      url: string;
      thumbnailUrl: string | null;
      mimeType: string | null;
      fileName: string | null;
    }>;
  }> = [];

  try {
    dbVideos = await prisma.item.findMany({
      where: {
        type: MediaType.VIDEO,
        status: PublishStatus.PUBLICADO,
      },
      select: {
        slug: true,
        title: true,
        description: true,
        embedUrl: true,
        publishedAt: true,
        createdAt: true,
        updatedAt: true,
        files: {
          select: {
            url: true,
            thumbnailUrl: true,
            mimeType: true,
            fileName: true,
          },
          orderBy: { position: 'asc' },
        },
      },
    });
  } catch {
    // Mesmo se o banco estiver indisponível, preserva indexação estruturada dos vídeos embarcados
    dbVideos = [];
  }

  const byKey = new Map<string, (typeof dbVideos)[number]>();
  const bySlug = new Map<string, (typeof dbVideos)[number]>();
  const byTitle = new Map<string, (typeof dbVideos)[number]>();

  for (const row of dbVideos) {
    bySlug.set(row.slug, row);
    byTitle.set(row.title.trim().toLowerCase(), row);
    for (const key of getVideoLookupKeys(row.embedUrl)) {
      if (!byKey.has(key)) byKey.set(key, row);
    }
    for (const file of row.files ?? []) {
      for (const key of getVideoLookupKeys(file.url)) {
        if (!byKey.has(key)) byKey.set(key, row);
      }
    }
  }

  const hrefMap: Record<string, string> = {};
  const videos: HomeIndexedVideo[] = [];
  const seenKeys = new Set<string>();

  for (let i = 0; i < rawEntries.length; i++) {
    const vItem = rawEntries[i].item;
    const resolvedEmbed = resolveVideoEmbedUrl(vItem);
    const lookupKeys = getVideoLookupKeys(resolvedEmbed);
    const deterministicSlug = buildSectionVideoSlug(vItem.title, vItem.id, i);

    let match: (typeof dbVideos)[number] | undefined;
    for (const key of lookupKeys) {
      match = byKey.get(key);
      if (match) break;
    }
    match =
      match ??
      bySlug.get(deterministicSlug) ??
      byTitle.get(vItem.title.trim().toLowerCase());

    const cleanPagePath = pagePath.startsWith('/') ? pagePath : `/${pagePath}`;
    const href = match
      ? `/item/${match.slug}`
      : `${cleanPagePath}${cleanPagePath.includes('?') ? '&' : '?'}video=${encodeURIComponent(vItem.id)}`;

    if (match) {
      hrefMap[vItem.id] = href;
    }

    if (!baseUrl) continue;

    const dedupeKey = match ? `slug:${match.slug}` : `item:${vItem.id}`;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);

    const dbThumbFile = match?.files?.find(
      (f) => f.thumbnailUrl || isImageMedia(f.mimeType, f.fileName || f.url),
    );
    const dbThumb = dbThumbFile?.thumbnailUrl || (dbThumbFile ? dbThumbFile.url : undefined);

    const rawThumb =
      vItem.thumbnailUrl?.trim() ||
      getYoutubeThumbnail(resolvedEmbed) ||
      dbThumb?.trim() ||
      '/favicon.png';

    const embedCandidate = toEmbedUrl(resolvedEmbed);
    const isNativeOrDirect =
      vItem.videoSource === 'NATIVE_UPLOAD' ||
      (!embedCandidate && isDirectVideoUrl(resolvedEmbed));

    let embedUrl: string | undefined;
    let contentUrl: string | undefined;

    if (embedCandidate) {
      embedUrl = toAbsoluteUrl(embedCandidate, baseUrl);
    } else if (isNativeOrDirect && resolvedEmbed) {
      contentUrl = toAbsoluteUrl(resolvedEmbed, baseUrl);
    } else if (resolvedEmbed) {
      embedUrl = toAbsoluteUrl(resolvedEmbed, baseUrl);
    } else {
      embedUrl = toAbsoluteUrl(href, baseUrl);
    }

    const uploadDate =
      match && (match.publishedAt || match.createdAt || match.updatedAt)
        ? (match.publishedAt || match.createdAt || match.updatedAt).toISOString()
        : FALLBACK_UPLOAD_ISO;

    videos.push({
      id: vItem.id,
      slug: match?.slug || vItem.id,
      href,
      title: vItem.title.trim(),
      description: (vItem.description || match?.description || undefined)?.trim(),
      thumbnailUrl: toAbsoluteUrl(rawThumb, baseUrl),
      embedUrl,
      contentUrl,
      uploadDate,
    });
  }

  return { hrefMap, videos };
}
