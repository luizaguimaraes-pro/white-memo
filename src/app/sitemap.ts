import type { MetadataRoute } from 'next';
import { prisma } from '@/lib/db';
import { getTenantConfig } from '@/lib/brand/tenant';
import { PublishStatus } from '@/generated/prisma';
import { logger } from '@/lib/logger';
import { isImageMedia, toEmbedUrl, getYoutubeThumbnail, isExternalVideoUrl } from '@/lib/acervo';

/**
 * Geração dinâmica de `sitemap.xml` para indexação em motores de busca (Google Search Console).
 *
 * Mapeia rotas públicas estáticas essenciais e todas as entidades públicas ativas no banco de dados.
 * Inclui extensões oficiais do Google para indexação de Imagens (`images`) e Vídeos (`videos`),
 * permitindo que mídias e documentos anexados ao acervo sejam indexados no Google Imagens e Google Vídeos.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const config = await getTenantConfig();
  const { institution } = config;

  const rawInstitutionUrl = institution.url?.replace(/\/$/, '');
  const fallbackUrl = (process.env.APP_URL || process.env.NEXT_PUBLIC_SITE_URL)?.replace(/\/$/, '') || 'http://localhost:3000';
  const baseUrl = rawInstitutionUrl && rawInstitutionUrl.startsWith('http') ? rawInstitutionUrl : fallbackUrl;

  const now = new Date();

  // Rotas estáticas principais
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/busca`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/p`,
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
        select: { slug: true, updatedAt: true, coverUrl: true },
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
        take: 3000,
      }),
      prisma.page.findMany({
        where: { status: PublishStatus.PUBLICADO },
        select: { slug: true, updatedAt: true },
        orderBy: { updatedAt: 'desc' },
      }),
    ]);

    const pageRoutes: MetadataRoute.Sitemap = pages.map((page) => ({
      url: `${baseUrl}/${encodeURIComponent(page.slug)}`,
      lastModified: page.updatedAt,
      changeFrequency: 'weekly',
      priority: 0.7,
    }));

    const groupRoutes: MetadataRoute.Sitemap = groups.map((g) => ({
      url: `${baseUrl}/g/${encodeURIComponent(g.slug)}`,
      lastModified: g.updatedAt,
      changeFrequency: 'weekly',
      priority: 0.8,
    }));

    const collectionRoutes: MetadataRoute.Sitemap = collections.map((c) => {
      const images: string[] = [];
      if (c.coverUrl) {
        const coverAbs = c.coverUrl.startsWith('http')
          ? c.coverUrl
          : `${baseUrl}${c.coverUrl.startsWith('/') ? '' : '/'}${c.coverUrl}`;
        images.push(coverAbs);
      }

      return {
        url: `${baseUrl}/c/${encodeURIComponent(c.slug)}`,
        lastModified: c.updatedAt,
        changeFrequency: 'weekly',
        priority: 0.8,
        images: images.length > 0 ? images : undefined,
      };
    });

    const personRoutes: MetadataRoute.Sitemap = people.map((p) => {
      const images: string[] = [];
      if (p.coverUrl) {
        const coverAbs = p.coverUrl.startsWith('http')
          ? p.coverUrl
          : `${baseUrl}${p.coverUrl.startsWith('/') ? '' : '/'}${p.coverUrl}`;
        images.push(coverAbs);
      }
      if (p.albumImages && Array.isArray(p.albumImages)) {
        for (const img of p.albumImages) {
          const imgAbs = img.url.startsWith('http')
            ? img.url
            : `${baseUrl}${img.url.startsWith('/') ? '' : '/'}${img.url}`;
          if (!images.includes(imgAbs)) {
            images.push(imgAbs);
          }
        }
      }

      return {
        url: `${baseUrl}/p/${encodeURIComponent(p.slug)}`,
        lastModified: p.updatedAt,
        changeFrequency: 'weekly',
        priority: 0.7,
        images: images.length > 0 ? images : undefined,
      };
    });

    const itemRoutes: MetadataRoute.Sitemap = items.map((item) => {
      const itemFiles = item.files || [];
      const itemImages: string[] = [];

      for (const file of itemFiles) {
        if (isImageMedia(file.mimeType, file.fileName || file.url) || file.thumbnailUrl) {
          const raw = file.thumbnailUrl || file.url;
          const abs = raw.startsWith('http') ? raw : `${baseUrl}${raw.startsWith('/') ? '' : '/'}${raw}`;
          if (!itemImages.includes(abs)) {
            itemImages.push(abs);
          }
        }
      }

      // Extensão Google Video para sitemap
      const isVideo =
        item.type === 'VIDEO' ||
        Boolean(item.embedUrl) ||
        itemFiles.some((f) => f.mimeType?.startsWith('video/') || isExternalVideoUrl(f.url));

      let videoEntry: NonNullable<MetadataRoute.Sitemap[number]['videos']>[number] | undefined;

      if (isVideo) {
        const videoFile = itemFiles.find((f) => f.mimeType?.startsWith('video/') || isExternalVideoUrl(f.url));
        const rawVideoUrl = item.embedUrl || videoFile?.url || null;
        const embed = toEmbedUrl(rawVideoUrl);
        const ytThumb = getYoutubeThumbnail(rawVideoUrl);
        const thumb = ytThumb || itemImages[0] || `${baseUrl}/favicon.png`;
        const videoContentUrl =
          !embed && videoFile?.url
            ? videoFile.url.startsWith('http')
              ? videoFile.url
              : `${baseUrl}${videoFile.url.startsWith('/') ? '' : '/'}${videoFile.url}`
            : undefined;

        videoEntry = {
          title: item.title || 'Vídeo do acervo',
          description: item.description || item.title || 'Registro em vídeo do acervo histórico',
          thumbnail_loc: thumb,
          player_loc: embed || undefined,
          content_loc: videoContentUrl,
          publication_date: item.publishedAt || item.createdAt || item.updatedAt,
        };
      }

      return {
        url: `${baseUrl}/item/${encodeURIComponent(item.slug)}`,
        lastModified: item.updatedAt,
        changeFrequency: 'monthly',
        priority: 0.6,
        images: itemImages.length > 0 ? itemImages : undefined,
        videos: videoEntry ? [videoEntry] : undefined,
      };
    });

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
