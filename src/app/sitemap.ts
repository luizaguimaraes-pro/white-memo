import type { MetadataRoute } from 'next';
import { prisma } from '@/lib/db';
import { getTenantConfig } from '@/lib/brand/tenant';
import { getPortalCustomConfig } from '@/lib/brand/portal-config';
import { getSystemSetting } from '@/lib/system-settings';
import type { HomeSection, PageSection } from '@/lib/brand/contract';
import { PublishStatus } from '@/generated/prisma';
import { logger } from '@/lib/logger';
import {
  isImageMedia,
  toEmbedUrl,
  getYoutubeThumbnail,
  isExternalVideoUrl,
  isDirectVideoUrl,
} from '@/lib/acervo';
import { extractSectionVideoEntries } from '@/lib/page-sections/sync-video-items';
import { resolveHomeVideoIndexing, type HomeIndexedVideo } from '@/lib/seo/home-videos';
import { resolvePublicBaseUrl, toAbsoluteUrl } from '@/lib/seo/url';

type SitemapVideoEntries = NonNullable<MetadataRoute.Sitemap[number]['videos']>;

function toSitemapVideos(videos: HomeIndexedVideo[]): SitemapVideoEntries {
  return videos
    .filter((v) => Boolean(v.embedUrl || v.contentUrl))
    .map((v) => ({
      title: v.title || 'Vídeo em destaque',
      description: v.description || v.title || 'Registro em vídeo do acervo histórico',
      thumbnail_loc: v.thumbnailUrl,
      player_loc: v.embedUrl || undefined,
      content_loc: v.contentUrl || undefined,
      publication_date: v.uploadDate,
    }));
}

export const dynamic = 'force-dynamic';

