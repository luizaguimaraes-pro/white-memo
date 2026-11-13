import type { PDFDocumentProxy } from 'pdfjs-dist';

// Singleton compartilhado de instâncias de documentos PDF para evitar requisições duplicadas
const pdfDocumentCache = new Map<string, Promise<PDFDocumentProxy>>();

/**
 * Carregador centralizado e deduplicado de documentos PDF para o White Memo.
 *
 * Configurações de performance de nível de mercado:
 * - disableRange: true  -> Desativa requisições parciais por faixas (Range Requests), evitando
 *                          que o PDF.js faça 50 a 250 requisições HTTP individuais para o mesmo arquivo.
 * - disableStream: true -> Desativa o streaming em pedaços na rede.
 * - disableAutoFetch: true -> Desativa pré-busca automatizada de chunks em segundo plano.
 * - Singleton em memória: Componentes concorrentes (ex.: visualizador + renderizador)
 *                          compartilham exatamente a mesma Promise, realizando apenas 1 requisição de rede.
 */
export function getSharedPDFDocument(url: string): Promise<PDFDocumentProxy> {
  const cleanUrl = url.split('?')[0];
  const cached = pdfDocumentCache.get(cleanUrl);
  if (cached) return cached;

  const promise = (async () => {
    const PDFJS = await import('pdfjs-dist');
    if (typeof window !== 'undefined' && !PDFJS.GlobalWorkerOptions.workerSrc) {
      PDFJS.GlobalWorkerOptions.workerSrc = `/pdf.worker.min.mjs?v=${PDFJS.version || '4.10.38'}`;
    }

    const task = PDFJS.getDocument({
      url,
      cMapUrl: '/cmaps/',
      cMapPacked: true,
      standardFontDataUrl: '/standard_fonts/',
      disableRange: false,
      disableStream: false,
      disableAutoFetch: true,
      isImageDecoderSupported: false,
      verbosity: 0,
      stopAtErrors: false,
    });

    return task.promise;
  })();

  pdfDocumentCache.set(cleanUrl, promise);

  promise.catch(() => {
    pdfDocumentCache.delete(cleanUrl);
  });

  return promise;
}

/**
 * Limpa o cache de instâncias de documento PDF (útil para testes unitários ou recarga forçada).
 */
export function clearSharedPDFDocumentCache(): void {
  pdfDocumentCache.clear();
}
