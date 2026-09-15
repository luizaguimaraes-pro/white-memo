import { NextResponse } from 'next/server';
import { prisma } from '../../../../lib/db';
import { logger } from '../../../../lib/logger';

export async function GET(): Promise<NextResponse> {
  const start = performance.now();
  let dbStatus: 'up' | 'down' = 'up';
  let latencyMs = 0;

  try {
    const dbStart = performance.now();
    await prisma.$queryRaw`SELECT 1`;
    latencyMs = Math.round(performance.now() - dbStart);
  } catch (err) {
    dbStatus = 'down';
    logger.error({ err }, '[ControlPlane/Health] Banco de dados inacessível');
  }

  const isHealthy = dbStatus === 'up';

  return NextResponse.json(
    {
      status: isHealthy ? 'healthy' : 'unhealthy',
      service: 'white-memo-control-plane',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      database: {
        status: dbStatus,
        latencyMs,
      },
    },
    {
      status: isHealthy ? 200 : 503,
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'X-Response-Time-Ms': Math.round(performance.now() - start).toString(),
      },
    }
  );
}
