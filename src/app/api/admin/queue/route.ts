import { NextResponse } from 'next/server';
import { getCurrentUser, can, CAN_EDIT } from '@/lib/auth';
import { mediaQueue } from '@/lib/queue/media-queue';
import { logger } from '@/lib/logger';

export const dynamic = 'force-dynamic';

export async function GET(): Promise<NextResponse> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Não autenticado.' },
        { status: 401, headers: { 'Cache-Control': 'no-store' } },
      );
    }
    if (!can(user, CAN_EDIT)) {
      return NextResponse.json(
        { error: 'Permissão insuficiente.' },
        { status: 403, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    const status = mediaQueue.getDetailedStatus();
    return NextResponse.json(status, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error: unknown) {
    logger.error({ error, context: 'api/admin/queue' }, 'Erro ao consultar status da fila de mídia');
    return NextResponse.json(
      { error: 'Erro interno ao consultar fila de mídia.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
