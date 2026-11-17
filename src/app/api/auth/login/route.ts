import { NextRequest, NextResponse } from "next/server";
import { authenticateWithBruteForceProtection, createSession, audit, AuditAction, AuditEntity } from "@/lib/auth";
import { Role } from "@/generated/prisma";
import { sanitizeRedirectUrl } from "@/lib/utils";
import { resolveTrustedRequestOrigin } from "@/lib/seo/url";
import { checkRateLimit } from "@/lib/security/rate-limiter";
import {
  buildRateLimitResponse,
  extractClientIp,
  verifySameOriginRequest,
} from "@/lib/security/request-guards";

const LOGIN_RATE_WINDOW_SECONDS = 900;
const LOGIN_MAX_PER_IP = 20;
const LOGIN_MAX_PER_ACCOUNT = 8;

function getPublicRedirectUrl(destination: string, request: NextRequest): URL {
  const safePath = sanitizeRedirectUrl(destination, "/entrar");
  return new URL(safePath, resolveTrustedRequestOrigin(request.headers));
}

export async function POST(request: NextRequest) {
  if (!verifySameOriginRequest(request.headers)) {
    return NextResponse.json(
      { error: "Origem da requisição não permitida." },
      { status: 403 },
    );
  }

  const clientIp = extractClientIp(request.headers);
  const ipLimit = checkRateLimit(`login:ip:${clientIp}`, {
    maxRequests: LOGIN_MAX_PER_IP,
    windowSeconds: LOGIN_RATE_WINDOW_SECONDS,
  });
  if (!ipLimit.success) {
    return buildRateLimitResponse(
      ipLimit.resetMs,
      "Muitas tentativas de login. Aguarde alguns minutos e tente novamente.",
    );
  }

  let email = "";
  let senha = "";
  let proximo = "/admin";

  const contentType = request.headers.get("content-type") || "";
  const wantsJson =
    contentType.includes("application/json") ||
    (request.headers.get("accept") || "").includes("application/json");

  if (contentType.includes("application/json")) {
    try {
      const body = await request.json();
      email = typeof body?.email === "string" ? body.email : "";
      senha = typeof body?.senha === "string" ? body.senha : "";
      proximo = typeof body?.proximo === "string" ? body.proximo : "/admin";
    } catch {
      return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
    }
  } else {
    try {
      const formData = await request.formData();
      email = String(formData.get("email") ?? "");
      senha = String(formData.get("senha") ?? "");
      proximo = String(formData.get("proximo") ?? "/admin");
    } catch {
      return NextResponse.json({ error: "Formato de dados inválido." }, { status: 400 });
    }
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !senha) {
    if (wantsJson) {
      return NextResponse.json({ error: "Informe e-mail e senha." }, { status: 400 });
    }
    return NextResponse.redirect(getPublicRedirectUrl("/entrar?error=Informe+e-mail+e+senha.", request), 303);
  }

  const acctLimit = checkRateLimit(`login:acct:${clientIp}:${normalizedEmail}`, {
    maxRequests: LOGIN_MAX_PER_ACCOUNT,
    windowSeconds: LOGIN_RATE_WINDOW_SECONDS,
  });
  if (!acctLimit.success) {
    return buildRateLimitResponse(
      acctLimit.resetMs,
      "Muitas tentativas para esta conta. Aguarde alguns minutos.",
    );
  }

  const auditIp = clientIp === "unknown" ? undefined : clientIp;
  const authResult = await authenticateWithBruteForceProtection(normalizedEmail, senha, auditIp);

  if (!authResult.success) {
    if (wantsJson) {
      return NextResponse.json({ error: authResult.error }, { status: 401 });
    }
    const errParam = encodeURIComponent(authResult.error || "E-mail ou senha incorretos.");
    // Não ecoa e-mail/credenciais na URL para evitar exposição em histórico/logs de proxy
    return NextResponse.redirect(getPublicRedirectUrl(`/entrar?error=${errParam}`, request), 303);
  }

  const user = authResult.user;

  await createSession(user.id);

  await audit({
    userId: user.id,
    action: AuditAction.LOGIN,
    entity: AuditEntity.User,
    entityId: user.id,
    after: { ip: auditIp, timestamp: new Date().toISOString() },
  });

  const defaultDestination = user.role === Role.CONSULTA ? "/" : "/admin";
  const destination = proximo && proximo !== "/admin" ? proximo : defaultDestination;
  const safeDest = sanitizeRedirectUrl(destination, defaultDestination);

  if (wantsJson) {
    return NextResponse.json({ success: true, redirect: safeDest });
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
