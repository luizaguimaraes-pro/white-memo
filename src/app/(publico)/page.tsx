import type { Metadata } from 'next';
import { getTenantConfig } from '@/lib/brand/tenant';
import { HomeSections } from '@/components/home/home-sections';
import { acervoRepository } from '@/lib/home/repository';
import { getSystemSetting } from '@/lib/system-settings';
import type { HomeSection } from '@/lib/brand/contract';
import { DEFAULT_INDEXABLE_ROBOTS, resolvePublicBaseUrl, toAbsoluteUrl } from '@/lib/seo/url';
import { resolveHomeVideoIndexing } from '@/lib/seo/home-videos';
import { HomeVideosStructuredData } from '@/components/seo';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const config = await getTenantConfig();
  const baseUrl = await resolvePublicBaseUrl(config.institution.url);

  const description =
    config.institution.description ||
    config.institution.tagline ||
    'Centro de Memória digital com acervo de documentos, fotografias, vídeos e registros históricos.';

  const ogImage = config.brand.logo?.header?.src || config.brand.logo?.mark?.src || '/favicon.png';
  const ogImageUrl = toAbsoluteUrl(ogImage, baseUrl);

  return {
    title: `${config.institution.name} — ${config.institution.organization || 'Centro de Memória'}`,
    description,
    alternates: {
      canonical: baseUrl,
    },
    robots: DEFAULT_INDEXABLE_ROBOTS,
    openGraph: {
      title: `${config.institution.name} — ${config.institution.organization || 'Centro de Memória'}`,
      description,
      url: baseUrl,
      images: [{ url: ogImageUrl, alt: config.institution.name }],
      type: 'website',
      siteName: config.institution.name,
      locale: config.institution.locale ? config.institution.locale.replace('-', '_') : 'pt_BR',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${config.institution.name} — ${config.institution.organization || 'Centro de Memória'}`,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function HomePage() {
  const [config, dynamicSections] = await Promise.all([
    getTenantConfig(),
    getSystemSetting<HomeSection[]>('home_sections'),
  ]);
  const sections = dynamicSections ?? config.home;
  const baseUrl = await resolvePublicBaseUrl(config.institution.url);
  const { hrefMap, videos } = await resolveHomeVideoIndexing(sections, baseUrl, '/');

  return (
    <>
      <HomeVideosStructuredData
        videos={videos}
        baseUrl={baseUrl}
        institutionName={config.institution.name}
      />
      <HomeSections sections={sections} repo={acervoRepository} videoHrefs={hrefMap} />
    </>
  );
}
