import 'server-only';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { logger } from '@/lib/logger';

/**
 * Verifica se um endereço IPv4 pertence a faixas privadas, de loopback,
 * de link-local ou reservadas para infraestrutura interna.
 */
export function isPrivateOrReservedIPv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((p) => isNaN(p) || p < 0 || p > 255)) {
    return true; // Inválido = bloqueado defensivamente
  }

  const [a, b] = parts;

  // 0.0.0.0/8 (Rede atual)
  if (a === 0) return true;

  // 10.0.0.0/8 (Rede Privada RFC 1918)
  if (a === 10) return true;

  // 100.64.0.0/10 (Carrier-grade NAT)
  if (a === 100 && b >= 64 && b <= 127) return true;

  // 127.0.0.0/8 (Loopback)
  if (a === 127) return true;

  // 169.254.0.0/16 (Link-Local, Metadados de Nuvem AWS/GCP/Azure)
  if (a === 169 && b === 254) return true;

  // 172.16.0.0/12 (Rede Privada RFC 1918: 172.16.x.x a 172.31.x.x)
  if (a === 172 && b >= 16 && b <= 31) return true;

  // 192.0.0.0/24 (Atribuições de protocolo IETF)
  if (a === 192 && b === 0 && parts[2] === 0) return true;

  // 192.0.2.0/24 (TEST-NET-1)
  if (a === 192 && b === 0 && parts[2] === 2) return true;

  // 192.168.0.0/16 (Rede Privada RFC 1918)
  if (a === 192 && b === 168) return true;

  // 198.18.0.0/15 (Benchmarking de rede)
  if (a === 198 && (b === 18 || b === 19)) return true;

  // 198.51.100.0/24 (TEST-NET-2)
  if (a === 198 && b === 51 && parts[2] === 100) return true;

  // 203.0.113.0/24 (TEST-NET-3)
  if (a === 203 && b === 0 && parts[2] === 113) return true;

  // 224.0.0.0/4 (Multicast: 224.0.0.0 a 239.255.255.255)
  if (a >= 224 && a <= 239) return true;

  // 240.0.0.0/4 (Reservado para uso futuro: 240.0.0.0 a 255.255.255.254)
  if (a >= 240) return true;

  return false;
}

/**
 * Verifica se um endereço IPv6 pertence a faixas privadas, de loopback,
 * de link-local ou reservadas.
 */
export function isPrivateOrReservedIPv6(ip: string): boolean {
  const normalized = ip.toLowerCase().trim();

  // :: (Não especificado)
  if (normalized === '::' || normalized === '0:0:0:0:0:0:0:0') return true;

  // ::1 (Loopback)
  if (normalized === '::1' || normalized === '0:0:0:0:0:0:0:1') return true;

  // IPv4-mapped IPv6 (ex: ::ffff:127.0.0.1 ou ::ffff:7f00:1)
  if (normalized.startsWith('::ffff:')) {
    const ipv4Part = normalized.slice(7);
    if (ipv4Part.includes('.')) {
      return isPrivateOrReservedIPv4(ipv4Part);
    }
    return true; // Formato não padrão bloqueado
  }

  // fc00::/7 (Endereço local único ULA - equivalente privado)
  if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true;

  // fe80::/10 (Link-Local unicast)
  if (
    normalized.startsWith('fe8') ||
    normalized.startsWith('fe9') ||
    normalized.startsWith('fea') ||
    normalized.startsWith('feb')
  ) {
    return true;
  }

  // ff00::/8 (Multicast)
  if (normalized.startsWith('ff')) return true;

  // 2001:db8::/32 (Documentação)
  if (normalized.startsWith('2001:db8:') || normalized.startsWith('2001:0db8:')) return true;

  return false;
}

/**
 * Verifica se um endereço IP (IPv4 ou IPv6) é privado ou reservado.
 */
export function isPrivateOrReservedIp(ip: string): boolean {
  const version = isIP(ip);
  if (version === 4) return isPrivateOrReservedIPv4(ip);
  if (version === 6) return isPrivateOrReservedIPv6(ip);
  return true; // Inválido = bloqueado defensivamente
}

export interface SafeUrlResult {
  readonly safe: boolean;
  readonly error?: string;
  readonly url?: URL;
  readonly resolvedIps?: string[];
}

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'minio',
  'postgres',
  'postgresql',
  'database',
  'redis',
]);

