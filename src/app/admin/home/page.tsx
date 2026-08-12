import { CAN_EDIT, requireRole } from '@/lib/auth';
import { getSystemSetting } from '@/lib/system-settings';
import type { HomeSection } from '@/lib/brand/contract';
import { config } from '@config/index';
import { HomeEditor } from './home-editor';

export const metadata = { title: 'Página inicial' };

export default async function AdminHomePage() {
  // O layout garante que há sessão; aqui vale o mesmo papel exigido pelas
  // actions, para quem não pode editar não abrir o construtor e só descobrir
  // ao clicar em salvar.
  await requireRole(CAN_EDIT, '/admin');

  const saved = await getSystemSetting<HomeSection[]>('home_sections');

  return <HomeEditor initialSections={saved ?? config.home} overridden={saved !== null} />;
}
