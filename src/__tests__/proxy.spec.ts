// @vitest-environment node
import { describe, it, expect, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { SignJWT } from 'jose';
import { proxy } from '../proxy';

describe('Next.js Security Proxy (src/proxy.ts)', () => {
  const SECRET = 'super-secret-jwt-key-with-at-least-32-characters';

  beforeEach(() => {
    process.env.AUTH_SECRET = SECRET;
    process.env.ALLOWED_ORIGINS = 'memo.prolab.inf.br';
  });

  it('retorna 404 para /.DS_Store, /.env e caminhos ocultos em subdiretórios, preservando /.well-known/', async () => {
    const dsStoreRes = await proxy(new NextRequest('https://memo.prolab.inf.br/.DS_Store'));
    expect(dsStoreRes.status).toBe(404);

    const encodedRes = await proxy(new NextRequest('https://memo.prolab.inf.br/%2eDS_Store'));
    expect(encodedRes.status).toBe(404);

    const nestedEnvRes = await proxy(new NextRequest('https://memo.prolab.inf.br/uploads/.env'));
    expect(nestedEnvRes.status).toBe(404);

    const acmeRes = await proxy(
      new NextRequest('https://memo.prolab.inf.br/.well-known/acme-challenge/token'),
    );
    expect(acmeRes.status).toBe(200);
  });

  it('bloqueia /admin sem sessão antes da renderização RSC e ignora X-Forwarded-Host injetado', async () => {
    const req = new NextRequest('https://memo.prolab.inf.br/admin/itens', {
      headers: {
        host: 'memo.prolab.inf.br',
        'x-forwarded-host': 'http://evil.attacker.tld/phish',
      },
    });
    const res = await proxy(req);
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe(
      'https://memo.prolab.inf.br/entrar?proximo=%2Fadmin%2Fitens',
    );
    expect(await res.text()).toBe('');
  });

  it('retorna 401 em /api/admin/* sem sessão válida e permite /admin com JWT válido', async () => {
    const apiRes = await proxy(new NextRequest('https://memo.prolab.inf.br/api/admin/items'));
    expect(apiRes.status).toBe(401);

    const token = await new SignJWT({ sub: 'user_123' })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('1h')
      .sign(new TextEncoder().encode(SECRET));

    const authedReq = new NextRequest('https://memo.prolab.inf.br/admin', {
      headers: {
        cookie: `memo_session=${token}`,
      },
    });
    const authedRes = await proxy(authedReq);
    expect(authedRes.status).toBe(200);
  });

  it('bloqueia usuário CONSULTA já na borda em /admin (307) e /api/admin/* (403) e emite cookie anti-CSRF em GET /entrar', async () => {
    const consultaToken = await new SignJWT({ sub: 'user_consulta', role: 'CONSULTA' })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('1h')
      .sign(new TextEncoder().encode(SECRET));

    const adminPageRes = await proxy(
      new NextRequest('https://memo.prolab.inf.br/admin/itens', {
        headers: {
          host: 'memo.prolab.inf.br',
          cookie: `memo_session=${consultaToken}`,
        },
      }),
    );
    expect(adminPageRes.status).toBe(307);
    expect(adminPageRes.headers.get('location')).toBe('https://memo.prolab.inf.br/?erro=permissao');

    const adminApiRes = await proxy(
      new NextRequest('https://memo.prolab.inf.br/api/admin/queue', {
        headers: {
          host: 'memo.prolab.inf.br',
          cookie: `memo_session=${consultaToken}`,
        },
      }),
    );
    expect(adminApiRes.status).toBe(403);

    const loginPageRes = await proxy(new NextRequest('https://memo.prolab.inf.br/entrar'));
    expect(loginPageRes.status).toBe(200);
    expect(loginPageRes.cookies.get('memo_csrf')?.value).toContain('.');
  });

  it('retorna 405 em POST avulso sem Next-Action para /cadastro e 403 se cross-origin', async () => {
    const crossOrigin = await proxy(
      new NextRequest('https://memo.prolab.inf.br/cadastro', {
        method: 'POST',
        headers: {
          host: 'memo.prolab.inf.br',
          origin: 'https://evil.com',
        },
      }),
    );
    expect(crossOrigin.status).toBe(403);

    const rawPost = await proxy(
      new NextRequest('https://memo.prolab.inf.br/cadastro', {
        method: 'POST',
        headers: {
          host: 'memo.prolab.inf.br',
          origin: 'https://memo.prolab.inf.br',
        },
      }),
    );
    expect(rawPost.status).toBe(405);
  });
});
