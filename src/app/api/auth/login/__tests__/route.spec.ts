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

describe('API /api/auth/login Security', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.ALLOWED_ORIGINS = 'memo.prolab.inf.br';
    resetRateLimit('login:ip:198.51.100.1');
    resetRateLimit('login:acct:198.51.100.1:admin@example.com');
  });

  it('rejeita GET com HTTP 405 Method Not Allowed para impedir credenciais na query string', async () => {
    const res = await GET();
    expect(res.status).toBe(405);
    expect(res.headers.get('Allow')).toBe('POST');
  });

  it('bloqueia CSRF cross-origin com HTTP 403 Forbidden', async () => {
    const req = new NextRequest('https://memo.prolab.inf.br/api/auth/login', {
      method: 'POST',
      headers: {
        host: 'memo.prolab.inf.br',
        origin: 'https://evil.attacker.com',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ email: 'a@b.com', senha: '123' }),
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
    });

    const req = new NextRequest('https://memo.prolab.inf.br/api/auth/login', {
      method: 'POST',
      headers: {
        host: 'memo.prolab.inf.br',
        origin: 'https://memo.prolab.inf.br',
        'x-forwarded-host': 'http://injected.tld/x',
        'x-forwarded-for': '198.51.100.1',
        'content-type': 'application/x-www-form-urlencoded',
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

  it('aplica rate limit HTTP 429 com Retry-After após tentativas repetidas', async () => {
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
          'x-forwarded-for': '198.51.100.1',
          'content-type': 'application/json',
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
        'x-forwarded-for': '198.51.100.1',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ email: 'admin@example.com', senha: 'wrong-9' }),
    });
    const blockedRes = await POST(blockedReq);
    expect(blockedRes.status).toBe(429);
    expect(Number(blockedRes.headers.get('Retry-After'))).toBeGreaterThan(0);
  });
});
