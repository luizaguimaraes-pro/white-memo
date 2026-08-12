import { config } from '@config/index';
import { HomeSections } from '@/components/home/home-sections';
import { acervoRepository } from '@/lib/home/repository';

/**
 * A home consulta o banco, então não pode ficar congelada no build: um item
 * aprovado pela curadoria precisa aparecer sem novo deploy. Um minuto é
 * suficiente para um acervo — a carga de leitura é alta, a de escrita não.
 */
export const revalidate = 60;

/**
 * Home montada a partir da configuração.
 *
 * A página faz uma coisa só: liga a lista de seções do cliente ao acervo. A
 * ordem e a composição são dados, não código — um arquivo público põe a busca
 * acima de tudo, uma fundação de memória abre com narrativa, e nenhum dos dois
 * exige um fork.
 *
 * Nenhuma outra página muda com isso: coleção, grupo, item e busca seguem o
 * padrão do produto para todos os clientes, e é isso que permite corrigi-las
 * uma vez só para toda a base instalada.
 */
import { getSystemSetting } from '@/lib/system-settings';
import type { HomeSection } from '@/lib/brand/contract';

export default async function HomePage() {
  const dynamicSections = await getSystemSetting<HomeSection[]>('home_sections');
  const sections = dynamicSections ?? config.home;

  return <HomeSections sections={sections} repo={acervoRepository} />;
}
