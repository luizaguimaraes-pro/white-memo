import { headers } from 'next/headers';

const PRIVATE_OR_IP_HOST_RE =
  /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]|\d{1,3}(?:\.\d{1,3}){3})(:\d+)?$/i;

// Aceita estritamente hostname[:porta] sem esquemas, credenciais, barras ou caracteres de controle
const SAFE_HOST_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+(?::\d{1,5})?$/i;
const LOCAL_SAFE_HOST_RE = /^(localhost|127\.0\.0\.1)(:\d{1,5})?$/i;

function normalizeBaseUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, '');
}

function addHostFromEntry(target: Set<string>, rawEntry?: string | null): void {
  if (!rawEntry) return;
  const trimmed = rawEntry.trim();
  if (!trimmed) return;
  try {
    const parsed = trimmed.includes('://') ? new URL(trimmed) : new URL(`https://${trimmed}`);
    if (!parsed.hostname || PRIVATE_OR_IP_HOST_RE.test(parsed.host)) return;
    target.add(parsed.host.toLowerCase());
    target.add(parsed.hostname.toLowerCase());
  } catch {
    // Entrada inválida ignorada para evitar poluição da allowlist
  }
}

/**
 * Monta a allowlist de hosts públicos confiáveis a partir de `ALLOWED_ORIGINS`,
 * variáveis de ambiente da aplicação (`APP_URL`, `NEXT_PUBLIC_SITE_URL`, `NEXTAUTH_URL`)
 * e opcionalmente `institutionUrl`.
 */
export function getAllowedPublicHosts(institutionUrl?: string | null): Set<string> {
  const allowed = new Set<string>();
  const envOrigins = process.env.ALLOWED_ORIGINS?.split(',') ?? [];
  for (const entry of envOrigins) {
    addHostFromEntry(allowed, entry);
  }
  addHostFromEntry(allowed, process.env.APP_URL);
  addHostFromEntry(allowed, process.env.NEXT_PUBLIC_SITE_URL);
  addHostFromEntry(allowed, process.env.NEXTAUTH_URL);
  addHostFromEntry(allowed, institutionUrl);
  return allowed;
}

/**
 * Valida cabeçalho `Host` / `X-Forwarded-Host` contra sintaxe estrita e allowlist pública.
 * Bloqueia Host Header Injection (`http://evil.tld/x`, CRLF, `@`, barras ou domínios estranhos).
 *
 * Quando `requireAllowlist` é `true` (padrão para `X-Forwarded-Host` e para produção),
 * falha fechado (fail-closed) caso a allowlist esteja vazia.
 */
export function sanitizePublicHostHeader(
  rawHeader: string | null | undefined,
  allowedHosts: ReadonlySet<string>,
  options?: { readonly requireAllowlist?: boolean },
): string | null {
  if (!rawHeader) return null;
  const candidate = rawHeader.split(',')[0]?.trim().toLowerCase() ?? '';
  if (!candidate || !SAFE_HOST_RE.test(candidate) || PRIVATE_OR_IP_HOST_RE.test(candidate)) {
    return null;
  }

  const requireAllowlist = options?.requireAllowlist ?? true;
  if (requireAllowlist && allowedHosts.size === 0) {
    return null;
  }

  const hostname = candidate.split(':')[0];
  if (allowedHosts.size > 0 && !allowedHosts.has(candidate) && !allowedHosts.has(hostname)) {
    return null;
  }
  return candidate;
}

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

function getFallbackAllowedBaseUrl(allowedHosts: ReadonlySet<string>): string | null {
  for (const entry of process.env.ALLOWED_ORIGINS?.split(',') ?? []) {
    const trimmed = entry.trim();
    if (!trimmed) continue;
    try {
      const parsed = trimmed.includes('://') ? new URL(trimmed) : new URL(`https://${trimmed}`);
      if (!PRIVATE_OR_IP_HOST_RE.test(parsed.host)) {
        return `https://${parsed.host.toLowerCase()}`;
      }
    } catch {
      // ignora entrada inválida
    }
  }
  const firstPublic = Array.from(allowedHosts).find((h) => !PRIVATE_OR_IP_HOST_RE.test(h));
  return firstPublic ? `https://${firstPublic}` : null;
}

