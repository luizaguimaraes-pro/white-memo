import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { startTelemetryHeartbeat, stopTelemetryHeartbeat } from '../telemetry-scheduler';
import * as collector from '../telemetry-collector';

vi.mock('../telemetry-collector', () => ({
  dispatchHeartbeat: vi.fn(),
  collectInstanceTelemetry: vi.fn(),
}));

describe('Telemetry Scheduler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    stopTelemetryHeartbeat();
    delete process.env.CONTROL_PLANE_URL;
    delete process.env.WHITE_MEMO_LICENSE_KEY;
  });

  afterEach(() => {
    stopTelemetryHeartbeat();
    vi.useRealTimers();
  });

  it('não inicia se variáveis de ambiente estiverem ausentes', () => {
    const started = startTelemetryHeartbeat();
    expect(started).toBe(false);
    expect(collector.dispatchHeartbeat).not.toHaveBeenCalled();
  });

  it('inicia o agendador e despacha o heartbeat inicial', async () => {
    vi.useFakeTimers();
    vi.mocked(collector.dispatchHeartbeat).mockResolvedValue({
      success: true,
      data: { status: 'OK' },
    });

    const started = startTelemetryHeartbeat({
      controlPlaneUrl: 'http://localhost:3010',
      licenseKey: 'WMEMO-TEST-KEY',
      initialDelayMs: 100,
      intervalMs: 1000,
      hostname: 'test.local',
    });

    expect(started).toBe(true);

    // Avança o delay inicial
    await vi.advanceTimersByTimeAsync(150);

    expect(collector.dispatchHeartbeat).toHaveBeenCalledTimes(1);
    expect(collector.dispatchHeartbeat).toHaveBeenCalledWith(
      'http://localhost:3010',
      'WMEMO-TEST-KEY',
      expect.objectContaining({ hostname: 'test.local' })
    );

    // Avança o próximo intervalo
    await vi.advanceTimersByTimeAsync(1000);
    expect(collector.dispatchHeartbeat).toHaveBeenCalledTimes(2);

    stopTelemetryHeartbeat();
  });

  it('interrompe o agendador sem erros', async () => {
    vi.useFakeTimers();
    startTelemetryHeartbeat({
      controlPlaneUrl: 'http://localhost:3010',
      licenseKey: 'WMEMO-TEST-KEY',
      initialDelayMs: 50,
      intervalMs: 500,
    });

    stopTelemetryHeartbeat();
    await vi.advanceTimersByTimeAsync(1000);

    // Não deve disparar após stop
    expect(collector.dispatchHeartbeat).not.toHaveBeenCalled();
  });
});
