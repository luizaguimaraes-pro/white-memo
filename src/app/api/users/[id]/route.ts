import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, getCurrentUser } from "@/lib/auth";
import db from "@/lib/db";
import { Role } from "@/generated/prisma";
import { normalizeRole } from "@/lib/constants";
import { verifySameOriginRequest } from "@/lib/security/request-guards";

type RouteContext = { params: Promise<{ id: string }> };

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

// ── PATCH /api/users/[id] — Update user (name, email, role) ─────────────────
export async function PATCH(req: Request, context: RouteContext) {
  if (!verifySameOriginRequest(req.headers)) {
    return NextResponse.json({ error: "Origem da requisição não permitida." }, { status: 403 });
  }

  const admin = await checkAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { id } = await context.params;

  try {
    const body = await req.json();
    const { name, email, role } = body;

    let targetRole = undefined;
    if (role) {
      const normalized = normalizeRole(role);
      if (!normalized) {
        return NextResponse.json({ error: "Papel inválido" }, { status: 400 });
      }
      targetRole = normalized;
    }

    // If email is being changed, check uniqueness
    if (email) {
      const existing = await db.user.findFirst({
        where: { email, NOT: { id } },
      });
      if (existing) {
        return NextResponse.json(
          { error: "Email já está em uso por outro usuário" },
          { status: 400 },
        );
      }
    }

    const updated = await db.user.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(email && { email }),
        ...(targetRole && { role: targetRole }),
      },
      select: SAFE_USER_SELECT,
    });

    return NextResponse.json(updated);
  } catch {
    return NextResponse.json(
      { error: "Erro ao atualizar usuário" },
      { status: 500 },
    );
  }
}

// ── DELETE /api/users/[id] — Hard delete ─────────────────────────────────────
export async function DELETE(req: Request, context: RouteContext) {
  if (!verifySameOriginRequest(req.headers)) {
    return NextResponse.json({ error: "Origem da requisição não permitida." }, { status: 403 });
  }

  const admin = await checkAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { id } = await context.params;

  // Prevent self-deletion
  if ("id" in admin && admin.id === id) {
    return NextResponse.json(
      { error: "Você não pode remover sua própria conta" },
      { status: 400 },
    );
  }

  try {
    await db.user.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Erro ao remover usuário" },
      { status: 500 },
    );
  }
}
