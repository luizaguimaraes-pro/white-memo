import { notFound, permanentRedirect } from 'next/navigation';
import { PublishStatus } from '@/generated/prisma';
import { prisma } from '@/lib/db';
import { getPortalCustomConfig } from '@/lib/brand/portal-config';
import { buildCleanRedirectQuery } from '@/lib/seo/url';

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const ALLOWED_ITEM_REDIRECT_PARAMS = new Set(['fileId', 'pagina']);

export default async function LegacyAssetRedirectPage({ params, searchParams }: PageProps) {
  const [{ id }, sp, portalConfig] = await Promise.all([
    params,
    searchParams,
    getPortalCustomConfig(),
  ]);

  let targetSlug = portalConfig.legacyItemRedirects?.[id];

  if (!targetSlug) {
    const item = await prisma.item.findFirst({
      where: {
        status: PublishStatus.PUBLICADO,
        OR: [{ id }, { slug: id }],
      },
      select: { slug: true },
    });
    targetSlug = item?.slug;
  }

  if (!targetSlug) {
    notFound();
  }

  const qs = buildCleanRedirectQuery(sp, ALLOWED_ITEM_REDIRECT_PARAMS);
  permanentRedirect(`/item/${targetSlug}${qs ? `?${qs}` : ''}`);
}
