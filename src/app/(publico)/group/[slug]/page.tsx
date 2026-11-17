import { permanentRedirect } from 'next/navigation';
import { getPortalCustomConfig } from '@/lib/brand/portal-config';
import { buildCleanRedirectQuery } from '@/lib/seo/url';

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const ALLOWED_GROUP_REDIRECT_PARAMS = new Set(['pagina']);

export default async function LegacyGroupRedirectPage({ params, searchParams }: PageProps) {
  const [{ slug }, sp, portalConfig] = await Promise.all([
    params,
    searchParams,
    getPortalCustomConfig(),
  ]);

  const mappedSlug = portalConfig.legacyGroupRedirects?.[slug] || slug;
  const statesGroupSlug = portalConfig.states?.groupSlug;
  const statesRouteBase = portalConfig.states?.routeBase || '/estados';

  const qs = buildCleanRedirectQuery(sp, ALLOWED_GROUP_REDIRECT_PARAMS);

  if (statesGroupSlug && mappedSlug === statesGroupSlug) {
    permanentRedirect(`${statesRouteBase}${qs ? `?${qs}` : ''}`);
  }

  permanentRedirect(`/g/${mappedSlug}${qs ? `?${qs}` : ''}`);
}
