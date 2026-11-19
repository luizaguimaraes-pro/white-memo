import { NextResponse } from 'next/server';
import { getAllowedPublicHosts, sanitizePublicHostHeader } from '@/lib/seo/url';
import { extractClientIp as extractValidatedClientIp } from '@/lib/security/request-ip';

const LOCAL_HOST_RE = /^(localhost|127\.0\.0\.1)(:\d{1,5})?$/i;

/**
 * Extrai e valida o endereço IP do cliente delegando à fonte única de verdade (`request-ip.ts`).
 * Retorna `'unknown'` quando nenhum cabeçalho de IP confiável está presente.
 */
export function extractClientIp(headerReader: { get(name: string): string | null }): string {
  return extractValidatedClientIp(headerReader) ?? 'unknown';
}

function isTrustedOriginUrl(
  rawUrl: string,
  headerReader: { get(name: string): string | null },
  institutionUrl?: string | null,
): boolean {
  if (rawUrl.trim().toLowerCase() === 'null') {
    return false;
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return false;
  }

  const originHost = parsed.host.toLowerCase();
  const originHostname = parsed.hostname.toLowerCase();
  const allowedHosts = getAllowedPublicHosts(institutionUrl);

  if (allowedHosts.size > 0 && (allowedHosts.has(originHost) || allowedHosts.has(originHostname))) {
    return true;
  }

  // Permite localhost/127.0.0.1 em ambiente local quando corresponde ao Host local real
  const requestHost = headerReader.get('host')?.split(',')[0]?.trim().toLowerCase();
  if (requestHost && LOCAL_HOST_RE.test(requestHost) && LOCAL_HOST_RE.test(originHost)) {
    return originHost === requestHost;
  }

  // Fallback para ambientes de teste sem ALLOWED_ORIGINS: exige correspondência estrita com Host válido
  if (allowedHosts.size === 0 && requestHost) {
    const safeReqHost = sanitizePublicHostHeader(requestHost, allowedHosts, {
      requireAllowlist: false,
    });
    return Boolean(safeReqHost && safeReqHost === originHost);
  }

  return false;
}

/**
 * Proteção anti-CSRF para endpoints mutáveis:
 * - Bloqueia `Sec-Fetch-Site: cross-site`
 * - Valida `Origin` (inclusive `Origin: null`) ou `Referer` contra `ALLOWED_ORIGINS` / host local confiável.
 * - Quando `requireOrigin` é `true`, rejeita requisições sem `Origin` e sem `Referer`.
 */
export function verifySameOriginRequest(
  headerReader: { get(name: string): string | null },
  institutionUrl?: string | null,
  options?: { readonly requireOrigin?: boolean },
): boolean {
  const secFetchSite = headerReader.get('sec-fetch-site')?.trim().toLowerCase();
  if (secFetchSite === 'cross-site') {
    return false;
  }

  const origin = headerReader.get('origin');
  if (origin !== null && origin !== undefined) {
    return isTrustedOriginUrl(origin, headerReader, institutionUrl);
  }

  const referer = headerReader.get('referer');
  if (referer) {
    return isTrustedOriginUrl(referer, headerReader, institutionUrl);
  }

  return !options?.requireOrigin;
}

/**
 * Resposta HTTP 429 padronizada com cabeçalho `Retry-After` a partir de `resetMs`.
 */
export function buildRateLimitResponse(resetMs: number, message: string): NextResponse {
  const seconds = Math.max(1, Math.ceil(resetMs / 1000));
  return NextResponse.json(
    { error: message },
    {
      status: 429,
      headers: {
        'Retry-After': String(seconds),
      },
    },
  );
}
