import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  extractTextFromBuffer,
  registerOcrProvider,
  getActiveOcrProvider,
  type OcrProvider,
  type ExtractedPage,
} from '../extractor';

describe('OCR Extractor Module', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('Provider Management', () => {
    it('deve registrar e retornar um provedor de OCR customizado', () => {
      const customProvider: OcrProvider = {
        name: 'custom_vision_ai',
        recognizeImage: async () => ({
          pageNumber: 1,
          text: 'Texto reconhecido via IA',
          wordBoxes: [{ text: 'Texto', box: [10, 20, 30, 40] }],
        }),
      };

      registerOcrProvider(customProvider);
      expect(getActiveOcrProvider().name).toBe('custom_vision_ai');
    });
  });

  describe('extractTextFromBuffer', () => {
    it('deve usar o provedor de imagem quando o mimeType for de imagem', async () => {
      const mockProvider: OcrProvider = {
        name: 'mock_provider',
        recognizeImage: vi.fn().mockResolvedValue({
          pageNumber: 1,
          text: 'Documento Histórico Digitalizado 1980',
          wordBoxes: [
            { text: 'Documento', box: [5, 10, 50, 15] },
            { text: 'Histórico', box: [60, 10, 45, 15] },
          ],
        } satisfies ExtractedPage),
      };

      registerOcrProvider(mockProvider);

      const fakeImageBuffer = Buffer.from('fake-image-bytes');
      const result = await extractTextFromBuffer(fakeImageBuffer, 'image/jpeg');

      expect(mockProvider.recognizeImage).toHaveBeenCalledWith(fakeImageBuffer, 'image/jpeg');
      expect(result.engineUsed).toBe('ocr_vision');
      expect(result.totalPages).toBe(1);
      expect(result.pages[0].text).toContain('Documento Histórico');
      expect(result.pages[0].wordBoxes).toHaveLength(2);
    });

    it('deve identificar fallback quando o provedor for o default_fallback', async () => {
      // Re-registra um fallback padrão
      const fallbackProvider: OcrProvider = {
        name: 'default_fallback',
        recognizeImage: async () => ({
          pageNumber: 1,
          text: '',
          wordBoxes: [],
        }),
      };
      registerOcrProvider(fallbackProvider);

      const result = await extractTextFromBuffer(Buffer.from('png-bytes'), 'image/png');
      expect(result.engineUsed).toBe('fallback');
      expect(result.pages[0].text).toBe('');
    });

    it('deve cair no fallback de imagem se a extração nativa de PDF falhar ou lançar erro', async () => {
      const fallbackProvider: OcrProvider = {
        name: 'tesseract_mock',
        recognizeImage: vi.fn().mockResolvedValue({
          pageNumber: 1,
          text: 'Texto resgatado via OCR após erro no PDF',
        }),
      };
      registerOcrProvider(fallbackProvider);

      // Buffer inválido de PDF força erro na leitura do PDF.js
      const invalidPdfBuffer = Buffer.from('%PDF-1.4 corrupt content');
      const result = await extractTextFromBuffer(invalidPdfBuffer, 'application/pdf');

      expect(fallbackProvider.recognizeImage).toHaveBeenCalled();
      expect(result.engineUsed).toBe('ocr_vision');
      expect(result.pages[0].text).toBe('Texto resgatado via OCR após erro no PDF');
    });
  });
});