/**
 * Geração dinâmica de `sitemap.xml` para indexação em motores de busca (Google Search Console).
 *
 * Emite exclusivamente URLs canônicas definitivas (sem rotas de redirecionamento como `/p`),
 * inclui os vídeos da página inicial e do acervo com `player_loc` / `content_loc` absolutos,
 * utiliza o domínio público HTTPS resolvido dinamicamente e formata `<video:publication_date>`
 * no padrão ISO-8601 exigido pelo Google Vídeos.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [config, portalConfig, dynamicHomeSections] = await Promise.all([
    getTenantConfig(),
    getPortalCustomConfig(),
    getSystemSetting<HomeSection[]>('home_sections').catch(() => null),
  ]);

  const baseUrl = await resolvePublicBaseUrl(config.institution.url);
  const now = new Date();
  const statesRouteBase = portalConfig.states?.routeBase || '/estados';
  const homeSections = Array.isArray(dynamicHomeSections)
    ? dynamicHomeSections
    : Array.isArray(config.home)
      ? config.home
      : [];

  const { videos: homeVideos } = await resolveHomeVideoIndexing(homeSections, baseUrl, '/').catch(
    () => ({ videos: [] }),
  );

  const homeVideoSitemapEntries = toSitemapVideos(homeVideos);

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1.0,
      videos: homeVideoSitemapEntries.length > 0 ? homeVideoSitemapEntries : undefined,
    },
    {
      url: `${baseUrl}/busca`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/personalidades`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${baseUrl}/gallery`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/linha-do-tempo`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
  ];

  try {
    const [groups, collections, people, items, pages] = await Promise.all([
      prisma.group.findMany({
        select: { slug: true, updatedAt: true },
        orderBy: { position: 'asc' },
      }),
      prisma.collection.findMany({
        where: { status: PublishStatus.PUBLICADO },
        select: {
          slug: true,
          updatedAt: true,
          coverUrl: true,
          group: { select: { slug: true } },
        },
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.person.findMany({
        where: { status: PublishStatus.PUBLICADO },
        select: {
          slug: true,
          updatedAt: true,
          coverUrl: true,
          albumImages: {
            select: { url: true },
            take: 8,
            orderBy: { position: 'asc' },
          },
        },
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.item.findMany({
        where: { status: PublishStatus.PUBLICADO },
        select: {
          slug: true,
          updatedAt: true,
          title: true,
          description: true,
          type: true,
          embedUrl: true,
          publishedAt: true,
          createdAt: true,
          files: {
            select: {
              url: true,
              thumbnailUrl: true,
              mimeType: true,
              fileName: true,
              caption: true,
            },
            orderBy: { position: 'asc' },
          },
        },
        orderBy: { updatedAt: 'desc' },
        take: 10000,
      }),
      prisma.page.findMany({
        where: { status: PublishStatus.PUBLICADO },
        select: { slug: true, updatedAt: true, sections: true },
        orderBy: { updatedAt: 'desc' },
      }),
    ]);

    const seenUrls = new Set(staticRoutes.map((r) => r.url));
    const pushUnique = (entry: MetadataRoute.Sitemap[number], list: MetadataRoute.Sitemap) => {
      if (!seenUrls.has(entry.url)) {
        seenUrls.add(entry.url);
        list.push(entry);
      }
    };

    const pageRoutes: MetadataRoute.Sitemap = [];
    for (const page of pages) {
      const pagePath = `/${encodeURIComponent(page.slug)}`;
      const pageSections = Array.isArray((page as { sections?: unknown }).sections)
        ? ((page as { sections?: unknown }).sections as PageSection[])
        : [];
      let pageVideos: SitemapVideoEntries = [];
      if (extractSectionVideoEntries(pageSections).length > 0) {
        const { videos } = await resolveHomeVideoIndexing(pageSections, baseUrl, pagePath).catch(
          () => ({ videos: [] }),
        );
        pageVideos = toSitemapVideos(videos);
      }

      pushUnique(
        {
          url: `${baseUrl}${pagePath}`,
          lastModified: page.updatedAt,
          changeFrequency: 'weekly',
          priority: 0.7,
          videos: pageVideos.length > 0 ? pageVideos : undefined,
        },
        pageRoutes,
      );
    }

    const statesGroupSlug = portalConfig.states?.groupSlug;
    const groupRoutes: MetadataRoute.Sitemap = [];
    for (const g of groups) {
      const targetPath =
        statesGroupSlug && g.slug === statesGroupSlug
          ? statesRouteBase
          : `/g/${encodeURIComponent(g.slug)}`;
      pushUnique(
        {
          url: `${baseUrl}${targetPath}`,
          lastModified: g.updatedAt,
          changeFrequency: 'weekly',
          priority: 0.8,
        },
        groupRoutes,
      );
    }

    const collectionRoutes: MetadataRoute.Sitemap = [];
    for (const c of collections) {
      const images: string[] = [];
      if (c.coverUrl) {
        images.push(toAbsoluteUrl(c.coverUrl, baseUrl));
      }

      const isStateCollection = Boolean(
        statesGroupSlug && (c as { group?: { slug?: string } | null }).group?.slug === statesGroupSlug,
      );
      const collectionUrl = isStateCollection
        ? `${baseUrl}${statesRouteBase}/${encodeURIComponent(c.slug)}`
        : `${baseUrl}/c/${encodeURIComponent(c.slug)}`;

      pushUnique(
        {
          url: collectionUrl,
          lastModified: c.updatedAt,
          changeFrequency: 'weekly',
          priority: 0.8,
          images: images.length > 0 ? images : undefined,
        },
        collectionRoutes,
      );
    }

    const personRoutes: MetadataRoute.Sitemap = [];
    for (const p of people) {
      const images: string[] = [];
      if (p.coverUrl) {
        images.push(toAbsoluteUrl(p.coverUrl, baseUrl));
      }
      if (p.albumImages && Array.isArray(p.albumImages)) {
        for (const img of p.albumImages) {
          const imgAbs = toAbsoluteUrl(img.url, baseUrl);
          if (!images.includes(imgAbs)) {
            images.push(imgAbs);
          }
        }
      }

      pushUnique(
        {
          url: `${baseUrl}/p/${encodeURIComponent(p.slug)}`,
          lastModified: p.updatedAt,
          changeFrequency: 'weekly',
          priority: 0.7,
          images: images.length > 0 ? images : undefined,
        },
        personRoutes,
      );
    }

    const itemRoutes: MetadataRoute.Sitemap = [];
    for (const item of items) {
      const itemFiles = item.files || [];
      const itemImages: string[] = [];

      for (const file of itemFiles) {
        if (isImageMedia(file.mimeType, file.fileName || file.url) || file.thumbnailUrl) {
          const raw = file.thumbnailUrl || file.url;
          const abs = toAbsoluteUrl(raw, baseUrl);
          if (!itemImages.includes(abs)) {
            itemImages.push(abs);
          }
        }
      }

      const isVideo =
        item.type === 'VIDEO' ||
        Boolean(item.embedUrl) ||
        itemFiles.some((f) => f.mimeType?.startsWith('video/') || isExternalVideoUrl(f.url));

      let videoEntry: NonNullable<MetadataRoute.Sitemap[number]['videos']>[number] | undefined;

      if (isVideo) {
        const videoFile = itemFiles.find(
          (f) => f.mimeType?.startsWith('video/') || isExternalVideoUrl(f.url),
        );
        const rawVideoUrl = item.embedUrl || videoFile?.url || null;
        const embed = toEmbedUrl(rawVideoUrl);
        const ytThumb = getYoutubeThumbnail(rawVideoUrl);
        const thumb = ytThumb || itemImages[0] || `${baseUrl}/favicon.png`;
        const isDirectContent = Boolean(
          rawVideoUrl && !embed && (item.type === 'VIDEO' || isDirectVideoUrl(rawVideoUrl)),
        );
        const videoContentUrl =
          !embed && videoFile?.url && !isExternalVideoUrl(videoFile.url)
            ? toAbsoluteUrl(videoFile.url, baseUrl)
            : isDirectContent && rawVideoUrl
              ? toAbsoluteUrl(rawVideoUrl, baseUrl)
              : undefined;
        const pubDate = (item.publishedAt || item.createdAt || item.updatedAt).toISOString();

        if (embed || videoContentUrl) {
          videoEntry = {
            title: item.title || 'Vídeo do acervo',
            description: item.description || item.title || 'Registro em vídeo do acervo histórico',
            thumbnail_loc: thumb,
            player_loc: embed || undefined,
            content_loc: videoContentUrl,
            publication_date: pubDate,
          };
        }
      }

      pushUnique(
        {
          url: `${baseUrl}/item/${encodeURIComponent(item.slug)}`,
          lastModified: item.updatedAt,
          changeFrequency: 'monthly',
          priority: isVideo ? 0.75 : 0.6,
          images: itemImages.length > 0 ? itemImages : undefined,
          videos: videoEntry ? [videoEntry] : undefined,
        },
        itemRoutes,
      );
    }

    return [
      ...staticRoutes,
      ...pageRoutes,
      ...groupRoutes,
      ...collectionRoutes,
      ...personRoutes,
      ...itemRoutes,
    ];
  } catch (error) {
    logger.error({ error, context: 'sitemap' }, '[Sitemap] Falha ao consultar entidades dinâmicas para sitemap');
    return staticRoutes;
  }
}
