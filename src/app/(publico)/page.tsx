import { getTenantConfig } from '@/lib/brand/tenant';
import { HomeSections } from '@/components/home/home-sections';
import { acervoRepository } from '@/lib/home/repository';

export const revalidate = 60;

import { getSystemSetting } from '@/lib/system-settings';
import type { HomeSection } from '@/lib/brand/contract';

export default async function HomePage() {
  const config = await getTenantConfig();
  const dynamicSections = await getSystemSetting<HomeSection[]>('home_sections');
  const sections = dynamicSections ?? config.home;

  return <HomeSections sections={sections} repo={acervoRepository} />;
}
