import { NextResponse } from 'next/server';
import { z } from 'zod';
import { licenseService } from '../../../../../lib/services/license-service';
import { issueLicenseSchema } from '../../../../../lib/schemas/license';
import { logger } from '../../../../../lib/logger';

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const authHeader = request.headers.get('authorization');
    const adminKey = process.env.ADMIN_API_KEY || 'memo_control_plane_dev_secret_key_2026';

    if (!authHeader || authHeader !== `Bearer ${adminKey}`) {
      logger.warn('[API/Licenses/Issue] Tentativa de emissão não autorizada');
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
