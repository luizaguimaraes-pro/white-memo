/**
 * Rota estática vence rota dinâmica no Next. Uma página com slug `busca`
 * simplesmente não abriria, e o curador não teria como descobrir por quê —
 * por isso a recusa acontece no cadastro, com mensagem, e não no deploy.
 */
export const RESERVED_SLUGS = new Set([
  'admin',
  'api',
  'busca',
  'c',
  'g',
  'p',
  'item',
  'contribuir',
  'linha-do-tempo',
  'entrar',
  'cadastro',
  'confirmar-conta',
  'esqueci-senha',
  'redefinir-senha',
  'sitemap.xml',
  'robots.txt',
  'manifest.webmanifest',
  'favicon.ico',
]);

/**
 * Verifica se um slug é reservado pelo sistema operacional/rotas estáticas.
 */
export function isReservedSlug(slug: string): boolean {
  if (!slug) return false;
  return RESERVED_SLUGS.has(slug.toLowerCase().trim());
}
