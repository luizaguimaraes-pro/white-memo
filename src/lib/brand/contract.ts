/**
 * Contrato de marca do Memo — a superfície que cada cliente configura.
 *
 * Regra inegociável do produto: nada específico de um cliente vive em `src/`.
 * Tudo que identifica a instituição entra por este contrato (arquivo de
 * configuração) ou pelo banco (taxonomia e conteúdo). Componente que precise
 * de uma cor literal está errado — deve consumir token semântico.
 */

export type RadiusStyle = 'sharp' | 'soft' | 'round';
export type Density = 'comfortable' | 'compact';
export type Elevation = 'flat' | 'layered';
export type BorderWeight = 'hairline' | 'defined';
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
  };
  favicon?: string;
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

/** Item de navegação. Aponta para taxonomia do banco, nunca para rota fixa. */
export interface NavItem {
  label: string;
  /** Destino: grupo, coleção, galeria, busca filtrada ou URL externa. */
  href: string;
  children?: NavItem[];
  external?: boolean;
}

export type HomeSection =
  | { type: 'hero'; title?: string; subtitle?: string; image?: ImageRef; cta?: { label: string; href: string } }
  | { type: 'intro'; title?: string; body: string }
  | { type: 'search'; placeholder?: string }
  | { type: 'featured-collections'; title: string; slugs?: string[]; limit?: number }
  | { type: 'group-showcase'; title: string; groupSlug: string; limit?: number }
  | { type: 'recent-items'; title: string; limit?: number }
  | { type: 'timeline'; title: string; groupSlug: string }
  | { type: 'rich-text'; title?: string; body: string };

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
