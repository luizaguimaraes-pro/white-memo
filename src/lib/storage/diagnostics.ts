import 'server-only';
import fs from 'node:fs/promises';
import { prisma } from '@/lib/db';
import { logger } from '@/lib/logger';
import {
  type DiskUsageStats,
  type DatabaseStats,
  type StorageProviderStats,
  type StorageDiagnostics,
  type DiskHealthStatus,
  DISK_HEALTH_STATUS,
  formatBytes,
} from './types';

export type {
  DiskUsageStats,
  DatabaseStats,
  StorageProviderStats,
  StorageDiagnostics,
  DiskHealthStatus,
};
export { formatBytes, DISK_HEALTH_STATUS };

/** Coleta métricas da partição de disco via statfs (POSIX nativo). */
export async function getDiskUsageStats(targetPath = '/'): Promise<DiskUsageStats> {
  try {
    const stats = await fs.statfs(targetPath);
    const totalBytes = Number(stats.blocks) * Number(stats.bsize);
    const freeBytes = Number(stats.bavail) * Number(stats.bsize);
    const usedBytes = Math.max(0, totalBytes - freeBytes);
    const usagePercent = totalBytes > 0 ? Math.round((usedBytes / totalBytes) * 100) : 0;

    let status: DiskHealthStatus = DISK_HEALTH_STATUS.HEALTHY;
    if (usagePercent >= 85) {
      status = DISK_HEALTH_STATUS.CRITICAL;
    } else if (usagePercent >= 70) {
      status = DISK_HEALTH_STATUS.WARNING;
    }

    return {
      totalBytes,
      usedBytes,
      freeBytes,
      usagePercent,
      status,
    };
  } catch (error) {
    logger.warn({ err: error, path: targetPath }, '[StorageDiagnostics] statfs indisponível, utilizando valores seguros');
    return {
      totalBytes: 0,
      usedBytes: 0,
      freeBytes: 0,
      usagePercent: 0,
      status: DISK_HEALTH_STATUS.HEALTHY,
    };
  }
}

/**
 * Coleta o tamanho físico do banco de dados PostgreSQL e contagens de entidades principais.
 */
export async function getDatabaseStats(): Promise<DatabaseStats> {
  try {
    const [dbSizeResult, mediaCount, itemCount, collectionCount] = await Promise.all([
      prisma
        .$queryRaw<Array<{ bytes: bigint | number | string }>>`
          SELECT pg_database_size(current_database()) as bytes;
        `
        .catch(() => [{ bytes: 0 }]),
      prisma.mediaFile.count(),
      prisma.item.count(),
      prisma.collection.count(),
    ]);

    const rawBytes = dbSizeResult[0]?.bytes;
    const databaseSizeBytes =
      typeof rawBytes === 'bigint' ? Number(rawBytes) : Number(rawBytes || 0);

    return {
      databaseSizeBytes,
      mediaCount,
      itemCount,
      collectionCount,
    };
  } catch (error) {
    logger.error({ err: error }, '[StorageDiagnostics] Falha ao coletar estatísticas do banco de dados');
    return {
      databaseSizeBytes: 0,
      mediaCount: 0,
      itemCount: 0,
      collectionCount: 0,
    };
  }
}

/**
 * Retorna as informações operacionais do provedor de armazenamento ativo (S3 / MinIO).
 */
export function getStorageProviderStats(): StorageProviderStats {
  const endpoint = process.env.S3_ENDPOINT || 'http://localhost:9000';
  const bucketName = process.env.S3_BUCKET_NAME || 'whitememo-local';
  const region = process.env.S3_REGION || 'us-east-1';

  const isLocalMinio =
    endpoint.includes('localhost') ||
    endpoint.includes('127.0.0.1') ||
    endpoint.includes('minio');

  return {
    endpoint,
    bucketName,
    region,
    isLocalMinio,
  };
}

/**
 * Agrega o diagnóstico completo de armazenamento da instalação.
 */
export async function getStorageDiagnostics(targetDiskPath = '/'): Promise<StorageDiagnostics> {
  const [disk, database] = await Promise.all([
    getDiskUsageStats(targetDiskPath),
    getDatabaseStats(),
  ]);

  const storage = getStorageProviderStats();

  return {
    disk,
    database,
    storage,
    timestamp: new Date().toISOString(),
  };
}
