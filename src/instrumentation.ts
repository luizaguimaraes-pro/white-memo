export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { startTelemetryHeartbeat } = await import('@/lib/license/telemetry-scheduler');
    startTelemetryHeartbeat();
  }
}
