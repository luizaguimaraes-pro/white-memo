import type { MetadataRoute } from 'next';
import { prisma } from '@/lib/db';
import { getTenantConfig } from '@/lib/brand/tenant';
import { PublishStatus } from '@/generated/prisma';
import { logger } from '@/lib/logger';

/**
 * Geração dinâmica de `sitemap.xml` para indexação em motores de busca.
 *
 * Mapeia rotas públicas estáticas essenciais e todas as entidades públicas
 * ativas no banco de dados (Grupos, Coleções, Verbetes de Personalidades e Itens do acervo).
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
        select: { slug: true, updatedAt: true },
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.person.findMany({
        where: { status: PublishStatus.PUBLICADO },
        select: { slug: true, updatedAt: true },
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.item.findMany({
        where: { status: PublishStatus.PUBLICADO },
        select: { slug: true, updatedAt: true },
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

    const collectionRoutes: MetadataRoute.Sitemap = collections.map((c) => ({
      url: `${baseUrl}/c/${encodeURIComponent(c.slug)}`,
      lastModified: c.updatedAt,
      changeFrequency: 'weekly',
      priority: 0.8,
    }));

    const personRoutes: MetadataRoute.Sitemap = people.map((p) => ({
      url: `${baseUrl}/p/${encodeURIComponent(p.slug)}`,
      lastModified: p.updatedAt,
      changeFrequency: 'weekly',
      priority: 0.7,
    }));

    const itemRoutes: MetadataRoute.Sitemap = items.map((item) => ({
      url: `${baseUrl}/item/${encodeURIComponent(item.slug)}`,
      lastModified: item.updatedAt,
      changeFrequency: 'monthly',
      priority: 0.6,
    }));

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
