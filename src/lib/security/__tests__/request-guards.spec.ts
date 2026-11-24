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

  it('extractClientIp resiste a spoofing de x-forwarded-for (varredura direita→esquerda), prioriza x-real-ip e usa unknown como fallback', () => {
    // Proxy interno confiável no salto final (10.0.0.1) → retorna o IP público anterior (203.0.113.10)
    expect(
      extractClientIp(new Headers({ 'x-forwarded-for': '203.0.113.10, 10.0.0.1' })),
    ).toBe('203.0.113.10');
    // Atacante injeta IP falso à esquerda e proxy anexa o IP real à direita → ignora IP forjado
    expect(
      extractClientIp(new Headers({ 'x-forwarded-for': '1.2.3.4, 198.51.100.42' })),
    ).toBe('198.51.100.42');
    // x-real-ip tem prioridade sobre x-forwarded-for
    expect(
      extractClientIp(new Headers({ 'x-forwarded-for': '1.2.3.4', 'x-real-ip': '198.51.100.7' })),
    ).toBe('198.51.100.7');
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

    expect(
      verifySameOriginRequest(
        new Headers({
          host: 'memo.prolab.inf.br',
        }),
        undefined,
        { requireOrigin: true },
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
