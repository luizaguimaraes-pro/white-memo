import { permanentRedirect } from 'next/navigation';
import { buildCleanRedirectQuery } from '@/lib/seo/url';

interface LegacyPersonalitySlugPageProps {
  readonly params: Promise<{ readonly slug: string }>;
  readonly searchParams?: Promise<{ readonly [key: string]: string | string[] | undefined }>;
}

/**
 * Rota legada `/personalities/[slug]` consolidada via 308 para `/p/[slug]`,
 * evitando duplicidade de índice no Google Search Console.
 */
export default async function LegacyPersonalitySlugPage({
  params,
  searchParams,
}: LegacyPersonalitySlugPageProps) {
  const [{ slug }, resolvedSp] = await Promise.all([
    params,
    searchParams ?? Promise.resolve({} as { readonly [key: string]: string | string[] | undefined }),
  ]);

  const qs = buildCleanRedirectQuery(resolvedSp);
  permanentRedirect(qs ? `/p/${encodeURIComponent(slug)}?${qs}` : `/p/${encodeURIComponent(slug)}`);
}

