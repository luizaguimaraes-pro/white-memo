import { notFound, permanentRedirect } from 'next/navigation';
import { PublishStatus } from '@/generated/prisma';
import { prisma } from '@/lib/db';
import { getPortalCustomConfig } from '@/lib/brand/portal-config';
import { buildCleanRedirectQuery } from '@/lib/seo/url';

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const ALLOWED_COLLECTION_REDIRECT_PARAMS = new Set(['pagina', 'tipo', 'ordem']);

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
        status: PublishStatus.PUBLICADO,
        OR: [{ id }, { slug: id }],
      },
      select: { slug: true },
    });
    targetSlug = collection?.slug;
  }

  if (!targetSlug) {
    notFound();
  }

  const qs = buildCleanRedirectQuery(sp, ALLOWED_COLLECTION_REDIRECT_PARAMS);
  permanentRedirect(`/c/${targetSlug}${qs ? `?${qs}` : ''}`);
}
