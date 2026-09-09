import { logger } from '@/lib/logger';

export interface WordBox {
  readonly text: string;
  /** Coordenadas [x, y, width, height] no espaço da página */
  readonly box: [number, number, number, number];
  readonly confidence?: number;
}

export interface ExtractedPage {
  readonly pageNumber: number;
  readonly text: string;
  readonly wordBoxes?: WordBox[];
}

export enum OcrExtractionEngine {
  PDF_NATIVE = 'pdf_native',
  OCR_VISION = 'ocr_vision',
  FALLBACK = 'fallback',
}

export const OCR_PROVIDER_NAME = {
  DEFAULT_FALLBACK: 'default_fallback',
} as const;

export type OcrProviderName = (typeof OCR_PROVIDER_NAME)[keyof typeof OCR_PROVIDER_NAME];

export interface ExtractionResult {
  readonly pages: ExtractedPage[];
  readonly totalPages: number;
  readonly engineUsed: OcrExtractionEngine;
}

export interface OcrProvider {
  readonly name: string;
  recognizeImage(imageBuffer: Buffer, mimeType: string): Promise<ExtractedPage>;
}

/** Provedor fallback padrão para imagens quando nenhum serviço externo está ativo. */
class DefaultImageOcrProvider implements OcrProvider {
  readonly name = OCR_PROVIDER_NAME.DEFAULT_FALLBACK;

  async recognizeImage(_imageBuffer: Buffer, _mimeType: string): Promise<ExtractedPage> {
    return {
      pageNumber: 1,
      text: '',
      wordBoxes: [],
    };
  }
}

let activeOcrProvider: OcrProvider = new DefaultImageOcrProvider();

/** Registra provedor de OCR externo (ex.: Google Vision, AWS Textract, Tesseract). */
export function registerOcrProvider(provider: OcrProvider): void {
  activeOcrProvider = provider;
}

export function getActiveOcrProvider(): OcrProvider {
  return activeOcrProvider;
}

/**
 * Pipeline principal de extração de texto:
 * 1. Tenta extração direta via stream vetorial PDF se for PDF.
 * 2. Caso contrário, aciona o provedor OCR de imagem ativo.
 */
export async function extractTextFromBuffer(
  buffer: Buffer,
  mimeType: string,
): Promise<ExtractionResult> {
  const isPdf = mimeType === 'application/pdf';

  if (isPdf) {
    try {
      const pdfResult = await extractNativePdfText(buffer);
      if (pdfResult.pages.some((p) => p.text.trim().length > 0)) {
        return {
          pages: pdfResult.pages,
          totalPages: pdfResult.totalPages,
          engineUsed: OcrExtractionEngine.PDF_NATIVE,
        };
      }
    } catch (err) {
      logger.warn({ err }, '[OCR Extractor] Falha ao extrair texto nativo do PDF, tentando fallback');
    }
  }

  const imagePage = await activeOcrProvider.recognizeImage(buffer, mimeType);

  return {
    pages: [imagePage],
    totalPages: 1,
    engineUsed:
      activeOcrProvider.name === OCR_PROVIDER_NAME.DEFAULT_FALLBACK
        ? OcrExtractionEngine.FALLBACK
        : OcrExtractionEngine.OCR_VISION,
  };
}

/**
 * Extração de texto de PDF vetorial via PDF.js em Node.js.
 */
async function extractNativePdfText(buffer: Buffer): Promise<{ pages: ExtractedPage[]; totalPages: number }> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const uint8 = new Uint8Array(buffer);

  const doc = await pdfjs.getDocument({
    data: uint8,
    isEvalSupported: false,
    useSystemFonts: true,
    verbosity: 0,
  }).promise;

  const totalPages = doc.numPages;
  const pages: ExtractedPage[] = [];

  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    const page = await doc.getPage(pageNum);
    const textContent = await page.getTextContent();

    const wordBoxes: WordBox[] = [];
    const textParts: string[] = [];

    for (const item of textContent.items) {
      if (!('str' in item)) continue;
      const str = item.str.trim();
      if (!str) continue;

      textParts.push(str);

      // Coordenadas transformadas do PDF.js: [scaleX, skewY, skewX, scaleY, x, y]
      const transform = item.transform;
      const x = transform ? Math.round(transform[4]) : 0;
      const y = transform ? Math.round(transform[5]) : 0;
      const width = Math.round(item.width || 0);
      const height = Math.round(item.height || 0);

      wordBoxes.push({
        text: str,
        box: [x, y, width, height],
      });
    }

    const fullPageText = textParts.join(' ').replace(/\s+/g, ' ').trim();

    pages.push({
      pageNumber: pageNum,
      text: fullPageText,
      wordBoxes: wordBoxes.length > 0 ? wordBoxes : undefined,
    });
  }

  return { pages, totalPages };
}
