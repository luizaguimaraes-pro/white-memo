import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { logger } from '@/lib/logger';

function isValidTelemetryToken(provided: string): boolean {
  const configured =
    process.env.TELEMETRY_SECRET ||
    (process.env.NODE_ENV === 'test' ? 'telemetry_secret_token' : '');

  if (!configured || configured.length < 16) {
    return false;
  }

  const a = Buffer.from(provided);
  const b = Buffer.from(configured);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get('authorization');
    const clientId = request.headers.get('x-client-id');

    if (!clientId) {
      logger.warn('[API/Telemetry] Requisição rejeitada: x-client-id ausente.');
      return NextResponse.json({ error: 'Client ID ausente' }, { status: 400 });
    }

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      logger.warn(`[API/Telemetry] Requisição rejeitada para ${clientId}: Token ausente ou inválido.`);
      return NextResponse.json({ error: 'Token inválido' }, { status: 401 });
    }

    const rawToken = authHeader.replace('Bearer ', '').trim();
    if (!isValidTelemetryToken(rawToken)) {
       logger.warn(`[API/Telemetry] Falha de autenticação para o cliente: ${clientId}`);
       return NextResponse.json({ error: 'Acesso negado' }, { status: 401 });
    }

    // Extrair o payload JSON enviado pelo jq no bash
    const payload = await request.json();

    // Log estruturado do payload
    logger.info({
      client: clientId,
      metrics: payload
    }, '[API/Telemetry] Heartbeat recebido e registrado com sucesso.');

    return NextResponse.json({ status: 'ok', receivedAt: new Date().toISOString() }, { status: 201 });

  } catch (error) {
    logger.error({ err: error }, '[API/Telemetry] Erro interno ao processar heartbeat');
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 });
  }
}
