import { NextRequest, NextResponse } from "next/server";
import { authenticateWithBruteForceProtection, createSession, audit, AuditAction, AuditEntity } from "@/lib/auth";
import { Role } from "@/generated/prisma";
import { sanitizeRedirectUrl } from "@/lib/utils";

function getPublicRedirectUrl(destination: string, request: NextRequest): URL {
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "memo.prolab.inf.br";
  const isLocal = host.includes("localhost") || host.includes("127.0.0.1");
  const proto = isLocal ? "http" : "https";
  return new URL(destination, `${proto}://${host}`);
}

export async function POST(request: NextRequest) {
  let email = "";
  let senha = "";
  let proximo = "/admin";

  const contentType = request.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    try {
      const body = await request.json();
      email = body.email || "";
      senha = body.senha || "";
      proximo = body.proximo || "/admin";
    } catch {
      return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
    }
  } else {
    try {
      const formData = await request.formData();
      email = (formData.get("email") as string) || "";
      senha = (formData.get("senha") as string) || "";
      proximo = (formData.get("proximo") as string) || "/admin";
    } catch {
      return NextResponse.json({ error: "Formato de dados inválido." }, { status: 400 });
    }
  }

  if (!email || !senha) {
    if (contentType.includes("application/json")) {
      return NextResponse.json({ error: "Informe e-mail e senha." }, { status: 400 });
    }
    return NextResponse.redirect(getPublicRedirectUrl("/entrar?error=Informe+e-mail+e+senha.", request), 303);
  }

  const clientIp = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || undefined;

  const authResult = await authenticateWithBruteForceProtection(email, senha, clientIp);

  if (!authResult.success) {
    if (contentType.includes("application/json")) {
      return NextResponse.json({ error: authResult.error }, { status: 401 });
    }
    const errParam = encodeURIComponent(authResult.error || "E-mail ou senha incorretos.");
    return NextResponse.redirect(getPublicRedirectUrl(`/entrar?error=${errParam}&email=${encodeURIComponent(email)}`, request), 303);
  }

  const user = authResult.user;

  // Create session
  await createSession(user.id);

  await audit({
    userId: user.id,
    action: AuditAction.LOGIN,
    entity: AuditEntity.User,
    entityId: user.id,
    after: { ip: clientIp, timestamp: new Date().toISOString() },
  });

  const defaultDestination = user.role === Role.CONSULTA ? "/" : "/admin";
  const destination = proximo && proximo !== "/admin" ? proximo : defaultDestination;
  const safeDest = sanitizeRedirectUrl(destination, defaultDestination);

  if (contentType.includes("application/json")) {
    return NextResponse.json({ success: true, redirect: safeDest });
  }

  return NextResponse.redirect(getPublicRedirectUrl(safeDest, request), 303);
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const email = searchParams.get("email");
  const senha = searchParams.get("senha");
  const proximo = searchParams.get("proximo") || "/admin";

  if (!email || !senha) {
    return NextResponse.redirect(getPublicRedirectUrl("/entrar", request), 303);
  }

  const clientIp = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || undefined;
  const authResult = await authenticateWithBruteForceProtection(email, senha, clientIp);

  if (!authResult.success) {
    const errParam = encodeURIComponent(authResult.error || "E-mail ou senha incorretos.");
    return NextResponse.redirect(getPublicRedirectUrl(`/entrar?error=${errParam}&email=${encodeURIComponent(email)}`, request), 303);
  }

  const user = authResult.user;
  await createSession(user.id);

  await audit({
    userId: user.id,
    action: AuditAction.LOGIN,
    entity: AuditEntity.User,
    entityId: user.id,
    after: { ip: clientIp, timestamp: new Date().toISOString() },
  });

  const defaultDestination = user.role === Role.CONSULTA ? "/" : "/admin";
  const destination = proximo && proximo !== "/admin" ? proximo : defaultDestination;
  const safeDest = sanitizeRedirectUrl(destination, defaultDestination);

  return NextResponse.redirect(getPublicRedirectUrl(safeDest, request), 303);
}
