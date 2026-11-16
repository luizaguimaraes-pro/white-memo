/**
 * Contrato de marca do Memo — a superfície que cada cliente configura.
 *
 * Regra inegociável do produto: nada específico de um cliente vive em `src/`.
 * Tudo que identifica a instituição entra por este contrato (arquivo de
 * configuração) ou pelo banco (taxonomia e conteúdo). Componente que precise
 * de uma cor literal está errado — deve consumir token semântico.
 */

export const BORDER_WEIGHT = {
  HAIRLINE: 'hairline',
  DEFINED: 'defined',
} as const;

export type BorderWeight = (typeof BORDER_WEIGHT)[keyof typeof BORDER_WEIGHT];

export const GRAMMATICAL_GENDER = {
  FEMININE: 'f',
  MASCULINE: 'm',
} as const;

export type GrammaticalGender = (typeof GRAMMATICAL_GENDER)[keyof typeof GRAMMATICAL_GENDER];

export type RadiusStyle = 'sharp' | 'soft' | 'round';
export type Density = 'comfortable' | 'compact';
export type Elevation = 'flat' | 'layered';
export type TypeScale = 'compact' | 'default' | 'editorial';
export type MotionIntensity = 'none' | 'subtle' | 'expressive';

/** Presets arquetípicos. Cada skin muda estrutura e hierarquia, não só cor. */
export type SkinId =
  | 'institucional-moderno'
  | 'arquivo-publico'
  | 'fundacao-memoria'
  | 'museu-contemporaneo'
  | 'acervo-academico'
  | 'memoria-empresarial';

export interface ImageRef {
  src: string;
  /** Texto alternativo — obrigatório: acessibilidade é requisito de licitação. */
  alt: string;
  width?: number;
  height?: number;
}

export interface InstitutionConfig {
  /** Nome do centro de memória. Ex.: "Centro de Memória Institucional". */
  name: string;
  /** Forma curta para cabeçalho e breadcrumb. */
  shortName: string;
  /** Instituição mantenedora. Ex.: "Arquivo Público Estadual". */
  organization: string;
  tagline: string;
  description: string;
  url: string;
  locale: string;
  /** Usado em copyright, termos e política de privacidade. */
  legalName?: string;
}

export interface BrandConfig {
  /** Cor de marca. A escala 50–950 é derivada daqui, nunca informada à mão. */
  primary: string;
  /** Cor de apoio opcional (destaques, badges). */
  secondary?: string;
  /** Matiz dos neutros. Neutro puro parece sujo ao lado de marca saturada. */
  neutralTint?: 'pure' | 'warm' | 'cool' | 'brand';
  /**
   * Logos são opcionais por decisão de produto: sem arquivo, o sistema compõe
   * um lockup tipográfico com a fonte e a cor do cliente. Assim uma implantação
   * nunca começa exibindo um espaço vazio ou a marca de outra instituição.
   */
  logo?: {
    header?: ImageRef;
    /** Versão para fundo escuro. Se ausente, usa `header`. */
    headerDark?: ImageRef;
    footer?: ImageRef;
    /** Símbolo isolado, sem tipografia — favicon, PWA, OG image. */
    mark?: ImageRef;
    /** Logo secundário ou submarca para projetos especiais. */
    secondary?: ImageRef;
  };
  favicon?: string;
  /** Estilo do cabeçalho (faixa institucional ou claro contemporâneo) */
  headerStyle?: 'band' | 'clean';
}

export interface TypographyConfig {
  /** Fonte de títulos. Nome de família CSS. */
  display: string;
  /**
   * Natureza da fonte de título, usada para montar a pilha de fallback.
   *
   * Não é detalhe: se a fonte do cliente falhar ao carregar, uma display sem
   * serifa caindo em Georgia troca a personalidade inteira da página. O
   * fallback tem que ser da mesma família visual.
   */
  displayKind?: 'sans' | 'serif';
  body: string;
  bodyKind?: 'sans' | 'serif';
  mono?: string;
  scale: TypeScale;
  baseSize: 15 | 16 | 17;
  /** URL de folha de fontes (Google Fonts, Adobe Fonts ou self-host). */
  stylesheet?: string;
}

