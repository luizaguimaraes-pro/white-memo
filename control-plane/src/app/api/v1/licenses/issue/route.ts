import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { licenseService } from '../../../../../lib/services/license-service';
import { issueLicenseSchema } from '../../../../../lib/schemas/license';
import { logger } from '../../../../../lib/logger';
import { env } from '../../../../../env';

function isAuthorizedAdmin(authHeader: string | null): boolean {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return false;
  }
  const token = authHeader.slice(7).trim();
  const expectedKey = env.ADMIN_API_KEY;
  if (!expectedKey || !token) {
    return false;
  }
  const tokenBuf = Buffer.from(token, 'utf-8');
  const expectedBuf = Buffer.from(expectedKey, 'utf-8');
  if (tokenBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(tokenBuf, expectedBuf);
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const authHeader = request.headers.get('authorization');

    if (!isAuthorizedAdmin(authHeader)) {
      logger.warn('[API/Licenses/Issue] Tentativa de emissão não autorizada ou chave inválida');
      return NextResponse.json({ error: 'Acesso não autorizado.' }, { status: 401 });
    }

    const body: unknown = await request.json();
    const parsed = issueLicenseSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Dados de emissão inválidos.', fieldErrors: z.flattenError(parsed.error).fieldErrors },
        { status: 400 }
      );
    }

    const result = await licenseService.issueLicense(parsed.data, 'admin_api');

    return NextResponse.json(
      {
        success: true,
        licenseKey: result.license.licenseKey,
        token: result.token,
        payload: result.payload,
        publicKeyPem: result.publicKeyPem,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    logger.error({ err: msg }, '[API/Licenses/Issue] Erro ao emitir licença');
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
