import { headers } from 'next/headers';

const PRIVATE_OR_IP_HOST_RE =
  /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]|\d{1,3}(?:\.\d{1,3}){3})(:\d+)?$/i;

/**
 * Verifica se uma URL HTTP/HTTPS aponta para um domínio público válido
 * (descarta endereços IP crus, localhost ou URLs malformadas que quebram
 * canonicals e sitemaps em produção).
 */
export function isPublicHttpUrl(raw?: string | null): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return Boolean(parsed.hostname) && !PRIVATE_OR_IP_HOST_RE.test(parsed.host);
  } catch {
    return false;
  }
}

function normalizeBaseUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, '');
}

/**
 * Resolve a URL pública canônica do portal com prioridade para domínio público real:
 * 1. `institutionUrl` (se for domínio público válido, nunca IP:porta/localhost)
 * 2. Cabeçalhos HTTP da requisição (`x-forwarded-host` / `host` + `x-forwarded-proto`)
 * 3. Variáveis de ambiente `APP_URL` / `NEXT_PUBLIC_SITE_URL`
 * 4. Fallback seguro (`institutionUrl` ou `http://localhost:3000`)
 */
export async function resolvePublicBaseUrl(institutionUrl?: string | null): Promise<string> {
  if (institutionUrl && isPublicHttpUrl(institutionUrl)) {
    return normalizeBaseUrl(institutionUrl);
  }

  try {
    const headerList = await headers();
    const rawHost = headerList.get('x-forwarded-host') || headerList.get('host');
    const host = rawHost?.split(',')[0]?.trim();
    if (host && !PRIVATE_OR_IP_HOST_RE.test(host)) {
      const rawProto = headerList.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase();
      const hasCustomPort = host.includes(':') && !host.endsWith(':443');
      // Proxies HTTPS->HTTP sem X-Forwarded-Proto explícito (ex.: Apache mod_proxy padrão)
      // reportam 'http' internamente para domínios públicos; padroniza HTTPS em produção.
      const proto = hasCustomPort ? rawProto || 'http' : 'https';
      return `${proto}://${host}`;
    }
  } catch {
    // Contextos estáticos ou testes unitários sem `headers()` disponível
  }

  const envUrl = process.env.APP_URL || process.env.NEXT_PUBLIC_SITE_URL;
  if (envUrl && isPublicHttpUrl(envUrl)) {
    return normalizeBaseUrl(envUrl);
  }

  if (institutionUrl && (institutionUrl.startsWith('http://') || institutionUrl.startsWith('https://'))) {
    return normalizeBaseUrl(institutionUrl);
  }

  if (envUrl && (envUrl.startsWith('http://') || envUrl.startsWith('https://'))) {
    return normalizeBaseUrl(envUrl);
  }

  return 'http://localhost:3000';
}

export function toAbsoluteUrl(pathOrUrl: string, baseUrl: string): string {
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
    return pathOrUrl;
  }
  const cleanBase = normalizeBaseUrl(baseUrl);
  return `${cleanBase}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
}

const LEGACY_TRACKING_PARAMS = new Set([
  'personalityid',
  'groupid',
  'from',
  'fbclid',
  'gclid',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
]);

/**
 * Filtra parâmetros de rastreamento legados da V1 (`personalityId`, `groupId`, `from`, UTM)
 * durante redirecionamentos 308 para evitar proliferação de URLs alternativas no Google Search Console.
 */
export function buildCleanRedirectQuery(
  sp: Record<string, string | string[] | undefined>,
  allowedKeys?: ReadonlySet<string>,
): string {
  const query = new URLSearchParams();
  for (const [key, val] of Object.entries(sp)) {
    const lower = key.toLowerCase();
    if (LEGACY_TRACKING_PARAMS.has(lower)) continue;
    if (allowedKeys && !allowedKeys.has(key)) continue;

    if (typeof val === 'string' && val.trim()) {
      query.set(key, val);
    } else if (Array.isArray(val)) {
      for (const entry of val) {
        if (entry.trim()) query.append(key, entry);
      }
    }
  }
  return query.toString();
}

export const DEFAULT_INDEXABLE_ROBOTS = {
  index: true,
  follow: true,
  googleBot: {
    index: true,
    follow: true,
    'max-image-preview': 'large' as const,
    'max-video-preview': -1,
    'max-snippet': -1,
  },
};

export const NOINDEX_FOLLOW_ROBOTS = {
  index: false,
  follow: true,
  googleBot: {
    index: false,
    follow: true,
  },
};
