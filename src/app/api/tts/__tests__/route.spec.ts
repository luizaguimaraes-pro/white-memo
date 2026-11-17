// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { GET } from '../route';
import { resetRateLimit } from '@/lib/security/rate-limiter';

describe('API /api/tts Hardening', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    resetRateLimit('tts:ip:203.0.113.99');
  });

  it('rejeita payload > 500 caracteres com HTTP 400 antes de chamar upstream', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const longText = 'a'.repeat(501);
    const req = new NextRequest(`https://memo.prolab.inf.br/api/tts?text=${longText}`, {
      headers: { 'x-forwarded-for': '203.0.113.99' },
    });

    const res = await GET(req);
    expect(res.status).toBe(400);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('retorna HTTP 429 quando excede 30 requisições por minuto por IP', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      async () => new Response(new Uint8Array([1, 2, 3]), { status: 200 }),
    );

    for (let i = 0; i < 30; i++) {
      const req = new NextRequest('https://memo.prolab.inf.br/api/tts?text=ola', {
        headers: { 'x-forwarded-for': '203.0.113.99' },
      });
      const res = await GET(req);
      expect(res.status).toBe(200);
    }

    const limitedReq = new NextRequest('https://memo.prolab.inf.br/api/tts?text=ola', {
      headers: { 'x-forwarded-for': '203.0.113.99' },
    });
    const limitedRes = await GET(limitedReq);
    expect(limitedRes.status).toBe(429);
    expect(Number(limitedRes.headers.get('Retry-After'))).toBeGreaterThan(0);
  });
});
