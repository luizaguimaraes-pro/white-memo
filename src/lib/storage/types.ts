export const DISK_HEALTH_STATUS = {
  HEALTHY: 'healthy',
  WARNING: 'warning',
  CRITICAL: 'critical',
} as const;

export type DiskHealthStatus = (typeof DISK_HEALTH_STATUS)[keyof typeof DISK_HEALTH_STATUS];

export interface DiskUsageStats {
  readonly totalBytes: number;
  readonly usedBytes: number;
  readonly freeBytes: number;
  readonly usagePercent: number;
  readonly status: DiskHealthStatus;
}

export interface DatabaseStats {
  readonly databaseSizeBytes: number;
  readonly mediaCount: number;
  readonly itemCount: number;
  readonly collectionCount: number;
}

export interface StorageProviderStats {
  readonly endpoint: string;
  readonly bucketName: string;
  readonly region: string;
  readonly isLocalMinio: boolean;
}

export interface StorageDiagnostics {
  readonly disk: DiskUsageStats;
  readonly database: DatabaseStats;
  readonly storage: StorageProviderStats;
  readonly timestamp: string;
}

export interface StorageCleanupResult {
  readonly scannedCount: number;
  readonly deletedCount: number;
  readonly preservedCount: number;
  readonly freedBytes: number;
  readonly errors: readonly string[];
}

export interface StorageCleanupOptions {
  readonly dryRun?: boolean;
  readonly maxAgeHoursTmp?: number;
  readonly bucketOverride?: string;
}

export const STORAGE_CONNECTION_STATUS = {
  CONNECTED: 'CONNECTED',
  BUCKET_NOT_FOUND: 'BUCKET_NOT_FOUND',
  AUTH_FAILED: 'AUTH_FAILED',
  PORT_CLOSED: 'PORT_CLOSED',
  NETWORK_TIMEOUT: 'NETWORK_TIMEOUT',
  NON_S3_SERVICE: 'NON_S3_SERVICE',
  INVALID_ENDPOINT: 'INVALID_ENDPOINT',
  ERROR: 'ERROR',
} as const;

export type StorageConnectionStatus =
  (typeof STORAGE_CONNECTION_STATUS)[keyof typeof STORAGE_CONNECTION_STATUS];

export interface StorageConnectivityResult {
  readonly success: boolean;
  readonly status: StorageConnectionStatus;
  readonly message: string;
  readonly endpoint: string;
  readonly bucketName: string;
  readonly host: string;
  readonly port: number;
  readonly latencyMs?: number;
  readonly canCreateBucket?: boolean;
  readonly suggestedAction?: string;
  readonly suggestedCommand?: string;
}

/**
 * Formata bytes em representação humana executiva (B, KB, MB, GB, TB).
 * Função pura e universal (Client & Server Components).
 */
export function formatBytes(bytes: number, decimals = 1): string {
  if (!bytes || bytes <= 0 || !Number.isFinite(bytes)) return '0 B';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const safeIndex = Math.min(i, sizes.length - 1);
  return `${parseFloat((bytes / Math.pow(k, safeIndex)).toFixed(dm))} ${sizes[safeIndex]}`;
}
