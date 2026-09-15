import { NextResponse } from 'next/server';
import { z } from 'zod';
import { licenseService } from '../../../../../lib/services/license-service';
import { logger } from '../../../../../lib/logger';

const verifyLicenseBodySchema = z.object({
  licenseKey: z.string().min(1, 'Chave de licença obrigatória'),
  token: z.string().optional(),
  domain: z.string().optional(),
});

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsed = verifyLicenseBodySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Dados inválidos.', fieldErrors: z.flattenError(parsed.error).fieldErrors },
        { status: 400 }
      );
    }

    const { licenseKey, token, domain } = parsed.data;
    const result = await licenseService.verifyLicense(licenseKey, token, domain);

    if (!result.valid) {
      return NextResponse.json(
        {
          valid: false,
          isExpired: result.isExpired,
          inGracePeriod: result.inGracePeriod,
          error: result.error,
        },
        { status: result.isExpired && !result.inGracePeriod ? 403 : 400 }
      );
    }

    return NextResponse.json({
      valid: true,
      isExpired: result.isExpired,
      inGracePeriod: result.inGracePeriod,
      daysUntilExpiration: result.daysUntilExpiration,
      payload: result.payload,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    logger.error({ err: msg }, '[API/Licenses/Verify] Erro ao verificar licença');
    return NextResponse.json({ error: 'Erro interno ao validar licença.' }, { status: 500 });
  }
}
