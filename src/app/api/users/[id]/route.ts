import { NextResponse } from "next/server";
import db from "@/lib/db";
import { normalizeRole } from "@/lib/constants";
import { audit, AuditAction, AuditEntity } from "@/lib/auth";
import { verifySameOriginRequest } from "@/lib/security/request-guards";
import { requireApiAdmin, SAFE_USER_SELECT } from "@/lib/security/admin-api-guard";

type RouteContext = { params: Promise<{ id: string }> };

// ── PATCH /api/users/[id] — Update user (name, email, role) ─────────────────
export async function PATCH(req: Request, context: RouteContext) {
  if (!verifySameOriginRequest(req.headers)) {
    return NextResponse.json({ error: "Origem da requisição não permitida." }, { status: 403 });
  }

  const admin = await requireApiAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { id } = await context.params;

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const rawName = typeof body.name === "string" ? body.name.trim() : undefined;
    const rawEmail =
      typeof body.email === "string" && body.email.trim()
        ? body.email.trim().toLowerCase()
        : undefined;
    const role = body.role;

    let targetRole = undefined;
    if (role !== undefined && role !== null && role !== "") {
      const normalized = normalizeRole(String(role));
      if (!normalized) {
        return NextResponse.json({ error: "Papel inválido" }, { status: 400 });
      }
      targetRole = normalized;
    }

    // If email is being changed, check uniqueness
    if (rawEmail) {
      const existing = await db.user.findFirst({
        where: { email: rawEmail, NOT: { id } },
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
        ...(rawName ? { name: rawName } : {}),
        ...(rawEmail ? { email: rawEmail } : {}),
        ...(targetRole ? { role: targetRole } : {}),
      },
      select: SAFE_USER_SELECT,
    });

    await audit({
      userId: admin.id ?? null,
      action: AuditAction.USUARIO_ATUALIZADO,
      entity: AuditEntity.User,
      entityId: id,
      after: { name: updated.name, email: updated.email, role: updated.role },
    }).catch(() => {});

    return NextResponse.json(updated, { headers: { "Cache-Control": "no-store" } });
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

  const admin = await requireApiAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { id } = await context.params;

  // Prevent self-deletion
  if (admin.id === id) {
    return NextResponse.json(
      { error: "Você não pode remover sua própria conta" },
      { status: 400 },
    );
  }

  try {
    await db.user.delete({ where: { id } });

    await audit({
      userId: admin.id ?? null,
      action: AuditAction.USUARIO_EXCLUIDO,
      entity: AuditEntity.User,
      entityId: id,
    }).catch(() => {});

    return NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json(
      { error: "Erro ao remover usuário" },
      { status: 500 },
    );
  }
}
