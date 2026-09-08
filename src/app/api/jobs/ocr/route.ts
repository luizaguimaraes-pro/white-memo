import { NextResponse } from 'next/server';
import { runNextQueueJob } from '@/lib/queue/worker';
import { getQueueStats, recoverStaleJobs } from '@/lib/queue/ocr-queue';

export const dynamic = 'force-dynamic';

export async function GET() {
  const stats = await getQueueStats();
  return NextResponse.json({ ok: true, stats });
}

export async function POST(request: Request) {
  // Autenticação básica via token de webhook/cron se configurado
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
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
