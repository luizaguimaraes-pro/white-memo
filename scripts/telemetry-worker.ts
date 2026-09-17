import dotenv from 'dotenv';
import path from 'node:path';
import Module from 'node:module';

// 1. Carrega variáveis locais do ambiente
dotenv.config({ path: path.join(__dirname, '../.env') });

// 2. Intercepta 'server-only' para execução CLI pura (fora do bundler do Next.js)
type RequireFunction = (this: unknown, id: string, ...args: unknown[]) => unknown;
const originalRequire = Module.prototype.require as unknown as RequireFunction;
(Module.prototype as unknown as { require: RequireFunction }).require = function (
  this: unknown,
  id: string,
  ...args: unknown[]
) {
  if (id === 'server-only') return {};
  return originalRequire.apply(this, [id, ...args]);
};

async function startWorker(): Promise<void> {
  const { dispatchHeartbeat } = await import('../src/lib/license/telemetry-collector');
  const { logger } = await import('../src/lib/logger');

  const CONTROL_PLANE_URL = process.env.CONTROL_PLANE_URL || 'http://localhost:3010';
  const LICENSE_KEY = process.env.WHITE_MEMO_LICENSE_KEY;
  const HOSTNAME = process.env.NEXT_PUBLIC_APP_URL || 'localhost:3000';
  const INTERVAL_SECONDS = Number(process.env.TELEMETRY_INTERVAL_SECONDS || '300'); // 5 minutos padrão
  const APP_VERSION = '1.5.0';

  if (!LICENSE_KEY) {
    logger.error('[TelemetryWorker] Variável WHITE_MEMO_LICENSE_KEY não está configurada no .env. Abortando.');
    process.exit(1);
  }

  logger.info(
    {
      controlPlaneUrl: CONTROL_PLANE_URL,
      licenseKey: `${LICENSE_KEY.slice(0, 10)}...`,
      intervalSeconds: INTERVAL_SECONDS,
      hostname: HOSTNAME,
    },
    '[TelemetryWorker] Iniciando Daemon de Telemetria e Heartbeat do White Memo'
  );

  let isRunning = true;

  const sendCycle = async (): Promise<void> => {
    if (!isRunning) return;
    try {
      const res = await dispatchHeartbeat(CONTROL_PLANE_URL, LICENSE_KEY, {
        hostname: HOSTNAME,
        appVersion: APP_VERSION,
      });

      if (res.success) {
        logger.info(
          {
            status: res.data?.status,
            directives: res.data?.directives,
            timestamp: new Date().toISOString(),
          },
          '[TelemetryWorker] Heartbeat transmitido com sucesso ao Control Plane'
        );
      } else {
        logger.warn(
          { error: res.error || res.data },
          '[TelemetryWorker] Falha ao transmitir heartbeat ao Control Plane'
        );
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      logger.error({ err: msg }, '[TelemetryWorker] Erro inesperado durante ciclo de telemetria');
    }
  };

  // Disparo inicial
  await sendCycle();

  // Agendamento periódico
  const timer = setInterval(() => {
    void sendCycle();
  }, INTERVAL_SECONDS * 1000);

  // Encerramento limpo
  const shutdown = (signal: string): void => {
    logger.info({ signal }, '[TelemetryWorker] Recebido sinal de encerramento. Finalizando worker...');
    isRunning = false;
    clearInterval(timer);
    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

void startWorker();
