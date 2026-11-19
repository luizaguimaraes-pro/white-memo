import { checkRateLimit, type RateLimitResult } from '@/lib/security/rate-limiter';

export const LOGIN_RATE_WINDOW_SECONDS = 900;
export const LOGIN_MAX_PER_IP = 20;
export const LOGIN_MAX_PER_ACCOUNT = 8;

/**
 * Fonte única de verdade (DRY) para rate limiting de autenticação,
 * compartilhada entre `POST /api/auth/login` e a Server Action `src/app/entrar/actions.ts`.
 */
export function checkLoginIpRateLimit(clientIp: string): RateLimitResult {
  return checkRateLimit(`login:ip:${clientIp}`, {
    maxRequests: LOGIN_MAX_PER_IP,
    windowSeconds: LOGIN_RATE_WINDOW_SECONDS,
  });
}

export function checkLoginAccountRateLimit(
  clientIp: string,
  normalizedEmail: string,
): RateLimitResult {
  return checkRateLimit(`login:acct:${clientIp}:${normalizedEmail}`, {
    maxRequests: LOGIN_MAX_PER_ACCOUNT,
    windowSeconds: LOGIN_RATE_WINDOW_SECONDS,
  });
}
