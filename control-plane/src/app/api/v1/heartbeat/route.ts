import { NextResponse } from 'next/server';
import { z } from 'zod';
import { telemetryService } from '../../../../lib/services/telemetry-service';
import { heartbeatPayloadSchema } from '../../../../lib/schemas/license';
import { logger } from '../../../../lib/logger';

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const clientIp = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || request.headers.get('x-real-ip') || undefined;
    const body: unknown = await request.json();
    const parsed = heartbeatPayloadSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Formato de telemetria inválido.', fieldErrors: z.flattenError(parsed.error).fieldErrors },
        { status: 400 }
      );
    }

    const result = await telemetryService.processHeartbeat(parsed.data, clientIp);

    return NextResponse.json(
      {
        status: result.status,
        directives: result.directives,
        serverTime: new Date().toISOString(),
      },
      { status: result.status === 'REJECTED' ? 403 : 200 }
    );
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    logger.error({ err: msg }, '[API/Heartbeat] Erro ao processar telemetria');
    return NextResponse.json({ error: 'Erro interno ao processar telemetria.' }, { status: 500 });
  }
}
