import type { MetadataRoute } from 'next';
import { getTenantConfig } from '@/lib/brand/tenant';
import { resolvePublicBaseUrl } from '@/lib/seo/url';

export const dynamic = 'force-dynamic';

/**
 * Geração dinâmica de `robots.txt` orientada pelo tenant e domínio público.
 *
 * Permite indexação completa de todas as páginas públicas, imagens e vídeos do acervo
 * pelos robôs do Google (Googlebot, Googlebot-Image, Googlebot-Video),
 * resguardando áreas administrativas internas e rotas privadas de autenticação.
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const config = await getTenantConfig();
  const baseUrl = await resolvePublicBaseUrl(config.institution.url);

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/api/media/', '/api/uploads/'],
        disallow: ['/admin/', '/api/auth/'],
      },
      {
        userAgent: ['Googlebot', 'Googlebot-Image', 'Googlebot-Video'],
        allow: ['/', '/api/media/', '/api/uploads/'],
        disallow: ['/admin/', '/api/auth/'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
