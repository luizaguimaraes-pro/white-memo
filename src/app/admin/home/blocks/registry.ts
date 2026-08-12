import type { BlockRegistry } from './types';
import { heroBlock } from './hero';
import { bannerBlock, searchBlock } from './media-blocks';
import { introBlock, richTextBlock, sectionTitleBlock } from './text-blocks';
import {
  collectionRowsBlock,
  featuredCollectionsBlock,
  groupShowcaseBlock,
  highlightsBlock,
  recentItemsBlock,
} from './acervo-blocks';

/**
 * Catálogo de blocos do editor da home.
 *
 * Único ponto de composição do lado da curadoria, como
 * `src/components/home/registry.ts` é do lado público. Acrescentar um tipo de
 * seção é escrever o arquivo do bloco e registrar uma linha aqui — a paleta, o
 * formulário de propriedades e a prévia passam a conhecê-lo sozinhos.
 *
 * Antes disto havia quatro lugares a editar (paleta, `switch` do formulário,
 * `switch` da prévia e o renderizador público), e eles já tinham
 * dessincronizado: quatro tipos registrados no lado público não podiam ser
 * criados pela interface.
 *
 * `timeline` continua de fora, deliberadamente: está no contrato e ainda não
 * tem renderizador público. Oferecê-lo na paleta criaria um bloco que o
 * curador monta, salva e nunca vê aparecer.
 */
export const HOME_BLOCKS: BlockRegistry = {
  hero: heroBlock,
  banner: bannerBlock,
  intro: introBlock,
  search: searchBlock,
  'section-title': sectionTitleBlock,
  highlights: highlightsBlock,
  'featured-collections': featuredCollectionsBlock,
  'group-showcase': groupShowcaseBlock,
  'collection-rows': collectionRowsBlock,
  'recent-items': recentItemsBlock,
  'rich-text': richTextBlock,
};

/** Ordem da paleta: do estrutural ao específico, que é a ordem de montagem. */
export const PALETTE_ORDER = [
  'hero',
  'search',
  'intro',
  'section-title',
  'featured-collections',
  'group-showcase',
  'collection-rows',
  'recent-items',
  'highlights',
  'banner',
  'rich-text',
] as const satisfies ReadonlyArray<keyof typeof HOME_BLOCKS>;
