/**
 * PdfPageRasterizer: converte UMA página de PDF em imagem num nível de qualidade (RenderTier).
 *
 * Responsabilidade única: não sabe nada de filas, cache ou React. Quem decide QUAL página
 * renderizar e QUANDO é o PageRenderScheduler.
 */
import type { PDFPageProxy } from 'pdfjs-dist';
import { RenderTier } from './types';

export interface TierSpec {
  /** Maior dimensão (px) da imagem gerada. */
  readonly maxDimension: number;
  /** Teto de escala sobre o tamanho intrínseco (evita ampliar páginas minúsculas sem ganho). */
  readonly maxScale: number;
  /** Qualidade JPEG (0–1). */
  readonly quality: number;
}

/**
 * Estratégias de qualidade por tier. PREVIEW custa ~1/6 dos pixels de FULL, o que faz
 * a primeira página aparecer quase instantaneamente; FULL é nítido para leitura em telas
 * retina; ZOOM só é gerado sob demanda para leitura ampliada.
 */
export const TIER_SPECS: Readonly<Record<RenderTier, TierSpec>> = {
  [RenderTier.PREVIEW]: { maxDimension: 720, maxScale: 1.5, quality: 0.75 },
  [RenderTier.FULL]: { maxDimension: 1800, maxScale: 3, quality: 0.88 },
  [RenderTier.ZOOM]: { maxDimension: 3200, maxScale: 5, quality: 0.9 },
};

const THUMB_WIDTH = 360;
const THUMB_QUALITY = 0.8;

export interface RasterizedPage {
  readonly blob: Blob;
  /** Miniatura derivada do mesmo frame (null quando não solicitada ou falhou). */
  readonly thumbBlob: Blob | null;
  readonly width: number;
  readonly height: number;
}

export interface PageSize {
  readonly width: number;
  readonly height: number;
}

type Viewport = ReturnType<PDFPageProxy['getViewport']>;

interface PdfPageWithBoxes {
  _pageDict?: { get?: (key: string) => unknown };
  trimBox?: unknown;
  cropBox?: unknown;
  view?: unknown;
  getViewport: (opts: { scale: number; viewBox?: number[] }) => Viewport;
}

/**
 * Prefere a TrimBox (área final aparada, sem marcas de corte de gráfica) e depois a CropBox,
 * eliminando a faixa branca central que aparecia na abertura dupla.
 */
export function getEffectiveViewBox(page: PdfPageWithBoxes): number[] | undefined {
  try {
    const dict = page._pageDict;
    const read = (key: string): unknown =>
      dict && typeof dict.get === 'function' ? dict.get(key) : null;
    const trim = read('TrimBox') || page.trimBox;
    const crop = read('CropBox') || page.cropBox;
    const candidate =
      Array.isArray(trim) && trim.length === 4
        ? trim
        : Array.isArray(crop) && crop.length === 4
          ? crop
          : null;
    if (!candidate) return undefined;

    const [x1, y1, x2, y2] = candidate.map(Number);
    if ([x1, y1, x2, y2].some((n) => Number.isNaN(n))) return undefined;

    const box = [Math.min(x1, x2), Math.min(y1, y2), Math.max(x1, x2), Math.max(y1, y2)];
    const width = box[2] - box[0];
    const height = box[3] - box[1];
    if (width <= 50 || height <= 50) return undefined;

    const view = Array.isArray(page.view) && page.view.length === 4 ? page.view : null;
    if (!view) return box;
    const fullW = Math.abs(view[2] - view[0]);
    const fullH = Math.abs(view[3] - view[1]);
    return width < fullW - 2 || height < fullH - 2 ? box : undefined;
  } catch {
    return undefined;
  }
}

function viewportAt(page: PDFPageProxy, scale: number): Viewport {
  const boxed = page as unknown as PdfPageWithBoxes;
  const viewBox = getEffectiveViewBox(boxed);
  return viewBox ? boxed.getViewport({ scale, viewBox }) : page.getViewport({ scale });
}

/** Tamanho intrínseco da área útil da página (sem renderizar nada; custo ~0). */
export function measurePage(page: PDFPageProxy): PageSize {
  const vp = viewportAt(page, 1);
  return { width: vp.width, height: vp.height };
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
}

function releaseCanvas(canvas: HTMLCanvasElement): void {
  // Zerar as dimensões devolve a memória de GPU/bitmap imediatamente (crítico no Safari iOS).
  canvas.width = 0;
  canvas.height = 0;
}

async function makeThumbnail(source: HTMLCanvasElement): Promise<Blob | null> {
  const scale = Math.min(THUMB_WIDTH / source.width, 1);
  const thumb = document.createElement('canvas');
  thumb.width = Math.max(1, Math.round(source.width * scale));
  thumb.height = Math.max(1, Math.round(source.height * scale));
  const ctx = thumb.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, thumb.width, thumb.height);
  const blob = await canvasToBlob(thumb, THUMB_QUALITY);
  releaseCanvas(thumb);
  return blob;
}

export async function rasterizePage(
  page: PDFPageProxy,
  spec: TierSpec,
  withThumb: boolean,
): Promise<RasterizedPage> {
  const intrinsic = measurePage(page);
  const scale = Math.min(
    spec.maxDimension / Math.max(intrinsic.width, intrinsic.height),
    spec.maxScale,
  );
  const viewport = viewportAt(page, scale);

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Canvas 2D indisponível neste navegador.');

  try {
    // Fundo branco explícito: com alpha:false o JPEG não herda áreas pretas de transparência.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport }).promise;

    const [blob, thumbBlob] = await Promise.all([
      canvasToBlob(canvas, spec.quality),
      withThumb ? makeThumbnail(canvas) : Promise.resolve(null),
    ]);
    if (!blob) throw new Error('Falha de memória ao codificar a página.');

    return { blob, thumbBlob, width: canvas.width, height: canvas.height };
  } finally {
    releaseCanvas(canvas);
  }
}
