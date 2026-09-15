import { NextResponse } from 'next/server';
import { releaseService } from '../../../../../lib/services/release-service';
import { ReleaseChannelEnum } from '../../../../../lib/schemas/license';
import { logger } from '../../../../../lib/logger';

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const version = searchParams.get('version') || '1.0.0';
    const channelParam = searchParams.get('channel') || 'STABLE';

    const channelParsed = ReleaseChannelEnum.safeParse(channelParam.toUpperCase());
    const channel = channelParsed.success ? channelParsed.data : 'STABLE';

    const result = await releaseService.checkRelease(version, channel);

    return NextResponse.json(result, {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    logger.error({ err: msg }, '[API/Releases/Check] Erro ao consultar releases');
    return NextResponse.json({ error: 'Erro ao consultar canal de releases.' }, { status: 500 });
  }
}
