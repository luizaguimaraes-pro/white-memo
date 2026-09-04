import type { MetadataRoute } from 'next';
import { getTenantConfig, getTenantTheme } from '@/lib/brand/tenant';

/**
 * Web App Manifest dinâmico por tenant.
 *
 * Gera `/manifest.webmanifest` em tempo de execução com base na identidade visual,
 * tokens de cor e dados institucionais do tenant ativo (White-Label).
 */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const config = await getTenantConfig();
  const theme = await getTenantTheme();
  const { institution, brand } = config;

  const iconUrl = brand.favicon || brand.logo?.mark?.src || '/icon.png';

  return {
    name: institution.name,
    short_name: institution.shortName || institution.name,
    description:
      institution.description ||
      institution.tagline ||
      'Centro de Memória Digital e Acervo Histórico',
    start_url: '/',
    display: 'standalone',
    background_color: theme.neutralScale[50] || '#ffffff',
    theme_color: theme.brandScale[600] || '#2563eb',
    orientation: 'any',
    icons: [
      {
        src: iconUrl,
        sizes: 'any',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: iconUrl,
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: iconUrl,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    categories: ['education', 'books', 'government', 'history', 'culture'],
  };
}
