import { getTenantTheme } from '@/lib/brand/tenant';
import { MediaType } from '@/generated/prisma';
import { isImageMedia } from '@/lib/acervo';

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
export async function placeholderFor(title: string, type: MediaType | string = MediaType.DOCUMENTO): Promise<string> {
  const theme = await getTenantTheme();
  const params = new URLSearchParams({ t: title, k: String(type), v: theme.hash });
  return `/api/placeholder?${params.toString()}`;
}

import { sanitizeLocalMediaUrl } from '@/lib/media/framing';

/**
 * Capa real quando existe e é imagem; arte gerada na marca do cliente quando não existe
 * ou quando o arquivo é um documento (evitando quebra de tags img com PDFs/documentos).
 */
export async function coverFor(
  coverUrl: string | null | undefined,
  title: string,
  type: MediaType | string = MediaType.DOCUMENTO,
): Promise<string> {
  const clean = sanitizeLocalMediaUrl(coverUrl);
  if (!clean || !clean.trim() || !isImageMedia(undefined, clean)) {
    return placeholderFor(title, type);
  }
  return clean;
}

