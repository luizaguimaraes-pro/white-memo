import { MediaType, PublishStatus } from '@/generated/prisma';
import { prisma } from '@/lib/db';
import { getYoutubeThumbnail, toEmbedUrl } from '@/lib/acervo';
import type { PageSection, VideoEmbedItem } from '@/lib/brand/contract';
import { resolveVideoEmbedUrl } from '@/lib/page-sections/sync-video-items';
import { toAbsoluteUrl } from './url';

export interface HomeIndexedVideo {
  readonly id: string;
  readonly slug: string;
  readonly href: string;
  readonly title: string;
  readonly description?: string;
  readonly thumbnailUrl: string;
  readonly embedUrl: string;
  readonly uploadDate: string;
}

function extractHomeVideoItems(sections: ReadonlyArray<PageSection>): VideoEmbedItem[] {
  const items: VideoEmbedItem[] = [];
  for (const section of sections) {
    if (!section || typeof section !== 'object') continue;
    if (section.type === 'video-carousel' && Array.isArray(section.items)) {
      for (const item of section.items) {
        if (item?.title?.trim()) items.push(item);
      }
    } else if (section.type === 'video-category' && Array.isArray(section.categories)) {
      for (const cat of section.categories) {
        if (!Array.isArray(cat.items)) continue;
        for (const item of cat.items) {
          if (item?.title?.trim()) items.push(item);
        }
      }
    }
  }
  return items;
}

/**
 * Resolve os vídeos exibidos nas seções `video-category` e `video-carousel` da Home
 * contra os itens publicados no banco (`type = VIDEO`), retornando mapa de links
 * rastreáveis (`/item/<slug>`) e metadados estruturados para `VideoObject` JSON-LD.
 */
export async function resolveHomeVideoIndexing(
  sections: ReadonlyArray<PageSection>,
  baseUrl?: string,
): Promise<{
  hrefMap: Record<string, string>;
  videos: HomeIndexedVideo[];
}> {
  const rawVideos = extractHomeVideoItems(sections);
  if (rawVideos.length === 0) {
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
      },
    });
  } catch {
    return { hrefMap: {}, videos: [] };
  }

  const byEmbed = new Map<string, (typeof dbVideos)[number]>();
  const byTitle = new Map<string, (typeof dbVideos)[number]>();
  for (const row of dbVideos) {
    if (row.embedUrl) {
      byEmbed.set(row.embedUrl.trim(), row);
    }
    byTitle.set(row.title.trim().toLowerCase(), row);
  }

  const hrefMap: Record<string, string> = {};
  const videos: HomeIndexedVideo[] = [];
  const seenSlugs = new Set<string>();

  for (const vItem of rawVideos) {
    const resolvedEmbed = resolveVideoEmbedUrl(vItem);
    const match =
      (resolvedEmbed ? byEmbed.get(resolvedEmbed) : undefined) ??
      byTitle.get(vItem.title.trim().toLowerCase());

    if (!match) continue;

    const href = `/item/${match.slug}`;
    hrefMap[vItem.id] = href;

    if (!baseUrl || seenSlugs.has(match.slug)) continue;
    seenSlugs.add(match.slug);

    const rawThumb =
      vItem.thumbnailUrl?.trim() ||
      getYoutubeThumbnail(resolvedEmbed) ||
      '/favicon.png';

    const embedForSchema =
      toEmbedUrl(resolvedEmbed) || resolvedEmbed || toAbsoluteUrl(href, baseUrl);

    const uploadDate = (
      match.publishedAt ||
      match.createdAt ||
      match.updatedAt
    ).toISOString();

    videos.push({
      id: vItem.id,
      slug: match.slug,
      href,
      title: vItem.title.trim(),
      description: (vItem.description || match.description || undefined)?.trim(),
      thumbnailUrl: toAbsoluteUrl(rawThumb, baseUrl),
      embedUrl: embedForSchema,
      uploadDate,
    });
  }

  return { hrefMap, videos };
}
