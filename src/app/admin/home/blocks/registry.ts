import type { HomeSection } from '@/lib/brand/contract';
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
import { partnerGalleryBlock } from './partner-gallery';
import { themeCardsBlock } from './theme-cards';
import { peopleGridBlock } from './people-grid';
import { navigationBarBlock } from './navigation-bar';
import { footerBlock } from './footer';
import { timelineBlock } from './timeline';
import { videoCarouselBlock, videoCategoryBlock } from './video-blocks';
import { estadosGovernadosBlock, estadoDetalheBlock } from './estados-blocks';
import { columnsBlock } from './columns-block';

/**
 * Catálogo de blocos do editor da home.
 */
export const HOME_BLOCKS: BlockRegistry = {
  'navigation-bar': navigationBarBlock,
  hero: heroBlock,
  banner: bannerBlock,
  intro: introBlock,
  search: searchBlock,
  'section-title': sectionTitleBlock,
  highlights: highlightsBlock,
  'theme-cards': themeCardsBlock,
  'people-grid': peopleGridBlock,
  'featured-collections': featuredCollectionsBlock,
  'group-showcase': groupShowcaseBlock,
  'collection-rows': collectionRowsBlock,
  'video-carousel': videoCarouselBlock,
  'video-category': videoCategoryBlock,
  'recent-items': recentItemsBlock,
  timeline: timelineBlock,
  'estados-governados': estadosGovernadosBlock,
  'estado-detalhe': estadoDetalheBlock,
  'rich-text': richTextBlock,
  columns: columnsBlock,
  'partner-gallery': partnerGalleryBlock,
  footer: footerBlock,
};

/** Categorias para filtro da paleta do editor. */
export const BLOCK_CATEGORIES = [
  { id: 'all', label: 'Todos' },
  { id: 'media', label: 'Mídia & Destaques' },
  { id: 'text', label: 'Conteúdo & Textos' },
  { id: 'acervo', label: 'Acervo & Coleções' },
] as const;

export type BlockCategoryId = (typeof BLOCK_CATEGORIES)[number]['id'];

/** Mapeamento de tipo de bloco para sua categoria. */
export const BLOCK_CATEGORY_MAP: Partial<Record<HomeSection['type'], BlockCategoryId>> = {
  'navigation-bar': 'media',
  hero: 'media',
  search: 'media',
  banner: 'media',
  'partner-gallery': 'media',
  'theme-cards': 'media',
  'video-carousel': 'media',
  'video-category': 'media',
  intro: 'text',
  'section-title': 'text',
  'rich-text': 'text',
  columns: 'text',
  'featured-collections': 'acervo',
  'group-showcase': 'acervo',
  'collection-rows': 'acervo',
  'recent-items': 'acervo',
  timeline: 'acervo',
  'estados-governados': 'acervo',
  'estado-detalhe': 'acervo',
  highlights: 'acervo',
  'people-grid': 'acervo',
  footer: 'text',
};

/** Ordem da paleta: do estrutural ao específico, que é a ordem de montagem. */
export const PALETTE_ORDER = [
  'hero',
  'navigation-bar',
  'search',
  'intro',
  'columns',
  'section-title',
  'theme-cards',
  'featured-collections',
  'group-showcase',
  'collection-rows',
  'video-category',
  'video-carousel',
  'recent-items',
  'people-grid',
  'estados-governados',
  'estado-detalhe',
  'timeline',
  'highlights',
  'banner',
  'partner-gallery',
  'rich-text',
  'footer',
] as const satisfies ReadonlyArray<keyof typeof HOME_BLOCKS>;
