export interface DiskUsageStats {
  readonly totalBytes: number;
  readonly usedBytes: number;
  readonly freeBytes: number;
  readonly usagePercent: number;
  readonly status: 'healthy' | 'warning' | 'critical';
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
