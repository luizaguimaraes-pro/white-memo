import type { MetadataRoute } from 'next';
import { getTenantConfig } from '@/lib/brand/tenant';

/**
 * Geração dinâmica de `robots.txt` orientada pelo tenant.
 *
 * Permite indexação de todas as páginas públicas e mídias de acervo,
 * resguardando áreas administrativas internas e rotas privadas de API.
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const config = await getTenantConfig();
  const { institution } = config;

  let baseUrl = institution.url?.replace(/\/$/, '');
  if (!baseUrl || !baseUrl.startsWith('http')) {
    baseUrl = (process.env.APP_URL || process.env.NEXT_PUBLIC_SITE_URL)?.replace(/\/$/, '') || 'http://localhost:3000';
  }

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/api/media/'],
        disallow: ['/admin/', '/api/'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
