import { permanentRedirect } from 'next/navigation';
import { getPortalCustomConfig } from '@/lib/brand/portal-config';

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function LegacyGroupRedirectPage({ params, searchParams }: PageProps) {
  const [{ slug }, sp, portalConfig] = await Promise.all([
    params,
    searchParams,
    getPortalCustomConfig(),
  ]);

  const mappedSlug = portalConfig.legacyGroupRedirects?.[slug] || slug;
  const statesGroupSlug = portalConfig.states?.groupSlug;
  const statesRouteBase = portalConfig.states?.routeBase || '/estados';

  const query = new URLSearchParams();
  for (const [key, val] of Object.entries(sp)) {
    if (typeof val === 'string') query.set(key, val);
    else if (Array.isArray(val)) val.forEach((v) => query.append(key, v));
  }
  const qs = query.toString();

  if (statesGroupSlug && mappedSlug === statesGroupSlug) {
    permanentRedirect(`${statesRouteBase}${qs ? `?${qs}` : ''}`);
  }

  permanentRedirect(`/g/${mappedSlug}${qs ? `?${qs}` : ''}`);
}

