import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { resolveTrustedRequestOrigin } from '@/lib/seo/url';
import { sanitizeRedirectUrl } from '@/lib/utils/navigation';
import { verifySameOriginRequest } from '@/lib/security/request-guards';
import {
  CSRF_COOKIE_NAME,
  CSRF_HEADER_NAME,
  generateCsrfToken,
  getCsrfCookieOptions,
  isValidSignedCsrfToken,
} from '@/lib/security/csrf';

const SESSION_COOKIE_NAME = 'memo_session';

function hasHiddenPathSegment(pathname: string): boolean {
  if (pathname === '/.well-known' || pathname.startsWith('/.well-known/')) {
    return false;
  }
  let decoded = pathname;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    // URL malformada com encoding inválido em segmento oculto também é rejeitada se houver ponto inicial
  }
  return decoded
    .split('/')
    .some((segment) => segment.length > 0 && segment.startsWith('.'));
}

interface VerifiedEdgeSession {
  readonly sub: string;
  readonly role?: string;
}

async function verifySessionJwt(request: NextRequest): Promise<VerifiedEdgeSession | null> {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const secret = process.env.AUTH_SECRET;
  if (!token || !secret || secret.length < 32) {
    return null;
  }
  try {
    const { payload } = await jwtVerify(
      token,
      new TextEncoder().encode(secret),
      { algorithms: ['HS256'] },
    );
    if (typeof payload.sub !== 'string' || payload.sub.length === 0) {
      return null;
    }
    return {
      sub: payload.sub,
      role: typeof payload.role === 'string' ? payload.role : undefined,
    };
  } catch {
    return null;
  }
}

function isProtectedAdminPath(pathname: string): boolean {
  return (
    pathname === '/admin' ||
    pathname.startsWith('/admin/') ||
    pathname.startsWith('/api/admin/')
  );
}

/**
 * Proxy de borda do Next.js 16 (`src/proxy.ts`):
 * - Bloqueia acesso a arquivos ocultos/metadados (`.DS_Store`, `.env`, `.git`) com HTTP 404
 * - Impede vazamento de payload RSC pré-autenticação em `/admin` e `/api/admin/*` (e barra papel `CONSULTA` na borda)
 * - Emite cookie anti-CSRF assinado (`memo_csrf`) em `GET /entrar`
 * - Impede HTTP 500 em POSTs avulsos sem `Next-Action` em rotas exclusivamente de Server Action
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (hasHiddenPathSegment(pathname)) {
    return new NextResponse(null, { status: 404 });
  }

  if (isProtectedAdminPath(pathname)) {
    const session = await verifySessionJwt(request);
    if (!session) {
      if (pathname.startsWith('/api/admin/')) {
        return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
      }
      const safeNext = sanitizeRedirectUrl(`${pathname}${search}`, '/admin');
      const origin = resolveTrustedRequestOrigin(request.headers);
      const loginUrl = new URL('/entrar', origin);
      loginUrl.searchParams.set('proximo', safeNext);
      return NextResponse.redirect(loginUrl, 307);
    }

    if (session.role === 'CONSULTA') {
      if (pathname.startsWith('/api/admin/')) {
        return NextResponse.json({ error: 'Permissão insuficiente.' }, { status: 403 });
      }
      const origin = resolveTrustedRequestOrigin(request.headers);
      return NextResponse.redirect(new URL('/?erro=permissao', origin), 307);
    }
  }

  if (
    request.method === 'POST' &&
    (pathname === '/cadastro' || pathname === '/entrar') &&
    !request.headers.get('next-action')
  ) {
    if (!verifySameOriginRequest(request.headers, undefined, { requireOrigin: true })) {
      return NextResponse.json(
        { error: 'Origem da requisição não permitida.' },
        { status: 403 },
      );
    }
    return NextResponse.json(
      { error: 'Utilize o formulário oficial da aplicação para enviar dados.' },
      { status: 405, headers: { Allow: 'GET' } },
    );
  }

  if (request.method === 'GET' && pathname === '/entrar') {
    const existingCsrf = request.cookies.get(CSRF_COOKIE_NAME)?.value;
    if (!isValidSignedCsrfToken(existingCsrf)) {
      try {
        const freshToken = generateCsrfToken();
        const requestHeaders = new Headers(request.headers);
        requestHeaders.set(CSRF_HEADER_NAME, freshToken);
        const response = NextResponse.next({ request: { headers: requestHeaders } });
        response.cookies.set(CSRF_COOKIE_NAME, freshToken, getCsrfCookieOptions());
        return response;
      } catch {
        // Sem AUTH_SECRET configurada em ambiente degradado
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
