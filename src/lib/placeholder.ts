import { getTenantTheme } from '@/lib/brand/tenant';
import type { MediaType } from '@/generated/prisma';

/**
 * URL da capa provisória de um item ainda não digitalizado.
 *
 * Duas decisões deliberadas:
 *
 *  1. A URL é montada na renderização, não gravada no banco. Capa gerada é
 *     função do tema — gravá-la congelaria a marca antiga dentro dos dados e
 *     um rebranding exigiria reescrever o acervo inteiro.
 *  2. A impressão digital do tema entra como parâmetro. Sem ela, a resposta
 *     `immutable` faria a CDN continuar servindo as cores do cliente anterior.
 */
export async function placeholderFor(title: string, type: MediaType | string = 'DOCUMENTO'): Promise<string> {
  const theme = await getTenantTheme();
  const params = new URLSearchParams({ t: title, k: String(type), v: theme.hash });
  return `/api/placeholder?${params.toString()}`;
}

/** Capa real quando existe; arte gerada na marca do cliente quando não existe. */
export async function coverFor(
  coverUrl: string | null | undefined,
  title: string,
  type: MediaType | string = 'DOCUMENTO',
): Promise<string> {
  return coverUrl ?? placeholderFor(title, type);
}

