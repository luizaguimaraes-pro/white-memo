import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { HeadBucketCommand } from '@aws-sdk/client-s3';
import { prisma } from '@/lib/db';
import { s3Client, BUCKET_NAME } from '@/lib/storage/s3-client';
import { emailTaskQueue } from '@/lib/queue/email-task-queue';
import { mediaQueue } from '@/lib/queue/media-queue';
import { getCurrentUser, can, CAN_EDIT } from '@/lib/auth';
import { logger } from '@/lib/logger';

export interface ServiceHealth {
  readonly status: 'up' | 'down';
  readonly latencyMs: number;
  readonly error?: string;
  readonly details?: Record<string, unknown>;
}

export interface HealthCheckResponse {
  readonly status: 'healthy' | 'unhealthy' | 'degraded';
  readonly timestamp: string;
  readonly uptimeSeconds?: number;
  readonly services?: {
    readonly database: ServiceHealth;
    readonly storage: ServiceHealth;
    readonly queues: {
      readonly email: {
        readonly pending: number;
        readonly activeWorkers: number;
        readonly completed: number;
        readonly failed: number;
      };
      readonly media: {
        readonly pending: number;
        readonly activeWorkers: number;
        readonly completed: number;
        readonly failed: number;
      };
    };
  };
}

function isLoopbackAddress(ip: string): boolean {
  const trimmed = ip.trim().toLowerCase();
  return (
    trimmed === '127.0.0.1' ||
    trimmed === '::1' ||
    trimmed === '::ffff:127.0.0.1' ||
    trimmed === 'localhost'
  );
}

/**
 * Determina se a requisição ao /api/health tem permissão para ver telemetria detalhada
 * (uptime, latências de banco/storage e filas).
 * Em produção, visitantes externos recebem apenas `{ status, timestamp }`.
 */
async function canViewDetailedHealth(request?: Request): Promise<boolean> {
  if (process.env.NODE_ENV !== 'production') {
    return true;
  }

  try {
    const user = await getCurrentUser();
    if (user && can(user, CAN_EDIT)) {
      return true;
    }
  } catch {
    // Sem contexto de cookies
  }

  try {
    const reqHeaders = request?.headers ?? (await headers());
    const xff = reqHeaders.get('x-forwarded-for');
    const realIp = reqHeaders.get('x-real-ip');

    if (xff) {
      const firstIp = xff.split(',')[0]?.trim() || '';
      return isLoopbackAddress(firstIp);
    }
    if (realIp) {
      return isLoopbackAddress(realIp);
    }
  } catch {
    // Fallback fechado em produção
  }

  return false;
}

export async function GET(request?: Request): Promise<NextResponse<HealthCheckResponse>> {
  const startTime = performance.now();

  const isProduction = process.env.NODE_ENV === 'production';
  const showDetails = await canViewDetailedHealth(request);

  // 1. Verificação do Banco de Dados PostgreSQL
  let dbHealth: ServiceHealth;
  const dbStart = performance.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbHealth = {
      status: 'up',
      latencyMs: Math.round(performance.now() - dbStart),
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    logger.error({ err: errorMsg }, '[HealthCheck] Falha na conexão com o banco de dados');
    dbHealth = {
      status: 'down',
      latencyMs: Math.round(performance.now() - dbStart),
      error: isProduction ? 'Serviço indisponível' : errorMsg,
    };
  }

  // 2. Verificação do Storage MinIO / S3
  let storageHealth: ServiceHealth;
  const storageStart = performance.now();
  try {
    await s3Client.send(new HeadBucketCommand({ Bucket: BUCKET_NAME }));
    storageHealth = {
      status: 'up',
      latencyMs: Math.round(performance.now() - storageStart),
      ...(isProduction ? {} : { details: { bucket: BUCKET_NAME } }),
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    logger.error({ err: errorMsg, bucket: BUCKET_NAME }, '[HealthCheck] Falha na conexão com o storage');
    storageHealth = {
      status: 'down',
      latencyMs: Math.round(performance.now() - storageStart),
      error: isProduction ? 'Serviço indisponível' : errorMsg,
      ...(isProduction ? {} : { details: { bucket: BUCKET_NAME } }),
    };
  }

  const isHealthy = dbHealth.status === 'up' && storageHealth.status === 'up';
  const overallStatus = isHealthy ? 'healthy' : 'unhealthy';
  const httpStatus = isHealthy ? 200 : 503;

  if (!showDetails) {
    return NextResponse.json(
      {
        status: overallStatus,
        timestamp: new Date().toISOString(),
      },
      {
        status: httpStatus,
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        },
      },
    );
  }

  // 3. Status das Filas Assíncronas (apenas para chamadas internas/autenticadas)
  const emailStatus = emailTaskQueue.getDetailedStatus();
  const mediaStatus = mediaQueue.getDetailedStatus();

  const payload: HealthCheckResponse = {
    status: overallStatus,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    services: {
      database: dbHealth,
      storage: storageHealth,
      queues: {
        email: {
          pending: emailStatus.stats.pending,
          activeWorkers: emailStatus.stats.activeWorkers,
          completed: emailStatus.stats.completed,
          failed: emailStatus.stats.failed,
        },
        media: {
          pending: mediaStatus.stats.pending,
          activeWorkers: mediaStatus.stats.activeWorkers,
          completed: mediaStatus.stats.completed,
          failed: mediaStatus.stats.failed,
        },
      },
    },
  };

  return NextResponse.json(payload, {
    status: httpStatus,
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'X-Response-Time-Ms': Math.round(performance.now() - startTime).toString(),
    },
  });
}
