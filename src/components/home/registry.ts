import type { SectionRegistry } from '@/components/home/types';
import { Hero } from '@/components/home/sections/hero';
import { Banner } from '@/components/home/sections/banner';
import { Intro } from '@/components/home/sections/intro';
import { Search } from '@/components/home/sections/search';
import { SectionTitle } from '@/components/home/sections/section-title';
import { Highlights } from '@/components/home/sections/highlights';
import { ThemeCards } from '@/components/home/sections/theme-cards';
import { PeopleGrid } from '@/components/home/sections/people-grid';
import { FeaturedCollections } from '@/components/home/sections/featured-collections';
import { GroupShowcase } from '@/components/home/sections/group-showcase';
import { CollectionRows } from '@/components/home/sections/collection-rows';
import { VideoCarousel } from '@/components/home/sections/video-carousel';
import { VideoCategory } from '@/components/home/sections/video-category';
import { RecentItems } from '@/components/home/sections/recent-items';
import { RichText } from '@/components/home/sections/rich-text';
import { Columns } from '@/components/home/sections/columns';
import { PartnerGallery } from '@/components/home/sections/partner-gallery';
import { NavigationBar } from '@/components/home/sections/navigation-bar';
import { Footer } from '@/components/home/sections/footer';
import { Timeline } from '@/components/home/sections/timeline';
import { EstadosGovernados } from '@/components/home/sections/estados-governados';
import { EstadoDetalhe } from '@/components/home/sections/estado-detalhe';

/**
 * Catálogo de seções da home.
 *
 * Este é o único ponto de composição: acrescentar um tipo de seção é escrever
 * o arquivo dela e registrar uma linha aqui. Nenhuma página muda, nenhum
 * `switch` cresce e nenhuma seção existente é reaberta para isso.
 *
 * O mesmo mecanismo atende uma seção exclusiva de um cliente: registre-a aqui
 * atrás do tipo declarado no contrato e ela passa a existir para quem a
 * declarar na configuração — sem fork do produto.
 */
export const SECTIONS: SectionRegistry = {
  hero: Hero,
  banner: Banner,
  intro: Intro,
  search: Search,
  'section-title': SectionTitle,
  highlights: Highlights,
  'theme-cards': ThemeCards,
  'people-grid': PeopleGrid,
  'featured-collections': FeaturedCollections,
  'group-showcase': GroupShowcase,
  'collection-rows': CollectionRows,
  'video-carousel': VideoCarousel,
  'video-category': VideoCategory,
  'recent-items': RecentItems,
  timeline: Timeline,
  'rich-text': RichText,
  columns: Columns,
  'partner-gallery': PartnerGallery,
  'estados-governados': EstadosGovernados,
  'estado-detalhe': EstadoDetalhe,
  'navigation-bar': NavigationBar,
  footer: Footer,
};
