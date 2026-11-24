import { NextResponse } from 'next/server';
import type { Prisma } from '@/generated/prisma';
import { prisma } from '@/lib/db';
import { getCurrentUser, can, CAN_EDIT } from '@/lib/auth';
import { verifySameOriginRequest } from '@/lib/security/request-guards';

/** Tempo de expiração automática da trava de edição: 2 minutos sem heartbeat. */
export const LOCK_EXPIRATION_MS = 2 * 60 * 1000;

interface StoredPageLock {
  readonly userId: string;
  readonly userEmail: string;
  readonly userName: string;
  readonly lockedAt: string;
}

function normalizeScope(rawScope: string | null): string | null {
  const cleaned = (rawScope || '').trim().replace(/[^a-zA-Z0-9/_-]/g, '');
  if (!cleaned || cleaned.length > 120) return null;
  return cleaned;
}

function getSettingKey(scope: string): string {
  return `page_lock:${scope}`;
}

function parseStoredLock(value: unknown): StoredPageLock | null {
  if (!value || typeof value !== 'object') return null;
  const obj = value as Record<string, unknown>;
  if (
    typeof obj.userId === 'string' &&
    typeof obj.userEmail === 'string' &&
    typeof obj.userName === 'string' &&
    typeof obj.lockedAt === 'string'
  ) {
    return {
      userId: obj.userId,
      userEmail: obj.userEmail,
      userName: obj.userName,
      lockedAt: obj.lockedAt,
    };
  }
  return null;
}

export async function POST(request: Request) {
  try {
    if (!verifySameOriginRequest(request.headers)) {
      return NextResponse.json({ error: 'Origem da requisição não permitida.' }, { status: 403 });
    }

    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
    }
    if (!can(user, CAN_EDIT)) {
      return NextResponse.json({ error: 'Sem permissão de edição.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const scope = normalizeScope(searchParams.get('scope'));
    if (!scope) {
      return NextResponse.json({ error: 'Escopo de página inválido.' }, { status: 400 });
    }

    const key = getSettingKey(scope);
    const existing = await prisma.systemSetting.findUnique({
      where: { key },
    });

    const now = new Date();
    const currentLock = parseStoredLock(existing?.value);
    const lockTimestamp = currentLock ? Date.parse(currentLock.lockedAt) : NaN;
    const isExpired =
      !currentLock ||
      Number.isNaN(lockTimestamp) ||
      now.getTime() - lockTimestamp > LOCK_EXPIRATION_MS;

    const isSameUser =
      Boolean(currentLock) &&
      (currentLock?.userId === user.id || currentLock?.userEmail === user.email);

    const userDisplay = user.name ? `${user.name} (${user.email})` : user.email;

    if (!currentLock || isExpired || isSameUser) {
      const nextLock: StoredPageLock = {
        userId: user.id,
        userEmail: user.email,
        userName: userDisplay,
        lockedAt: now.toISOString(),
      };

      const lockPayload: Prisma.InputJsonObject = {
        userId: nextLock.userId,
        userEmail: nextLock.userEmail,
        userName: nextLock.userName,
        lockedAt: nextLock.lockedAt,
      };

      await prisma.systemSetting.upsert({
        where: { key },
        update: { value: lockPayload },
        create: { key, value: lockPayload },
      });

      return NextResponse.json({
        locked: false,
        lockedBy: userDisplay,
        lockedAt: nextLock.lockedAt,
        success: true,
      });
    }

    return NextResponse.json({
      locked: true,
      lockedBy: currentLock.userName || currentLock.userEmail,
      lockedAt: currentLock.lockedAt,
    });
  } catch {
    return NextResponse.json({ error: 'Erro interno ao verificar trava da página.' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    if (!verifySameOriginRequest(request.headers)) {
      return NextResponse.json({ error: 'Origem da requisição não permitida.' }, { status: 403 });
    }

    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
    }
    if (!can(user, CAN_EDIT)) {
      return NextResponse.json({ error: 'Sem permissão de edição.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const scope = normalizeScope(searchParams.get('scope'));
    if (!scope) {
      return NextResponse.json({ error: 'Escopo de página inválido.' }, { status: 400 });
    }

    const key = getSettingKey(scope);
    const existing = await prisma.systemSetting.findUnique({
      where: { key },
    });

    const currentLock = parseStoredLock(existing?.value);
    const isSameUser =
      Boolean(currentLock) &&
      (currentLock?.userId === user.id || currentLock?.userEmail === user.email);

    if (existing && isSameUser) {
      await prisma.systemSetting.delete({
        where: { key },
      });
      return NextResponse.json({ success: true, released: true });
    }

    return NextResponse.json({ success: true, released: false });
  } catch {
    return NextResponse.json({ error: 'Erro interno ao liberar trava da página.' }, { status: 500 });
  }
}

