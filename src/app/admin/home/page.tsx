import { CAN_EDIT, requireRole } from '@/lib/auth';
import { getSystemSetting } from '@/lib/system-settings';
import type { HomeSection } from '@/lib/brand/contract';
import { getTenantConfig, getTenantSkin } from '@/lib/brand/tenant';
import { HomeEditor } from './home-editor';

export const metadata = { title: 'Página inicial' };

export default async function AdminHomePage() {
  await requireRole(CAN_EDIT, '/admin');
  const config = await getTenantConfig();
  const skin = await getTenantSkin();
  const saved = await getSystemSetting<HomeSection[]>('home_sections');

  return <HomeEditor initialSections={saved ?? config.home} overridden={saved !== null} config={config} skin={skin} />;
}