export interface FormConfig {
  radius: RadiusStyle;
  density: Density;
  elevation: Elevation;
  borderWeight: BorderWeight;
}

/**
 * Termo do vocabulário da instituição.
 *
 * O gênero não é enfeite: o sistema escreve "Coleção salva" e "Grupo salvo".
 * Guardar só a palavra faria um cliente que renomeia "Coleção" para "Fundo"
 * ler "Fundo salva" em toda confirmação. Com o gênero, a concordância é
 * derivada — ver `agree` e `article` em `src/lib/brand/vocabulary.ts`.
 */
export interface Term {
  /** Singular. Ex.: "Coleção", "Fundo", "Exposição". */
  one: string;
  /** Plural. Não é derivado: "Fundo"→"Fundos", mas "Papel"→"Papéis". */
  many: string;
  gender: GrammaticalGender;
}

/**
 * Como a instituição chama as próprias coisas.
 *
 * É a peça que separa "produto white label" de "nosso sistema com a logo do
 * cliente". Um arquivo público diz Fundo e Série; um museu diz Exposição e
 * Obra; uma fundação diz Coleção e Item. Entregar "Agrupamentos" a um arquivo
 * público é entregar o sistema de outra instituição — a estrutura serve, mas
 * o vocabulário denuncia que o produto foi feito para outro comprador.
 *
 * Só o rótulo muda. Rota, tabela e modelo continuam os mesmos: `/g/[slug]`
 * serve tanto Fundo quanto Exposição. Renomear no banco seria migração por
 * cliente, que é exatamente o fork que este produto não pode ter.
 *
 * Tudo é opcional — o que faltar cai no padrão de `DEFAULT_VOCABULARY`.
 */
export interface VocabularyConfig {
  /** Nível de cima da taxonomia. Padrão: Grupo/Grupos. */
  group?: Term;
  /** O conjunto curado que o visitante navega. Padrão: Coleção/Coleções. */
  collection?: Term;
  /** A peça individual do acervo. Padrão: Item/Itens. */
  item?: Term;
  /** Pessoa com verbete próprio. Padrão: Personalidade/Personalidades. */
  person?: Term;
  /**
   * O conjunto todo. Padrão: acervo. É `Term` e não texto simples porque o
   * sistema escreve "Itens do acervo" — com "coleção digital" a contração
   * muda para "da", e só o gênero informa isso.
   */
  archive?: Term;
}

/** Item de navegação. Aponta para taxonomia do banco, nunca para rota fixa. */
export interface NavItem {
  label: string;
  /** Destino: grupo, coleção, galeria, busca filtrada ou URL externa. */
  href: string;
  children?: NavItem[];
  external?: boolean;
}

/** Cartão de destaque escrito à mão na configuração, sem passar pelo banco. */
export interface HighlightCard {
  title: string;
  description?: string;
  /** Destino livre: grupo, coleção, busca filtrada, galeria ou URL externa. */
  href: string;
  image?: ImageRef;
  external?: boolean;
}

/** Item de vídeo embedado ou upload nativo para carrossel/categoria de vídeos. */
export interface VideoEmbedItem {
  id: string;
  title: string;
  description?: string;
  thumbnailUrl: string;
  videoSource: 'EXTERNAL_EMBED' | 'NATIVE_UPLOAD';
  videoUrl?: string;
  embedId?: string;
  embedPlatform?: 'YOUTUBE' | 'VIMEO' | 'OTHER';
}

/** Categoria de vídeos dentro de uma seção `video-category`. */
export interface VideoCategoryGroupItem {
  id: string;
  categoryTitle: string;
  slug?: string;
  items: VideoEmbedItem[];
}

export type ThemeCardImageLayout = 'overlay' | 'side' | 'top' | 'bottom';
export type ThemeCardImageWidth = 'sm' | 'md' | 'lg' | 'xl';
export type ThemeCardImageAlign = 'center' | 'start';
export type ThemeCardMobileLayout = 'stack' | 'side';

