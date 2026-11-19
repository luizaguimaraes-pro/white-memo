import { NextRequest, NextResponse } from "next/server";
import { authenticateWithBruteForceProtection, createSession, audit, AuditAction, AuditEntity } from "@/lib/auth";
import { Role } from "@/generated/prisma";
import { loginSchema } from "@/lib/schemas";
import { sanitizeRedirectUrl } from "@/lib/utils";
import { resolveTrustedRequestOrigin } from "@/lib/seo/url";
import {
  buildRateLimitResponse,
  extractClientIp,
  verifySameOriginRequest,
} from "@/lib/security/request-guards";
import {
  CSRF_COOKIE_NAME,
  CSRF_FORM_FIELD,
  CSRF_HEADER_NAME,
  verifyCsrfTokens,
} from "@/lib/security/csrf";
import {
  checkLoginAccountRateLimit,
  checkLoginIpRateLimit,
} from "@/lib/security/login-rate-limit";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

function getPublicRedirectUrl(destination: string, request: NextRequest): URL {
  const safePath = sanitizeRedirectUrl(destination, "/entrar");
  return new URL(safePath, resolveTrustedRequestOrigin(request.headers));
}

export async function POST(request: NextRequest) {
  if (!verifySameOriginRequest(request.headers, undefined, { requireOrigin: true })) {
    return NextResponse.json(
      { error: "Origem da requisição não permitida." },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const clientIp = extractClientIp(request.headers);
  const ipLimit = checkLoginIpRateLimit(clientIp);
  if (!ipLimit.success) {
    return buildRateLimitResponse(
      ipLimit.resetMs,
      "Muitas tentativas de login. Aguarde alguns minutos e tente novamente.",
    );
  }

  let email = "";
  let senha = "";
  let proximo = "/admin";
  let bodyCsrfToken = "";

  const contentType = request.headers.get("content-type") || "";
  const wantsJson =
    contentType.includes("application/json") ||
    (request.headers.get("accept") || "").includes("application/json");

  if (contentType.includes("application/json")) {
    try {
      const body = (await request.json()) as Record<string, unknown>;
      email = typeof body?.email === "string" ? body.email : "";
      senha = typeof body?.senha === "string" ? body.senha : "";
      proximo = typeof body?.proximo === "string" ? body.proximo : "/admin";
      bodyCsrfToken = typeof body?.[CSRF_FORM_FIELD] === "string" ? String(body[CSRF_FORM_FIELD]) : "";
    } catch {
      return NextResponse.json({ error: "JSON inválido." }, { status: 400, headers: NO_STORE_HEADERS });
    }
  } else {
    try {
      const formData = await request.formData();
      email = String(formData.get("email") ?? "");
      senha = String(formData.get("senha") ?? "");
      proximo = String(formData.get("proximo") ?? "/admin");
      bodyCsrfToken = String(formData.get(CSRF_FORM_FIELD) ?? "");
    } catch {
      return NextResponse.json({ error: "Formato de dados inválido." }, { status: 400, headers: NO_STORE_HEADERS });
    }
  }

  // Validação anti-CSRF via Signed Double-Submit Cookie (obrigatória para proteger fluxos form e JSON)
  const cookieCsrf = request.cookies.get(CSRF_COOKIE_NAME)?.value;
  const submittedCsrf = request.headers.get(CSRF_HEADER_NAME) || bodyCsrfToken;
  if (!verifyCsrfTokens(cookieCsrf, submittedCsrf)) {
    return NextResponse.json(
      { error: "Token de segurança (CSRF) ausente ou inválido. Recarregue a página e tente novamente." },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const parsed = loginSchema.safeParse({ email, senha, proximo });
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Informe e-mail e senha.";
    if (wantsJson) {
      return NextResponse.json({ error: message }, { status: 400, headers: NO_STORE_HEADERS });
    }
    return NextResponse.redirect(
      getPublicRedirectUrl(`/entrar?error=${encodeURIComponent(message)}`, request),
      303,
    );
  }

  const normalizedEmail = parsed.data.email;
  const validatedPassword = parsed.data.senha;
  const validatedNext = parsed.data.proximo;

  const acctLimit = checkLoginAccountRateLimit(clientIp, normalizedEmail);
  if (!acctLimit.success) {
    return buildRateLimitResponse(
      acctLimit.resetMs,
      "Muitas tentativas para esta conta. Aguarde alguns minutos.",
    );
  }

  const auditIp = clientIp === "unknown" ? undefined : clientIp;
  const authResult = await authenticateWithBruteForceProtection(
    normalizedEmail,
    validatedPassword,
    auditIp,
  );

  if (!authResult.success) {
    if (wantsJson) {
      return NextResponse.json(
        { error: authResult.error },
        { status: 401, headers: NO_STORE_HEADERS },
      );
    }
    const errParam = encodeURIComponent(authResult.error || "E-mail ou senha incorretos.");
    // Não ecoa e-mail/credenciais na URL para evitar exposição em histórico/logs de proxy
    return NextResponse.redirect(getPublicRedirectUrl(`/entrar?error=${errParam}`, request), 303);
  }

  const user = authResult.user;

  await createSession(user.id, user.role);

  await audit({
    userId: user.id,
    action: AuditAction.LOGIN,
    entity: AuditEntity.User,
    entityId: user.id,
    after: { ip: auditIp, timestamp: new Date().toISOString() },
  });

  const defaultDestination = user.role === Role.CONSULTA ? "/" : "/admin";
  const destination = validatedNext && validatedNext !== "/admin" ? validatedNext : defaultDestination;
  const safeDest = sanitizeRedirectUrl(destination, defaultDestination);

  if (wantsJson) {
    return NextResponse.json(
      { success: true, redirect: safeDest },
      { headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.redirect(getPublicRedirectUrl(safeDest, request), 303);
}

export async function GET() {
  return NextResponse.json(
    { error: "Método não permitido. Utilize POST para autenticar." },
    {
      status: 405,
      headers: { Allow: "POST" },
    },
  );
}
