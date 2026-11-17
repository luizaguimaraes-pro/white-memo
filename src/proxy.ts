import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { resolveTrustedRequestOrigin } from '@/lib/seo/url';
import { sanitizeRedirectUrl } from '@/lib/utils/navigation';
import { verifySameOriginRequest } from '@/lib/security/request-guards';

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

async function hasValidSessionJwt(request: NextRequest): Promise<boolean> {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const secret = process.env.AUTH_SECRET;
  if (!token || !secret || secret.length < 32) {
    return false;
  }
  try {
    const { payload } = await jwtVerify(
      token,
      new TextEncoder().encode(secret),
      { algorithms: ['HS256'] },
    );
    return typeof payload.sub === 'string' && payload.sub.length > 0;
  } catch {
    return false;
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
 * - Impede vazamento de payload RSC pré-autenticação em `/admin` e `/api/admin/*`
 * - Impede HTTP 500 em POSTs avulsos sem `Next-Action` em rotas exclusivamente de Server Action
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (hasHiddenPathSegment(pathname)) {
    return new NextResponse(null, { status: 404 });
  }

  if (isProtectedAdminPath(pathname)) {
    const authenticated = await hasValidSessionJwt(request);
    if (!authenticated) {
      if (pathname.startsWith('/api/admin/')) {
        return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
      }
      const safeNext = sanitizeRedirectUrl(`${pathname}${search}`, '/admin');
      const origin = resolveTrustedRequestOrigin(request.headers);
      const loginUrl = new URL('/entrar', origin);
      loginUrl.searchParams.set('proximo', safeNext);
      return NextResponse.redirect(loginUrl, 307);
    }
  }

  if (
    request.method === 'POST' &&
    (pathname === '/cadastro' || pathname === '/entrar') &&
    !request.headers.get('next-action')
  ) {
    if (!verifySameOriginRequest(request.headers)) {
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

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
