import 'server-only';
import crypto from 'node:crypto';
import { prisma } from '@/lib/db';
import { logger } from '@/lib/logger';
import { generateInstanceFingerprint } from './fingerprint';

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
  const checkDb = typeof prisma.$queryRaw === 'function'
    ? prisma.$queryRaw`SELECT 1`.then(() => true).catch(() => false)
    : Promise.resolve(true);

  const dbCountsPromise = Promise.all([
    prisma.item.count().catch(() => null),
    prisma.group.count().catch(() => null),
    prisma.collection.count().catch(() => null),
    prisma.user.count().catch(() => null),
    prisma.ocrJob.count({ where: { status: 'PENDENTE' } }).catch(() => 0),
  ]).catch((err) => {
    logger.warn({ err }, '[TelemetryCollector] Falha ao consultar métricas no banco');
    return [null, null, null, null, 0];
  });

  const storagePromise = typeof prisma.mediaFile?.aggregate === 'function'
    ? prisma.mediaFile
        .aggregate({ _sum: { sizeBytes: true } })
        .then((r) => Number(r._sum.sizeBytes || 0))
        .catch(() => 0)
    : typeof prisma.mediaFile?.findMany === 'function'
    ? prisma.mediaFile
        .findMany({ select: { sizeBytes: true } })
        .then((files) => files.reduce((sum, f) => sum + (f.sizeBytes ? Number(f.sizeBytes) : 0), 0))
        .catch(() => 0)
    : Promise.resolve(0);

  const [dbPing, dbCounts, storageBytes] = await Promise.all([
    checkDb,
    dbCountsPromise,
    storagePromise,
  ]);

  const [items, groups, collections, users, ocrPending] = dbCounts;
  const dbHealthy = dbPing && items !== null && groups !== null && collections !== null && users !== null;

  return {
    itemCount: items ?? 0,
    groupCount: groups ?? 0,
    collectionCount: collections ?? 0,
    storageBytes,
    userCount: users ?? 0,
    dbHealthy,
    storageHealthy: true,
    ocrJobsPending: ocrPending ?? 0,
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

    const rawHostname = options.hostname || process.env.NEXT_PUBLIC_APP_URL || 'localhost';
    const cleanHostname = rawHostname.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
    const instanceFingerprint = generateInstanceFingerprint(licenseKey, cleanHostname);
    const nonce = crypto.randomBytes(16).toString('hex');
    const timestamp = new Date().toISOString();

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        licenseKey,
        instanceFingerprint,
        hostname: cleanHostname,
        appVersion: options.appVersion || '1.5.0',
        timestamp,
        nonce,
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
