/**
 * Skins arquetípicas — o catálogo de prateleira.
 *
 * Cada skin altera estrutura de layout e hierarquia, não apenas cor. É isso
 * que impede a percepção de "mesmo site com a cor trocada", que é o principal
 * risco reputacional de um white label.
 */
import type { SkinId, FormConfig, TypographyConfig, MotionIntensity } from './contract';

export interface SkinPreset {
  id: SkinId;
  label: string;
  /** Para quem esta skin foi desenhada — usado no material comercial. */
  audience: string;
  typography: Omit<TypographyConfig, 'stylesheet'>;
  form: FormConfig;
  motion: MotionIntensity;
  layout: {
    /** Hero editorial ocupa a tela; compacto cede espaço à busca. */
    hero: 'full-bleed' | 'banner' | 'compact' | 'none';
    /** Como os itens do acervo são apresentados por padrão. */
    itemDisplay: 'grid' | 'list' | 'masonry';
    /**
     * Estrutura do cabeçalho.
     *
     * `band` — faixa institucional na cor da marca, com a marca centralizada
     * abaixo. É a convenção de instituição pública brasileira: pesada, formal,
     * reconhecível.
     *
     * `clean` — cabeçalho claro, uma linha só, marca à esquerda e navegação à
     * direita. Mais leve para leitura prolongada e mais próximo do repertório
     * visual contemporâneo.
     */
    header: 'band' | 'clean';
    /** Cabeçalho fixo ajuda acervo grande; solto favorece leitura. */
    headerBehavior: 'sticky' | 'static';
    /** Elemento-assinatura da skin, exibido na home quando há dados. */
    signature: 'timeline' | 'table' | 'gallery' | 'citation' | 'milestones';
    /** Largura do corpo de texto em ch — legibilidade acima de estética. */
    proseWidth: number;
  };
}

export const SKINS: Record<SkinId, SkinPreset> = {
  'institucional-moderno': {
    id: 'institucional-moderno',
    label: 'Institucional Moderno',
    audience: 'Institutos, agências, fundações e centros de pesquisa que querem parecer contemporâneos',
    // Sem serifada de display: uma única família em pesos distintos lê como
    // produto digital, não como impresso. É o que dá a leitura "tecnológica".
    typography: { display: 'Inter', displayKind: 'sans', body: 'Inter', bodyKind: 'sans', scale: 'default', baseSize: 16 },
    form: { radius: 'round', density: 'comfortable', elevation: 'layered', borderWeight: 'hairline' },
    motion: 'subtle',
    layout: {
      hero: 'banner',
      itemDisplay: 'grid',
      header: 'clean',
      headerBehavior: 'sticky',
      signature: 'timeline',
      proseWidth: 70,
    },
  },

  'arquivo-publico': {
    id: 'arquivo-publico',
    label: 'Arquivo Público',
    audience: 'Arquivos estaduais e municipais, tribunais, órgãos de controle',
    typography: { display: 'Lora', displayKind: 'serif', body: 'Inter', bodyKind: 'sans', scale: 'compact', baseSize: 15 },
    form: { radius: 'sharp', density: 'compact', elevation: 'flat', borderWeight: 'defined' },
    motion: 'none',
    layout: {
      hero: 'compact',
      itemDisplay: 'list',
      header: 'band',
      headerBehavior: 'sticky',
      signature: 'table',
      proseWidth: 78,
    },
  },

  'fundacao-memoria': {
    id: 'fundacao-memoria',
    label: 'Fundação de Memória',
    audience: 'Fundações partidárias, sindicatos, institutos e centros de memória política',
    typography: { display: 'Playfair Display', displayKind: 'serif', body: 'Inter', bodyKind: 'sans', scale: 'editorial', baseSize: 17 },
    form: { radius: 'soft', density: 'comfortable', elevation: 'layered', borderWeight: 'hairline' },
    motion: 'subtle',
    layout: {
      hero: 'banner',
      itemDisplay: 'grid',
      header: 'band',
      headerBehavior: 'sticky',
      signature: 'timeline',
      proseWidth: 68,
    },
  },

  'museu-contemporaneo': {
    id: 'museu-contemporaneo',
    label: 'Museu Contemporâneo',
    audience: 'Museus, centros culturais e galerias',
    typography: { display: 'Space Grotesk', displayKind: 'sans', body: 'Space Grotesk', bodyKind: 'sans', scale: 'editorial', baseSize: 16 },
    form: { radius: 'sharp', density: 'comfortable', elevation: 'flat', borderWeight: 'hairline' },
    motion: 'expressive',
    layout: {
      hero: 'full-bleed',
      itemDisplay: 'masonry',
      header: 'clean',
      headerBehavior: 'static',
      signature: 'gallery',
      proseWidth: 62,
    },
  },

  'acervo-academico': {
    id: 'acervo-academico',
    label: 'Acervo Acadêmico',
    audience: 'Universidades, bibliotecas e centros de pesquisa',
    typography: { display: 'Source Serif 4', displayKind: 'serif', body: 'Inter', bodyKind: 'sans', scale: 'default', baseSize: 16 },
    form: { radius: 'soft', density: 'compact', elevation: 'flat', borderWeight: 'hairline' },
    motion: 'subtle',
    layout: {
      hero: 'compact',
      itemDisplay: 'list',
      header: 'clean',
      headerBehavior: 'sticky',
      signature: 'citation',
      proseWidth: 72,
    },
  },

  'memoria-empresarial': {
    id: 'memoria-empresarial',
    label: 'Memória Empresarial',
    audience: 'Museus corporativos, centenários e projetos de marca',
    typography: { display: 'Inter', displayKind: 'sans', body: 'Inter', bodyKind: 'sans', scale: 'default', baseSize: 16 },
    form: { radius: 'round', density: 'comfortable', elevation: 'layered', borderWeight: 'hairline' },
    motion: 'subtle',
    layout: {
      hero: 'full-bleed',
      itemDisplay: 'grid',
      header: 'clean',
      headerBehavior: 'sticky',
      signature: 'milestones',
      proseWidth: 66,
    },
  },
};

export function skinOf(id: SkinId): SkinPreset {
  return SKINS[id];
}
