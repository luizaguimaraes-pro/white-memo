/**
 * Enum e contratos fortemente tipados para os leitores de documentos e livros (White-Memo).
 * Centraliza estados de diagramação, visibilidade, direção de folheação e pipelines de renderização.
 */

/**
 * Modos de diagramação/leitura de livro (Flipbook).
 */
export const BookLayoutMode = {
  SINGLE: 'single',
  DOUBLE: 'double',
} as const;
export type BookLayoutMode = (typeof BookLayoutMode)[keyof typeof BookLayoutMode];

/**
 * Modos de visualização de mídia no acervo.
 */
export const MediaViewMode = {
  STANDARD: 'standard',
  BOOK: 'book',
} as const;
export type MediaViewMode = (typeof MediaViewMode)[keyof typeof MediaViewMode];

/**
 * Direção de virada da folha na animação 3D de livro.
 */
export const LeafDirection = {
  FORWARD: 'forward',
  BACKWARD: 'backward',
} as const;
export type LeafDirection = (typeof LeafDirection)[keyof typeof LeafDirection];

/**
 * Densidade de exibição da grade de miniaturas (PageGrid).
 */
export const GridDensity = {
  COMPACT: 'sm',
  MEDIUM: 'md',
  LARGE: 'lg',
} as const;
export type GridDensity = (typeof GridDensity)[keyof typeof GridDensity];

/**
 * Lado da página na abertura dupla (spread).
 */
export const PageSide = {
  LEFT: 'left',
  RIGHT: 'right',
} as const;
export type PageSide = (typeof PageSide)[keyof typeof PageSide];

/**
 * Status do pipeline de renderização progressiva de PDF.
 */
export const PDFRenderStatus = {
  LOADING: 'loading',
  DONE: 'done',
  ERROR: 'error',
} as const;
export type PDFRenderStatus = (typeof PDFRenderStatus)[keyof typeof PDFRenderStatus];

/**
 * Níveis de qualidade de rasterização de uma página de PDF (do mais barato ao mais nítido).
 * - PREVIEW: prévia leve exibida em milissegundos enquanto a versão nítida é gerada.
 * - FULL: versão de leitura, persistida no cache (memória + IndexedDB).
 * - ZOOM: versão de altíssima resolução gerada só para páginas visíveis com zoom ampliado.
 */
export const RenderTier = {
  PREVIEW: 1,
  FULL: 2,
  ZOOM: 3,
} as const;
export type RenderTier = (typeof RenderTier)[keyof typeof RenderTier];

/**
 * Página já convertida em imagem, pronta para o leitor (contrato entre fontes de páginas e leitores).
 */
export interface PDFPage {
  pageNumber: number;
  dataUrl: string;
  thumbUrl: string;
  width: number;
  height: number;
}
