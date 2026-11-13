import { NextResponse } from 'next/server';
import { runNextQueueJob } from '@/lib/queue/worker';
import { getQueueStats, recoverStaleJobs } from '@/lib/queue/ocr-queue';
import { getCurrentUser, can, CAN_EDIT } from '@/lib/auth';

export const dynamic = 'force-dynamic';

async function isAuthorized(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret && request.headers.get('authorization') === `Bearer ${cronSecret}`) return true;
  return can(await getCurrentUser(), CAN_EDIT);
}

export async function GET(request: Request) {
  if (!(await isAuthorized(request))) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  const stats = await getQueueStats();
  return NextResponse.json({ ok: true, stats });
}

export async function POST(request: Request) {
  if (!(await isAuthorized(request))) {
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

  return NextResponse.json({
    ok: true,
    processedCount: results.length,
    results,
    stats,
  });
}
