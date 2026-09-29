import type { MetadataRoute } from 'next';
import { getTenantConfig } from '@/lib/brand/tenant';

/**
 * Geração dinâmica de `robots.txt` orientada pelo tenant.
 *
 * Permite indexação completa de todas as páginas públicas, imagens e vídeos do acervo
 * pelos robôs do Google (Googlebot, Googlebot-Image, Googlebot-Video),
 * resguardando áreas administrativas internas e rotas privadas de autenticação.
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
        disallow: ['/admin/', '/api/auth/'],
      },
      {
        userAgent: ['Googlebot', 'Googlebot-Image', 'Googlebot-Video'],
        allow: ['/', '/api/media/'],
        disallow: ['/admin/', '/api/auth/'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