/** Cartão temático com fundo colorido, ilustração decorativa, selo e botão próprio. */
export interface ThemeCard {
  badge?: string;
  showBadge?: boolean;
  title: string;
  description?: string;
  background?: SurfaceBackground;
  text?: SurfaceText;
  /** Arte decorativa, não conteúdo: sai do fluxo de leitura e é aria-hidden. */
  illustration?: ImageRef;
  /** 'overlay' (marca d'água no fundo), 'side' (ao lado), 'top' (no topo) ou 'bottom' (no rodapé). Padrão: 'overlay'. */
  imageLayout?: ThemeCardImageLayout;
  /** Comportamento no celular quando 'side': 'stack' (empilha imagem no topo/centro para manter proporção) ou 'side' (mantém lado a lado). Padrão: 'stack'. */
  mobileLayout?: ThemeCardMobileLayout;
  illustrationPosition?: 'right' | 'left' | 'bottom-right';
  /** Largura da imagem quando ao lado do texto. */
  imageWidth?: ThemeCardImageWidth;
  /** Alinhamento vertical da imagem quando ao lado do texto. */
  imageAlign?: ThemeCardImageAlign;
  /** 0 a 100. Padrão 100. */
  illustrationOpacity?: number;
  button?: { label: string; href: string; external?: boolean; variant?: 'auto' | 'solid' | 'outline' | 'subtle' };
  /** Cartão inteiro clicável, além do botão. Padrão: true. */
  clickable?: boolean;
}

export type BackgroundStyle = 'auto' | 'solid' | 'gradient' | 'image';
export type GradientDirection = 'to-b' | 'to-br' | 'to-r' | 'to-tr';

/** Como a curadoria decide a cor do texto sobre um fundo escolhido. */
export type TextColorMode = 'auto' | 'light' | 'dark' | 'custom';

/**
 * Fundo de uma superfície (faixa do hero, cartão temático, futuramente
 * qualquer bloco).
 *
 * `style` ausente significa `auto`: o degradê de marca que o hero já desenha
 * hoje. Isso é o que mantém intactas as composições existentes.
 */
export interface SurfaceBackground {
  style?: BackgroundStyle;
  /** Cor única (solid) ou primeira parada (gradient). Hex. */
  color?: string;
  /** Segunda parada do degradê. Hex. */
  colorTo?: string;
  direction?: GradientDirection;
  /** Brilho difuso de marca ("aurora glow"). Padrão: true em `auto`. */
  glow?: boolean;
  /** Textura de pontos. Padrão: true em `auto`. */
  texture?: boolean;
}

/** Cor do texto sobre a superfície. `auto` calcula pelo fundo. */
export interface SurfaceText {
  textMode?: TextColorMode;
  /** Só usado quando `textMode === 'custom'`. Hex. */
  textColor?: string;
}

/** Ícones suportados nas etiquetas/selos das seções da home. */
export type SectionBadgeIcon = 'dot' | 'users' | 'award' | 'sparkles' | 'book' | 'history';

/** Estilos visuais da etiqueta/selo das seções. */
export type SectionBadgeVariant = 'subtle' | 'brand' | 'solid';

/**
 * Campos comuns a toda seção da home.
 *
 * Separados do corpo porque valem para qualquer tipo: uma faixa de vídeos e um
 * bloco de texto precisam igualmente de âncora e de fundo.
 */
export interface PageSectionBase {
  /**
   * Âncora da seção (`id` no HTML). É o que permite um item de navegação
   * apontar para `#videos` em vez de exigir uma página nova só para existir
   * no menu.
   */
  id?: string;
  /**
   * Fundo da faixa. `muted` separa a seção das vizinhas sem inventar cor —
   * usa a superfície rebaixada do tema, então continua válido em qualquer marca.
   */
  tone?: 'page' | 'muted';
  /** Alinhamento do cabeçalho da seção. O corpo segue o eixo de leitura. */
  align?: 'left' | 'center' | 'right';
  /** Etiqueta ou selo destacado no topo da seção. */
  badge?: string;
  /** Controla se a etiqueta no início é exibida ou ocultada. */
  showBadge?: boolean;
  /** Ícone decorativo exibido junto ao texto da etiqueta. */
  badgeIcon?: SectionBadgeIcon;
  /** Variante visual do selo (sutil, cor de marca ou preenchido sólido). */
  badgeVariant?: SectionBadgeVariant;
  /** Link opcional que torna a etiqueta clicável. */
  badgeHref?: string;
}