const BLOCKED_DOMAIN_SUFFIXES = [
  '.local',
  '.internal',
  '.lan',
  '.home',
  '.corp',
  '.intranet',
];

/**
 * Valida minuciosamente se uma URL externa é segura para emissão de requisições HTTP/HTTPS,
 * prevenindo ataques de Server-Side Request Forgery (SSRF).
 *
 * Regras:
 * 1. Somente protocolos 'http:' e 'https:' são permitidos.
 * 2. Credenciais de usuário/senha embutidas na URL são sumariamente rejeitadas.
 * 3. Nomes de host proibidos (localhost, nomes de serviços internos docker) são bloqueados.
 * 4. O hostname é resolvido via DNS antes de qualquer conexão HTTP. Se qualquer IP resolvido
 *    pertencer a redes privadas (RFC 1918), loopback ou metadados de nuvem (169.254.169.254),
 *    a requisição é abortada e auditada com logger de segurança.
 */
export async function validateSafeExternalUrl(rawUrl: string): Promise<SafeUrlResult> {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { safe: false, error: 'URL vazia ou não informada.' };
  }

  let parsed: URL;
  try {
    const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed);
    const withProto = hasScheme ? trimmed : `https://${trimmed}`;
    parsed = new URL(withProto);
  } catch {
    return { safe: false, error: 'Formato de URL inválido.' };
  }

  // 1. Protocolo estrito
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { safe: false, error: `Protocolo '${parsed.protocol}' não permitido para download externo.` };
  }

  // 2. Rejeitar credenciais embutidas na URL (ex: https://user:pass@evil.com)
  if (parsed.username || parsed.password) {
    return { safe: false, error: 'URLs contendo credenciais de autenticação são proibidas.' };
  }

  const hostname = parsed.hostname.toLowerCase().trim();

  // 3. Bloqueio de hostnames conhecidos e sufixos de rede interna
  if (BLOCKED_HOSTNAMES.has(hostname)) {
    logger.warn({ hostname, url: rawUrl }, '[SSRF Guard] Tentativa de acesso a hostname local bloqueada');
    return { safe: false, error: `Acesso ao host '${hostname}' não é permitido por política de segurança.` };
  }

  if (BLOCKED_DOMAIN_SUFFIXES.some((suffix) => hostname.endsWith(suffix))) {
    logger.warn({ hostname, url: rawUrl }, '[SSRF Guard] Tentativa de acesso a domínio interno bloqueada');
    return { safe: false, error: `Domínios de rede interna ('${hostname}') são bloqueados.` };
  }

  // 4. Se o hostname já for um IP direto, validar imediatamente
  if (isIP(hostname)) {
    if (isPrivateOrReservedIp(hostname)) {
      logger.warn({ ip: hostname, url: rawUrl }, '[SSRF Guard] Tentativa de acesso a IP privado bloqueada');
      return { safe: false, error: `O endereço IP '${hostname}' pertence a uma faixa privada ou reservada.` };
    }
    return { safe: true, url: parsed, resolvedIps: [hostname] };
  }

  // 5. Resolução de DNS prévia para inspecionar todos os IPs de destino
  try {
    const records = await lookup(hostname, { all: true });
    if (!records || records.length === 0) {
      return { safe: false, error: `Não foi possível resolver o endereço do host '${hostname}'.` };
    }

    const resolvedIps = records.map((r) => r.address);

    for (const ip of resolvedIps) {
      if (isPrivateOrReservedIp(ip)) {
        logger.warn(
          { hostname, ip, url: rawUrl },
          '[SSRF Guard] Hostname resolveu para IP privado ou reservado — requisição abortada'
        );
        return {
          safe: false,
          error: `O host '${hostname}' resolve para endereço restrito (${ip}). Requisição bloqueada.`,
          resolvedIps,
        };
      }
    }

    return { safe: true, url: parsed, resolvedIps };
  } catch (dnsErr: unknown) {
    const msg = dnsErr instanceof Error ? dnsErr.message : String(dnsErr);
    logger.warn({ hostname, err: msg }, '[SSRF Guard] Falha na resolução de DNS para validação');
    return { safe: false, error: `Falha na resolução de DNS para '${hostname}': ${msg}` };
  }
}
