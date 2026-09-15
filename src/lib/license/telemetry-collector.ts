import 'server-only';
import { prisma } from '@/lib/db';
import { logger } from '@/lib/logger';

export interface InstanceTelemetryData {
  readonly itemCount: number;
  readonly groupCount: number;
  readonly collectionCount: number;
  readonly storageBytes: number;
  readonly userCount: number;
  readonly dbHealthy: boolean;
  readonly storageHealthy: boolean;
  readonly ocrJobsPending: number;
  readonly systemUptimeSeconds: number;
}

/**
 * Coleta métricas locais da instância do White Memo para composição do heartbeat.
 */
export async function collectInstanceTelemetry(): Promise<InstanceTelemetryData> {
  let dbHealthy = true;
  let itemCount = 0;
  let groupCount = 0;
  let collectionCount = 0;
  let userCount = 0;
  let ocrJobsPending = 0;

  try {
    const [items, groups, collections, users, ocrPending] = await Promise.all([
      prisma.item.count(),
      prisma.group.count(),
      prisma.collection.count(),
      prisma.user.count(),
      prisma.ocrJob.count({ where: { status: 'PENDENTE' } }).catch(() => 0),
    ]);

    itemCount = items;
    groupCount = groups;
    collectionCount = collections;
    userCount = users;
    ocrJobsPending = ocrPending;
  } catch (err) {
    dbHealthy = false;
    logger.warn({ err }, '[TelemetryCollector] Falha ao consultar métricas no banco');
  }

  // Estimativa / cálculo de storage a partir dos media files
  let storageBytes = 0;
  try {
    const mediaFiles = await prisma.mediaFile.findMany({ select: { sizeBytes: true } });
    storageBytes = mediaFiles.reduce((sum, f) => sum + (f.sizeBytes ? Number(f.sizeBytes) : 0), 0);
  } catch {
    // Falha não impeditiva
  }

  return {
    itemCount,
    groupCount,
    collectionCount,
    storageBytes,
    userCount,
    dbHealthy,
    storageHealthy: true,
    ocrJobsPending,
    systemUptimeSeconds: Math.round(process.uptime()),
  };
}

/**
 * Envia o heartbeat para o Control Plane e recebe diretrizes operacionais.
 */
export async function dispatchHeartbeat(
  controlPlaneUrl: string,
  licenseKey: string,
  options: { hostname?: string; appVersion?: string } = {}
) {
  try {
    const metrics = await collectInstanceTelemetry();
    const url = `${controlPlaneUrl.replace(/\/$/, '')}/api/v1/heartbeat`;

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        licenseKey,
        hostname: options.hostname || process.env.NEXT_PUBLIC_APP_URL || 'localhost',
        appVersion: options.appVersion || '1.0.0',
        metrics,
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      logger.warn({ status: res.status, errBody }, '[TelemetryCollector] Heartbeat rejeitado pelo Control Plane');
      return { success: false, status: res.status, data: errBody };
    }

    const data = await res.json();
    logger.info({ directives: data.directives }, '[TelemetryCollector] Heartbeat transmitido e aceito pelo Control Plane');
    return { success: true, data };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.warn({ err: msg }, '[TelemetryCollector] Falha na comunicação com o Control Plane');
    return { success: false, error: msg };
  }
}