/** @deprecated Use PageSectionBase. Alias mantido durante a transição. */
export type HomeSectionBase = PageSectionBase;

export interface HeroCta {
  label: string;
  href: string;
  external?: boolean;
}

export interface HeroStat {
  value: string;
  label: string;
}

export type HeroHeight = 'compact' | 'medium' | 'large' | 'fullscreen';
export type HeroOverlay = 'none' | 'subtle' | 'medium' | 'dark' | 'gradient';
export type ImageFit = 'cover' | 'contain';
export type ImagePosition = 'center' | 'top' | 'bottom';
export type BannerContainer = 'full' | 'boxed';

export type HeroImagePlacement = 'background' | 'right' | 'left';
export type HeroImageAspect = 'auto' | 'square' | 'video' | 'portrait' | 'wide';
export type HeroImageRadius = 'none' | 'sm' | 'md' | 'lg' | 'xl' | 'full';
export type HeroImageWidth = 'sm' | 'md' | 'lg';

export interface FocalPoint {
  x: number; // 0 a 100%
  y: number; // 0 a 100%
}

export type ColumnsRatio = '50-50' | '33-33-33' | '33-67' | '67-33';

export interface ColumnSlot {
  title?: string;
  body?: string;
  image?: ImageRef;
  imageAspect?: 'auto' | 'square' | 'video' | 'portrait';
  button?: { label: string; href: string; external?: boolean };
}

