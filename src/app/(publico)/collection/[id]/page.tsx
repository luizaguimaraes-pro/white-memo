import { notFound, permanentRedirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { getPortalCustomConfig } from '@/lib/brand/portal-config';

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function LegacyCollectionRedirectPage({ params, searchParams }: PageProps) {
  const [{ id }, sp, portalConfig] = await Promise.all([
    params,
    searchParams,
    getPortalCustomConfig(),
  ]);

  let targetSlug = portalConfig.legacyCollectionRedirects?.[id];

  if (!targetSlug) {
    const collection = await prisma.collection.findFirst({
      where: {
        OR: [{ id }, { slug: id }],
      },
      select: { slug: true },
    });
    targetSlug = collection?.slug;
  }

  if (!targetSlug) {
    notFound();
  }

  const query = new URLSearchParams();
  for (const [key, val] of Object.entries(sp)) {
    if (typeof val === 'string') query.set(key, val);
    else if (Array.isArray(val)) val.forEach((v) => query.append(key, v));
  }
  const qs = query.toString();

  permanentRedirect(`/c/${targetSlug}${qs ? `?${qs}` : ''}`);
}

