import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, getCurrentUser } from "@/lib/auth";
import db from "@/lib/db";
import { Role } from "@/generated/prisma";
import { normalizeRole } from "@/lib/constants";
import { verifySameOriginRequest } from "@/lib/security/request-guards";

const SAFE_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  active: true,
  createdAt: true,
  updatedAt: true,
} as const;

async function checkAdmin() {
  const currentUser = await getCurrentUser();
  if (currentUser?.role === Role.ADMIN) return currentUser;
  const session = await getServerSession(authOptions);
  const sessionUser = session?.user as { id?: string; role?: string } | undefined;
  if (sessionUser?.role === Role.ADMIN) return sessionUser;
  return null;
}

export async function GET() {
  const admin = await checkAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const users = await db.user.findMany({
    orderBy: { createdAt: "desc" },
    select: SAFE_USER_SELECT,
  });
  return NextResponse.json(users);
}

export async function POST(req: Request) {
  if (!verifySameOriginRequest(req.headers)) {
    return NextResponse.json({ error: "Origem da requisição não permitida." }, { status: 403 });
  }

  const admin = await checkAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { name, email, role } = body;

    if (typeof name !== "string" || typeof email !== "string" || !name.trim() || !email.trim()) {
      return NextResponse.json({ error: "Nome e e-mail obrigatórios" }, { status: 400 });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const targetRole = normalizeRole(role) ?? Role.CONSULTA;

    const existing = await db.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      return NextResponse.json(
        { error: "Email já está em uso" },
        { status: 400 },
      );
    }

    const randomSecret = crypto.randomBytes(18).toString("base64url");
    const passwordHash = await (await import("@/lib/auth")).hashPassword(randomSecret);

    const user = await db.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        role: targetRole,
        passwordHash,
      },
      select: SAFE_USER_SELECT,
    });

    const { audit, AuditAction, AuditEntity } = await import("@/lib/auth");
    await audit({
      userId: admin.id ?? null,
      action: AuditAction.USUARIO_CRIADO,
      entity: AuditEntity.User,
      entityId: user.id,
      after: { name, email, role: targetRole },
    }).catch(() => {});

    return NextResponse.json(user, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Erro ao criar usuário" },
      { status: 500 },
    );
  }
}
