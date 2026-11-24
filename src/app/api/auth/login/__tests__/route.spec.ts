// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const authMock = vi.hoisted(() => ({
  authenticateWithBruteForceProtection: vi.fn(),
  createSession: vi.fn(),
  audit: vi.fn(),
  AuditAction: { LOGIN: 'LOGIN' },
  AuditEntity: { User: 'User' },
}));
vi.mock('@/lib/auth', () => authMock);

import { POST, GET } from '../route';
import { resetRateLimit } from '@/lib/security/rate-limiter';
import { CSRF_COOKIE_NAME, CSRF_HEADER_NAME, generateCsrfToken } from '@/lib/security/csrf';

describe('API /api/auth/login Security', () => {
  let csrfToken: string;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.AUTH_SECRET = 'test-login-secret-key-with-at-least-32-chars!!';
    process.env.ALLOWED_ORIGINS = 'memo.prolab.inf.br';
    csrfToken = generateCsrfToken();
    resetRateLimit('login:ip:198.51.100.1');
    resetRateLimit('login:acct:198.51.100.1:admin@example.com');
  });

  it('rejeita GET com HTTP 405 Method Not Allowed para impedir credenciais na query string', async () => {
    const res = await GET();
    expect(res.status).toBe(405);
    expect(res.headers.get('Allow')).toBe('POST');
  });

  it('bloqueia CSRF cross-origin e requisições sem Origin/Referer com HTTP 403 Forbidden', async () => {
    const crossOriginReq = new NextRequest('https://memo.prolab.inf.br/api/auth/login', {
      method: 'POST',
      headers: {
        host: 'memo.prolab.inf.br',
        origin: 'https://evil.attacker.com',
        'content-type': 'application/json',
        cookie: `${CSRF_COOKIE_NAME}=${csrfToken}`,
        [CSRF_HEADER_NAME]: csrfToken,
      },
      body: JSON.stringify({ email: 'a@b.com', senha: '123' }),
    });
    const crossOriginRes = await POST(crossOriginReq);
    expect(crossOriginRes.status).toBe(403);

    const noOriginReq = new NextRequest('https://memo.prolab.inf.br/api/auth/login', {
      method: 'POST',
      headers: {
        host: 'memo.prolab.inf.br',
        'content-type': 'application/json',
        cookie: `${CSRF_COOKIE_NAME}=${csrfToken}`,
        [CSRF_HEADER_NAME]: csrfToken,
      },
      body: JSON.stringify({ email: 'a@b.com', senha: '123' }),
    });
    const noOriginRes = await POST(noOriginReq);
    expect(noOriginRes.status).toBe(403);
    expect(authMock.authenticateWithBruteForceProtection).not.toHaveBeenCalled();
  });

  it('rejeita POST sem token anti-CSRF válido (Signed Double-Submit Cookie) com HTTP 403', async () => {
    const req = new NextRequest('https://memo.prolab.inf.br/api/auth/login', {
      method: 'POST',
      headers: {
        host: 'memo.prolab.inf.br',
        origin: 'https://memo.prolab.inf.br',
        'x-forwarded-for': '198.51.100.1',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ email: 'admin@example.com', senha: '123' }),
    });
    const res = await POST(req);
    expect(res.status).toBe(403);
    expect(authMock.authenticateWithBruteForceProtection).not.toHaveBeenCalled();
  });

  it('não ecoa email na URL nem aceita X-Forwarded-Host no redirect 303 em erro de formulário', async () => {
    authMock.authenticateWithBruteForceProtection.mockResolvedValue({
      success: false,
      error: 'E-mail ou senha incorretos.',
    });

    const form = new URLSearchParams({
      email: 'vitima@prolab.inf.br',
      senha: 'errada',
      proximo: 'https://evil.com/phish',
      csrfToken,
    });

    const req = new NextRequest('https://memo.prolab.inf.br/api/auth/login', {
      method: 'POST',
      headers: {
        host: 'memo.prolab.inf.br',
        origin: 'https://memo.prolab.inf.br',
        'x-forwarded-host': 'http://injected.tld/x',
        'x-forwarded-for': '198.51.100.1',
        'content-type': 'application/x-www-form-urlencoded',
        cookie: `${CSRF_COOKIE_NAME}=${csrfToken}`,
      },
      body: form.toString(),
    });

    const res = await POST(req);
    expect(res.status).toBe(303);
    const loc = res.headers.get('location') ?? '';
    expect(loc.startsWith('https://memo.prolab.inf.br/entrar?error=')).toBe(true);
    expect(loc).not.toContain('vitima@prolab.inf.br');
    expect(loc).not.toContain('injected.tld');
  });

  it('aplica rate limit HTTP 429 mesmo com rotação forjada no primeiro IP de X-Forwarded-For', async () => {
    authMock.authenticateWithBruteForceProtection.mockResolvedValue({
      success: false,
      error: 'E-mail ou senha incorretos.',
    });

    for (let i = 0; i < 8; i++) {
      const req = new NextRequest('https://memo.prolab.inf.br/api/auth/login', {
        method: 'POST',
        headers: {
          host: 'memo.prolab.inf.br',
          origin: 'https://memo.prolab.inf.br',
          // Atacante varia IP falso à esquerda; proxy anexa o IP real (198.51.100.1) à direita
          'x-forwarded-for': `203.0.113.${i + 1}, 198.51.100.1`,
          'content-type': 'application/json',
          cookie: `${CSRF_COOKIE_NAME}=${csrfToken}`,
          [CSRF_HEADER_NAME]: csrfToken,
        },
        body: JSON.stringify({ email: 'admin@example.com', senha: `wrong-${i}` }),
      });
      const res = await POST(req);
      expect(res.status).toBe(401);
    }

    const blockedReq = new NextRequest('https://memo.prolab.inf.br/api/auth/login', {
      method: 'POST',
      headers: {
        host: 'memo.prolab.inf.br',
        origin: 'https://memo.prolab.inf.br',
        'x-forwarded-for': '203.0.113.99, 198.51.100.1',
        'content-type': 'application/json',
        cookie: `${CSRF_COOKIE_NAME}=${csrfToken}`,
        [CSRF_HEADER_NAME]: csrfToken,
      },
      body: JSON.stringify({ email: 'admin@example.com', senha: 'wrong-9' }),
    });
    const blockedRes = await POST(blockedReq);
    expect(blockedRes.status).toBe(429);
    expect(Number(blockedRes.headers.get('Retry-After'))).toBeGreaterThan(0);
  });
});