export type PageSectionBody =
  | {
      type: 'hero';
      title?: string;
      subtitle?: string;
      badge?: string;
      showBadge?: boolean;
      image?: ImageRef;
      imagePlacement?: HeroImagePlacement;
      imageOpacity?: number; // 0 a 100 (%)
      imageAspect?: HeroImageAspect;
      imageRadius?: HeroImageRadius;
      imageWidth?: HeroImageWidth;
      imageFrame?: 'card' | 'none';
      imageFit?: ImageFit;
      imagePosition?: ImagePosition;
      focalPoint?: FocalPoint;
      imageScale?: number; // 100 a 200 (%)
      containerStyle?: BannerContainer;
      height?: HeroHeight;
      overlay?: HeroOverlay;
      cta?: HeroCta;
      secondaryCta?: HeroCta;
      showSearch?: boolean;
      searchPlaceholder?: string;
      stats?: HeroStat[];
      background?: SurfaceBackground;
      text?: SurfaceText;
    }
  /**
   * Imagem institucional de largura total — a peça que a comunicação do cliente
   * troca por campanha. Fica na configuração, e não no banco, porque não é
   * acervo: é material de divulgação com data para sair.
   */
  | {
      type: 'banner';
      image: ImageRef;
      href?: string;
      external?: boolean;
      fit?: ImageFit;
      position?: ImagePosition;
      focalPoint?: FocalPoint;
      imageScale?: number;
      container?: BannerContainer;
    }
  | {
      type: 'intro';
      title?: string;
      body: string;
      showBorder?: boolean;
      align?: 'left' | 'center' | 'right';
      image?: { src: string; alt?: string };
      imagePosition?: 'left' | 'right' | 'top' | 'bottom';
      imageWidth?: 'sm' | 'md' | 'lg' | 'full';
      imageFit?: 'cover' | 'contain';
      imageRadius?: 'none' | 'sm' | 'md' | 'lg' | 'full';
      imageAspect?: 'auto' | 'square' | 'video' | 'portrait';
    }
  | { type: 'search'; placeholder?: string }
  | {
      type: 'navigation-bar';
      logoUrl?: string;
      showLogo?: boolean;
      isSticky?: boolean;
      items?: NavItem[];
    }
  /** Só título e subtítulo — abre um bloco temático composto de várias seções. */
  | { type: 'section-title'; title: string; subtitle?: string }
  /**
   * Destaques com destino livre. Diferente de `featured-collections`, que só
   * aponta para coleções: aqui um cartão pode levar a um grupo, a uma busca
   * filtrada ou a um site externo — que é como a home de um centro de memória
   * costuma abrir.
   */
  | {
      type: 'highlights';
      title?: string;
      description?: string;
      action?: { label: string; href: string };
      columns?: 2 | 3 | 4 | 5 | 6;
      display?: 'grid' | 'carousel';
      cardStyle?: 'card' | 'cover-only';
      cards: HighlightCard[];
    }
  /**
   * Cartões temáticos de destino livre com fundo colorido, selo, ilustração
   * decorativa e botão próprio.
   */
  | {
      type: 'theme-cards';
      title?: string;
      description?: string;
      columns?: 2 | 3 | 4;
      display?: 'grid' | 'carousel';
      cards: ThemeCard[];
    }
  /**
   * Grade de personalidades do acervo, filtrada por cargo ou seleção curada,
   * ordenada por mandato ou nome.
   */
  | {
      type: 'people-grid';
      title?: string;
      description?: string;
      /** Link de ação no canto superior direito do cabeçalho. */
      action?: { label: string; href: string };
      /** Filtra pelo título do cargo em PersonRole. */
      roleTitles?: string[];
      /** Lista curada; tem precedência sobre `roleTitles`. */
      slugs?: string[];
      order?: 'mandate' | 'name' | 'manual';
      columns?: 1 | 2 | 3 | 4 | 5 | 6;
      cardStyle?: 'card' | 'horizontal' | 'portrait' | 'minimal';
      /** Tamanho / altura do cartão horizontal: 'compact' (mais deitado/baixo), 'normal' (padrão) ou 'expanded' (amplo). */
      cardSize?: 'compact' | 'normal' | 'expanded';
      /** Proporção da foto no cartão horizontal: 'narrow' (25%), 'medium' (33%) ou 'wide' (40%). */
      photoWidth?: 'narrow' | 'medium' | 'wide';
      /** Modo de exibição dos cargos no cartão: 'primary' (apenas o principal/mais recente) ou 'all' (todos em grade). */
      rolesDisplay?: 'primary' | 'all';
      showRole?: boolean;
      showPeriod?: boolean;
      /** Quantidade de linhas visíveis da descrição/biografia no cartão (0 para ocultar, padrão: 4). */
      descriptionLines?: number;
      limit?: number;
    }
  | {
      type: 'featured-collections';
      title: string;
      description?: string;
      action?: { label: string; href: string };
      slugs?: string[];
      limit?: number;
      display?: 'grid' | 'carousel';
      columns?: 2 | 3 | 4 | 5 | 6;
      cardStyle?: 'card' | 'cover-only';
    }
  | {
      type: 'group-showcase';
      title: string;
      description?: string;
      action?: { label: string; href: string };
      groupSlug: string;
      limit?: number;
      display?: 'grid' | 'carousel';
      columns?: 2 | 3 | 4;
    }
  /**
   * Uma faixa por coleção do grupo, com os itens em carrossel. É a forma de
   * apresentar acervo audiovisual: o visitante percorre "Campanhas" inteiro
   * sem abrir uma página por coleção.
   */
  | {
      type: 'collection-rows';
      title?: string;
      description?: string;
      groupSlug: string;
      /** Quantas coleções (faixas) exibir. */
      limit?: number;
      /** Quantos itens carregar por faixa. */
      itemsPerRow?: number;
      /** Botão ao pé do bloco — normalmente leva ao grupo completo. */
      more?: { label: string; href: string };
    }
  /** Carrossel de vídeos embedados diretamente na página, com modal "Ver mais vídeos" e player em tela cheia. */
  | {
      type: 'video-carousel';
      title?: string;
      slug?: string;
      itemCount?: number;
      maxVisibleVideos?: number;
      items: VideoEmbedItem[];
    }
  /** Seção de vídeos organizados por categorias (ex: Campanhas, Programas Partidários), com modal "Ver mais vídeos" e player em tela cheia. */
  | {
      type: 'video-category';
      title?: string;
      slug?: string;
      maxVisibleVideos?: number;
      categories: VideoCategoryGroupItem[];
    }
  | { type: 'recent-items'; title: string; limit?: number; display?: 'grid' | 'carousel'; columns?: 2 | 3 | 4 | 5 }
  | {
      type: 'timeline';
      title?: string;
      description?: string;
      groupSlug?: string;
      order?: 'asc' | 'desc';
    }
  | {
      type: 'partner-gallery';
      title?: string;
      description?: string;
      columns?: 2 | 3 | 4 | 5 | 6;
      display?: 'grid' | 'carousel';
      itemStyle?: 'clean' | 'card';
      grayscale?: boolean;
      logos: Array<{ image: ImageRef; label?: string; href?: string }>;
    }
  /** Bloco editorial com tipografia de leitura contínua. */
  | { type: 'rich-text'; title?: string; body: string }
  /** Bloco de Colunas Lado a Lado (2 ou 3 colunas com texto, imagem e botão opcionais). */
  | {
      type: 'columns';
      title?: string;
      subtitle?: string;
      ratio?: ColumnsRatio;
      cardStyle?: 'card' | 'clean';
      verticalAlign?: 'start' | 'center' | 'stretch';
      items: ColumnSlot[];
    }
  /** Bloco de Gestões Estaduais: grade dos estados com bandeiras e contagem de governadores. */
  | {
      type: 'estados-governados';
      title?: string;
      description?: string;
      groupSlug?: string;
    }
  /** Bloco detalhado de um estado: governadores em exercício e perfil do estado. */
  | {
      type: 'estado-detalhe';
      stateSlug?: string;
      title?: string;
      description?: string;
    }
  | { type: 'footer'; navigation?: NavItem[]; contact?: ContactConfig };

