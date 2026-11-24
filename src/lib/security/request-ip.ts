import 'server-only';
import { isIP } from 'node:net';
import { headers } from 'next/headers';

/**
 * Lista priorizada de cabeçalhos proxy e edge para resolução confiável do endereço IP do cliente.
 */
const IP_HEADER_CANDIDATES = [
  'cf-connecting-ip',     // Cloudflare
  'x-real-ip',            // Nginx / Ingress / Envoy
  'x-client-ip',          // Apache / proxies legados
  'fastly-client-ip',     // Fastly CDN
  'true-client-ip',       // Akamai / Cloudflare Enterprise
  'x-forwarded-for',      // Standard multi-hop proxy
] as const;

/**
 * Sanitiza e valida uma string candidata a endereço IPv4 ou IPv6.
 * Remove portas opcionais (ex: "192.0.2.1:8080" ou "[2001:db8::1]:8080").
 */
export function sanitizeAndValidateIp(rawCandidate: string | null | undefined): string | null {
  if (!rawCandidate) return null;

  const trimmed = rawCandidate.trim();
  if (!trimmed) return null;

  // Trata formato IPv6 com colchetes e porta: [2001:db8::1]:8080
  const ipv6BracketMatch = /^\[([a-fA-F0-9:]+)\](?::\d+)?$/.exec(trimmed);
  if (ipv6BracketMatch) {
    const ipv6 = ipv6BracketMatch[1];
    return isIP(ipv6) === 6 ? ipv6 : null;
  }

  // Trata formato IPv4 com porta: 192.0.2.1:8080
  const ipv4PortMatch = /^(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})(?::\d+)?$/.exec(trimmed);
  if (ipv4PortMatch) {
    const ipv4 = ipv4PortMatch[1];
    return isIP(ipv4) === 4 ? ipv4 : null;
  }

  // Validação direta sem porta
  const ipVersion = isIP(trimmed);
  return ipVersion === 4 || ipVersion === 6 ? trimmed : null;
}

const PRIVATE_OR_LOOPBACK_IP_RE =
  /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.|169\.254\.|0\.|::1$|fc[0-9a-f]{2}:|fd[0-9a-f]{2}:|fe80:)/i;

function isPrivateOrLoopbackIp(ip: string): boolean {
  const normalized = ip.toLowerCase().replace(/^::ffff:/, '');
  return PRIVATE_OR_LOOPBACK_IP_RE.test(normalized);
}

/**
 * Extrai e valida o IP real do cliente a partir de uma instância de Headers (Request ou Next.js).
 *
 * Para `x-forwarded-for`, percorre da DIREITA para a ESQUERDA (onde proxies confiáveis como
 * Apache/Nginx anexam o IP real do peer TCP), ignorando saltos privados/loopback internos.
 * Isso impede bypass de rate limit via spoofing do primeiro valor do cabeçalho pelo cliente.
 *
 * Retorna null se nenhum IP válido for detectado (sem fallback arbitrário para localhost).
 */
export function extractClientIp(headersSource: Headers | { get(name: string): string | null }): string | null {
  for (const headerName of IP_HEADER_CANDIDATES) {
    const headerValue = headersSource.get(headerName);
    if (!headerValue) continue;

    if (headerName === 'x-forwarded-for') {
      const candidates = headerValue.split(',');
      let rightmostValid: string | null = null;
      for (let i = candidates.length - 1; i >= 0; i--) {
        const validIp = sanitizeAndValidateIp(candidates[i]);
        if (!validIp) continue;
        if (!rightmostValid) {
          rightmostValid = validIp;
        }
        if (!isPrivateOrLoopbackIp(validIp)) {
          return validIp;
        }
      }
      if (rightmostValid) {
        return rightmostValid;
      }
    } else {
      const validIp = sanitizeAndValidateIp(headerValue);
      if (validIp) return validIp;
    }
  }

  return null;
}

/**
 * Extrai o endereço IP da requisição atual no contexto de Server Actions / Server Components do Next.js.
 */
export async function getClientIpFromRequest(): Promise<string | null> {
  try {
    const requestHeaders = await headers();
    return extractClientIp(requestHeaders);
  } catch {
    // Contextos sem requisição ativa (ex: testes unitários ou jobs em background)
    return null;
  }
}
