import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, getCurrentUser } from "@/lib/auth";
import db from "@/lib/db";
import { Role } from "@/generated/prisma";
import { normalizeRole } from "@/lib/constants";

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
  });
  return NextResponse.json(users);
}

export async function POST(req: Request) {
  const admin = await checkAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { name, email, role } = body;

    const targetRole = normalizeRole(role) ?? Role.CONSULTA;

    const existing = await db.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "Email já está em uso" },
        { status: 400 },
      );
    }

    const randomSecret = Math.random().toString(36).slice(-12) + "A1!";
    const passwordHash = await (await import("@/lib/auth")).hashPassword(randomSecret);

    const user = await db.user.create({
      data: {
        name,
        email,
        role: targetRole,
        passwordHash,
      },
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
