import { logger } from '@/lib/logger';
import { dispatchHeartbeat } from './telemetry-collector';

let schedulerInterval: NodeJS.Timeout | null = null;
let initialTimeout: NodeJS.Timeout | null = null;

export interface TelemetrySchedulerOptions {
  readonly intervalMs?: number;
  readonly initialDelayMs?: number;
  readonly controlPlaneUrl?: string;
  readonly licenseKey?: string;
  readonly hostname?: string;
  readonly appVersion?: string;
}

/**
 * Inicia o agendador de telemetria periódica para comunicação com o Control Plane.
 * Opera de forma resiliente e não-bloqueante via interval.unref().
 */
export function startTelemetryHeartbeat(options: TelemetrySchedulerOptions = {}): boolean {
  if (schedulerInterval || initialTimeout) {
    logger.debug('[TelemetryScheduler] Agendador de telemetria já está em execução.');
    return true;
  }

  const controlPlaneUrl = options.controlPlaneUrl || process.env.CONTROL_PLANE_URL;
  const licenseKey = options.licenseKey || process.env.WHITE_MEMO_LICENSE_KEY;
  const hostname = options.hostname || process.env.NEXT_PUBLIC_APP_URL || 'localhost:3000';
  const appVersion = options.appVersion || '1.5.0';
  const intervalMs = options.intervalMs || 300_000; // 5 minutos padrão
  const initialDelayMs = options.initialDelayMs ?? 3_000; // 3 segundos para warm-up

  if (!controlPlaneUrl || !licenseKey) {
    logger.info(
      '[TelemetryScheduler] Telemetria contínua inativa: CONTROL_PLANE_URL ou WHITE_MEMO_LICENSE_KEY não definidos no ambiente.'
    );
    return false;
  }

  const executeHeartbeat = async (): Promise<void> => {
    try {
      const result = await dispatchHeartbeat(controlPlaneUrl, licenseKey, {
        hostname,
        appVersion,
      });

      if (result.success) {
        logger.debug(
          { hostname, status: result.data?.status },
          '[TelemetryScheduler] Heartbeat periódico transmitido com sucesso ao Control Plane'
        );
      } else {
        logger.warn(
          { error: result.error || result.data },
          '[TelemetryScheduler] Falha na transmissão de telemetria'
        );
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      logger.warn({ err: msg }, '[TelemetryScheduler] Erro inesperado no ciclo de telemetria');
    }
  };

  // Disparo inicial após o warm-up
  initialTimeout = setTimeout(() => {
    initialTimeout = null;
    void executeHeartbeat();
  }, initialDelayMs);
  initialTimeout.unref();

  // Ciclo recorrente
  schedulerInterval = setInterval(() => {
    void executeHeartbeat();
  }, intervalMs);
  schedulerInterval.unref();

  logger.info(
    {
      controlPlaneUrl,
      intervalSeconds: Math.round(intervalMs / 1000),
      hostname,
    },
    '[TelemetryScheduler] Serviço de telemetria e heartbeat iniciado com sucesso'
  );

  return true;
}

/**
 * Interrompe o agendador de telemetria (útil para testes unitários ou shutdown suave).
 */
export function stopTelemetryHeartbeat(): void {
  if (initialTimeout) {
    clearTimeout(initialTimeout);
    initialTimeout = null;
  }
  if (schedulerInterval) {
    clearInterval(schedulerInterval);
    schedulerInterval = null;
    logger.debug('[TelemetryScheduler] Agendador de telemetria interrompido.');
  }
}