/**
 * Resolve a origem pública confiável a partir de um leitor de headers (NextRequest ou Headers).
 * - `x-forwarded-host` NUNCA é aceito sem allowlist explícita (fail-closed contra Host Header Injection).
 * - `host` exige allowlist em produção ou quando configurada.
 */
export function resolveTrustedPublicOrigin(
  headerReader: { get(name: string): string | null },
  institutionUrl?: string | null,
): string | null {
  const allowedHosts = getAllowedPublicHosts(institutionUrl);
  const isProduction = process.env.NODE_ENV === 'production';

  const candidate =
    sanitizePublicHostHeader(headerReader.get('x-forwarded-host'), allowedHosts, {
      requireAllowlist: true,
    }) ||
    sanitizePublicHostHeader(headerReader.get('host'), allowedHosts, {
      requireAllowlist: isProduction,
    });

  if (candidate) {
    const rawProto = headerReader.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase();
    const hasCustomPort = candidate.includes(':') && !candidate.endsWith(':443');
    // Proxies HTTPS->HTTP sem X-Forwarded-Proto explícito (ex.: Apache mod_proxy padrão)
    // reportam 'http' internamente para domínios públicos; padroniza HTTPS em produção.
    const proto = hasCustomPort && rawProto === 'http' ? 'http' : 'https';
    return `${proto}://${candidate}`;
  }

  return null;
}

/**
 * Resolve a origem segura para redirecionamentos de uma requisição HTTP (ex.: `/api/auth/login`, `proxy.ts`),
 * impedindo envenenamento por `X-Forwarded-Host` ou `Host` maliciosos.
 */
export function resolveTrustedRequestOrigin(
  headerReader: { get(name: string): string | null },
  institutionUrl?: string | null,
): string {
  const publicOrigin = resolveTrustedPublicOrigin(headerReader, institutionUrl);
  if (publicOrigin) return publicOrigin;

  const allowedHosts = getAllowedPublicHosts(institutionUrl);
  const envUrl = process.env.APP_URL || process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXTAUTH_URL;
  if (envUrl && isPublicHttpUrl(envUrl)) {
    return normalizeBaseUrl(envUrl);
  }

  const allowedFallback = getFallbackAllowedBaseUrl(allowedHosts);
  if (allowedFallback) return allowedFallback;

  const localHost = headerReader.get('host')?.split(',')[0]?.trim().toLowerCase();
  if (localHost && LOCAL_SAFE_HOST_RE.test(localHost)) {
    return `http://${localHost}`;
  }

  return 'http://localhost:3000';
}

/**
 * Resolve a URL pública canônica do portal com prioridade para domínio público real:
 * 1. `institutionUrl` (se for domínio público válido, nunca IP:porta/localhost)
 * 2. Cabeçalhos HTTP validados contra sintaxe estrita + allowlist (`ALLOWED_ORIGINS`)
 * 3. Variáveis de ambiente (`APP_URL` / `NEXT_PUBLIC_SITE_URL`) ou primeiro domínio em `ALLOWED_ORIGINS`
 * 4. Fallback seguro (`institutionUrl` ou `http://localhost:3000`)
 */
export async function resolvePublicBaseUrl(institutionUrl?: string | null): Promise<string> {
  if (institutionUrl && isPublicHttpUrl(institutionUrl)) {
    return normalizeBaseUrl(institutionUrl);
  }

  try {
    const headerList = await headers();
    const origin = resolveTrustedPublicOrigin(headerList, institutionUrl);
    if (origin) {
      return origin;
    }
  } catch {
    // Contextos estáticos ou testes unitários sem `headers()` disponível
  }

  const envUrl = process.env.APP_URL || process.env.NEXT_PUBLIC_SITE_URL;
  if (envUrl && isPublicHttpUrl(envUrl)) {
    return normalizeBaseUrl(envUrl);
  }

  const allowedFallback = getFallbackAllowedBaseUrl(getAllowedPublicHosts(institutionUrl));
  if (allowedFallback) {
    return allowedFallback;
  }

  // Nunca vaza IP público/interno (ex.: http://84.247.172.245:3010) em robots.txt, sitemap.xml ou canonicals.
  if (institutionUrl && isPublicHttpUrl(institutionUrl)) {
    return normalizeBaseUrl(institutionUrl);
  }

  if (envUrl && isPublicHttpUrl(envUrl)) {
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
