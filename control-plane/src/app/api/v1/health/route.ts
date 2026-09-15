import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { logger } from '@/lib/logger';
import { env } from '@/env';

async function checkDatabaseHealth(): Promise<{
  readonly status: 'up' | 'down';
  readonly latencyMs: number;
}> {
  try {
    const dbStart = performance.now();
    await prisma.$queryRaw`SELECT 1`;
    return {
      status: 'up',
      latencyMs: Math.round(performance.now() - dbStart),
    };
  } catch (err) {
    logger.error({ err }, '[ControlPlane/Health] Banco de dados inacessível');
    return {
      status: 'down',
      latencyMs: 0,
    };
  }
}

export async function GET(): Promise<NextResponse> {
  const start = performance.now();
  const { status: dbStatus, latencyMs } = await checkDatabaseHealth();

  const isHealthy = dbStatus === 'up';

  return NextResponse.json(
    {
      status: isHealthy ? 'healthy' : 'unhealthy',
      service: env.CONTROL_PLANE_SERVICE_NAME,
      version: env.CONTROL_PLANE_VERSION,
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
