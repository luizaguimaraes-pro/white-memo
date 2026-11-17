// @vitest-environment node
import { describe, it, expect, beforeEach } from 'vitest';
import {
  extractClientIp,
  verifySameOriginRequest,
  buildRateLimitResponse,
} from '../request-guards';

describe('Security Request Guards', () => {
  beforeEach(() => {
    delete process.env.ALLOWED_ORIGINS;
  });

  it('extractClientIp prioriza o primeiro IP de x-forwarded-for e usa unknown como fallback', () => {
    expect(
      extractClientIp(new Headers({ 'x-forwarded-for': '203.0.113.10, 10.0.0.1', 'x-real-ip': '10.0.0.2' })),
    ).toBe('203.0.113.10');
    expect(extractClientIp(new Headers({ 'x-real-ip': '198.51.100.7' }))).toBe('198.51.100.7');
    expect(extractClientIp(new Headers())).toBe('unknown');
  });

  it('verifySameOriginRequest bloqueia Sec-Fetch-Site=cross-site, Origin=null e origens externas', () => {
    process.env.ALLOWED_ORIGINS = 'memo.prolab.inf.br';

    expect(
      verifySameOriginRequest(
        new Headers({
          host: 'memo.prolab.inf.br',
          origin: 'https://memo.prolab.inf.br',
          'sec-fetch-site': 'same-origin',
        }),
      ),
    ).toBe(true);

    expect(
      verifySameOriginRequest(
        new Headers({
          host: 'memo.prolab.inf.br',
          origin: 'https://evil.attacker.com',
        }),
      ),
    ).toBe(false);

    expect(
      verifySameOriginRequest(
        new Headers({
          host: 'memo.prolab.inf.br',
          origin: 'null',
        }),
      ),
    ).toBe(false);

    expect(
      verifySameOriginRequest(
        new Headers({
          host: 'memo.prolab.inf.br',
          'sec-fetch-site': 'cross-site',
        }),
      ),
    ).toBe(false);

    expect(
      verifySameOriginRequest(
        new Headers({
          host: 'memo.prolab.inf.br',
          referer: 'https://evil.attacker.com/phish.html',
        }),
      ),
    ).toBe(false);
  });

  it('buildRateLimitResponse retorna 429 com Retry-After em segundos a partir de resetMs', async () => {
    const res = buildRateLimitResponse(41_200, 'Muitas tentativas.');
    expect(res.status).toBe(429);
    expect(res.headers.get('Retry-After')).toBe('42');
    await expect(res.json()).resolves.toEqual({ error: 'Muitas tentativas.' });
  });
});