export type HomeSectionBody = PageSectionBody;

export type PageSection = PageSectionBase & PageSectionBody;
/** @deprecated Use PageSection. Alias mantido durante a transição. */
export type HomeSection = PageSection;

export interface AiConfig {
  enabled: boolean;
  /** Nome do assistente. É a superfície de marca mais exposta do produto. */
  assistantName: string;
  greeting: string;
  /** Delimita o escopo temático. O assistente responde sobre este acervo — nada além. */
  scope: string;
  /** Tom de voz aplicado ao prompt de sistema. */
  tone?: string;
}

export interface ContactConfig {
  email?: string;
  phone?: string;
  address?: string;
  website?: string;
  social?: Array<{ label: string; href: string }>;
}

/**
 * Como a instalação decide entre tema claro e escuro.
 *
 * `system` segue a preferência do sistema operacional do visitante. É o padrão
 * da web, mas não serve para toda instituição: quem aprovou uma identidade
 * clara não espera que metade dos visitantes veja o site escuro — e nem sempre
 * a marca sobrevive bem à inversão. Por isso é decisão do cliente, não do
 * navegador.
 */
export type Appearance = 'system' | 'light' | 'dark';

export interface MemoriaConfig {
  institution: InstitutionConfig;
  skin: SkinId;
  /** Padrão: `light`. Uma identidade aprovada no claro deve aparecer no claro. */
  appearance?: Appearance;
  brand: BrandConfig;
  typography: TypographyConfig;
  form: FormConfig;
  motion: MotionIntensity;
  navigation: NavItem[];
  /** Como a instituição nomeia a taxonomia. Ausente = vocabulário padrão. */
  vocabulary?: VocabularyConfig;
  home: HomeSection[];
  ai: AiConfig;
  contact: ContactConfig;
  features: {
    publicRegistration: boolean;
    downloads: boolean;
    semanticSearch: boolean;
    /** Rodapé "Desenvolvido por" — removível conforme contrato. */
    poweredBy: boolean;
  };
}
