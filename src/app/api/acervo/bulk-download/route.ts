import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCollectionDownloadableItems, getGroupDownloadableCollections } from '@/lib/queries';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const collectionSlug = searchParams.get('collectionSlug')?.trim();
  const groupSlug = searchParams.get('groupSlug')?.trim();

  if (collectionSlug) {
    const collection = await prisma.collection.findUnique({
      where: { slug: collectionSlug },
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

