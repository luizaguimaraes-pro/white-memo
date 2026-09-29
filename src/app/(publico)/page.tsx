import type { Metadata } from 'next';
import { getTenantConfig } from '@/lib/brand/tenant';
import { HomeSections } from '@/components/home/home-sections';
import { acervoRepository } from '@/lib/home/repository';
import { getSystemSetting } from '@/lib/system-settings';
import type { HomeSection } from '@/lib/brand/contract';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const config = await getTenantConfig();
  const rawInstitutionUrl = config.institution.url?.replace(/\/$/, '');
  const fallbackUrl =
    (process.env.APP_URL || process.env.NEXT_PUBLIC_SITE_URL)?.replace(/\/$/, '') || 'http://localhost:3000';
  const baseUrl = rawInstitutionUrl && rawInstitutionUrl.startsWith('http') ? rawInstitutionUrl : fallbackUrl;

  const description =
    config.institution.description ||
    config.institution.tagline ||
    'Centro de Memória digital com acervo de documentos, fotografias, vídeos e registros históricos.';

  const ogImage = config.brand.logo?.header?.src || config.brand.logo?.mark?.src || '/favicon.png';
  const ogImageUrl = ogImage.startsWith('http')
    ? ogImage
    : `${baseUrl}${ogImage.startsWith('/') ? '' : '/'}${ogImage}`;

  return {
    title: `${config.institution.name} — ${config.institution.organization || 'Centro de Memória'}`,
    description,
    alternates: {
      canonical: baseUrl,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-image-preview': 'large',
        'max-video-preview': -1,
        'max-snippet': -1,
      },
    },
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
  const config = await getTenantConfig();
  const dynamicSections = await getSystemSetting<HomeSection[]>('home_sections');
  const sections = dynamicSections ?? config.home;

  return <HomeSections sections={sections} repo={acervoRepository} />;
}
