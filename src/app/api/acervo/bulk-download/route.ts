import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { PublishStatus } from '@/generated/prisma';
import { getCollectionDownloadableItems, getGroupDownloadableCollections } from '@/lib/queries';
import { checkRateLimit } from '@/lib/security/rate-limiter';
import { buildRateLimitResponse, extractClientIp } from '@/lib/security/request-guards';

export async function GET(request: Request) {
  const clientIp = extractClientIp(request.headers);
  const limit = checkRateLimit(`bulkdl:ip:${clientIp}`, {
    maxRequests: 30,
    windowSeconds: 60,
  });
  if (!limit.success) {
    return buildRateLimitResponse(
      limit.resetMs,
      'Limite de consultas para download atingido. Aguarde alguns segundos.',
    );
  }

  const { searchParams } = new URL(request.url);
  const collectionSlug = searchParams.get('collectionSlug')?.trim();
  const groupSlug = searchParams.get('groupSlug')?.trim();

  if (collectionSlug) {
    // Exige coleção PUBLICADO para impedir enumeração/vazamento de rascunhos
    const collection = await prisma.collection.findFirst({
      where: { slug: collectionSlug, status: PublishStatus.PUBLICADO },
      select: { id: true },
    });
    if (!collection) {
      return NextResponse.json({ items: [] }, { status: 404 });
    }
    const items = await getCollectionDownloadableItems(collection.id);
    return NextResponse.json({ items });
  }

  if (groupSlug) {
    const group = await prisma.group.findUnique({
      where: { slug: groupSlug },
      select: { id: true, name: true },
    });
    if (!group) {
      return NextResponse.json({ collections: [] }, { status: 404 });
    }
    const collections = await getGroupDownloadableCollections(group.id, group.name);
    return NextResponse.json({ collections });
  }

  return NextResponse.json({ error: 'Parâmetro collectionSlug ou groupSlug obrigatório.' }, { status: 400 });
}

