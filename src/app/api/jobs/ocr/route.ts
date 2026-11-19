import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { runNextQueueJob } from '@/lib/queue/worker';
import { getQueueStats, recoverStaleJobs } from '@/lib/queue/ocr-queue';
import { getCurrentUser, can, CAN_EDIT } from '@/lib/auth';
import { verifySameOriginRequest } from '@/lib/security/request-guards';

export const dynamic = 'force-dynamic';

function hasValidCronBearer(request: Request): boolean {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get('authorization');
  if (!cronSecret || !authHeader || !authHeader.startsWith('Bearer ')) {
    return false;
  }
  const provided = Buffer.from(authHeader.slice(7).trim(), 'utf-8');
  const expected = Buffer.from(cronSecret, 'utf-8');
  return provided.length === expected.length && crypto.timingSafeEqual(provided, expected);
}

async function isAuthorized(request: Request, enforceSameOriginForSession: boolean): Promise<boolean> {
  if (hasValidCronBearer(request)) {
    return true;
  }
  if (enforceSameOriginForSession && !verifySameOriginRequest(request.headers)) {
    return false;
  }
  return can(await getCurrentUser(), CAN_EDIT);
}

export async function GET(request: Request) {
  if (!(await isAuthorized(request, false))) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }
  const stats = await getQueueStats();
  return NextResponse.json({ ok: true, stats }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: Request) {
  if (!(await isAuthorized(request, true))) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }

  await recoverStaleJobs(15);

  const results = [];
  const maxPerBatch = 5;

  for (let i = 0; i < maxPerBatch; i++) {
    const res = await runNextQueueJob(`api-worker-${process.pid}`);
    if (!res) break;
    results.push(res);
  }

  const stats = await getQueueStats();

  return NextResponse.json(
    {
      ok: true,
      processedCount: results.length,
      results,
      stats,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
