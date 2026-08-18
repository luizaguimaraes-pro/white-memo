import { NextResponse } from 'next/server';
import { requireRole, CAN_EDIT } from '@/lib/auth';
import { mediaQueue } from '@/lib/queue/media-queue';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await requireRole(CAN_EDIT);
    const status = mediaQueue.getDetailedStatus();
    return NextResponse.json(status);
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Acesso não autorizado ou erro interno' },
      { status: 403 }
    );
  }
}
