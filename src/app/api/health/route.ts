import { NextResponse } from 'next/server';
import { HeadBucketCommand } from '@aws-sdk/client-s3';
import { prisma } from '@/lib/db';
import { s3Client, BUCKET_NAME } from '@/lib/storage/s3-client';
import { emailTaskQueue } from '@/lib/queue/email-task-queue';
import { mediaQueue } from '@/lib/queue/media-queue';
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
  readonly uptimeSeconds: number;
  readonly services: {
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

export async function GET(): Promise<NextResponse<HealthCheckResponse>> {
  const startTime = performance.now();

  const isProduction = process.env.NODE_ENV === 'production';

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

  // 3. Status das Filas Assíncronas
  const emailStatus = emailTaskQueue.getDetailedStatus();
  const mediaStatus = mediaQueue.getDetailedStatus();

  const isHealthy = dbHealth.status === 'up' && storageHealth.status === 'up';
  const overallStatus = isHealthy ? 'healthy' : 'unhealthy';
  const httpStatus = isHealthy ? 200 : 503;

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
