import type { PDFDataRangeTransport, PDFDocumentProxy } from 'pdfjs-dist';
import { logger } from '@/lib/logger';

type PdfJsModule = typeof import('pdfjs-dist');

// Singleton compartilhado de instâncias de documentos PDF para evitar requisições duplicadas
const pdfDocumentCache = new Map<string, Promise<PDFDocumentProxy>>();

/** Primeiro pedaço baixado: cabeçalho do PDF + tamanho total (via Content-Range). */
const INITIAL_CHUNK_BYTES = 256 * 1024;
/** Tamanho de cada pedaço pedido sob demanda (menos requisições que o padrão de 64 KB). */
const RANGE_CHUNK_BYTES = 512 * 1024;
const RANGE_RETRIES = 2;

async function fetchRange(url: string, begin: number, endExclusive: number): Promise<Uint8Array> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= RANGE_RETRIES; attempt++) {
    try {
      const res = await fetch(url, { headers: { Range: `bytes=${begin}-${endExclusive - 1}` } });
      if (res.status !== 206) {
        await res.body?.cancel();
        throw new Error(`Servidor respondeu ${res.status} a uma requisição parcial.`);
      }
      return new Uint8Array(await res.arrayBuffer());
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
}

/**
 * Abre o PDF por requisições parciais (Range) controladas por nós.
 *
 * Por que: o pdf.js só usa Range quando a resposta inteira traz Content-Length, e o servidor
 * entrega o PDF em `chunked` (sem Content-Length). Sem isso, um livro de 177 MB era baixado
 * inteiro antes de mostrar a primeira página. Aqui o tamanho total vem do Content-Range da
 * primeira resposta parcial, e o pdf.js baixa só os pedaços das páginas que renderiza.
 *
 * Retorna null quando o servidor não suporta Range (o chamador volta ao modo por URL).
 */
async function openRangeTransport(
  PDFJS: PdfJsModule,
  url: string,
): Promise<PDFDataRangeTransport | null> {
  if (typeof PDFJS.PDFDataRangeTransport !== 'function' || typeof fetch !== 'function') {
    return null;
  }
  try {
    const res = await fetch(url, { headers: { Range: `bytes=0-${INITIAL_CHUNK_BYTES - 1}` } });
    const total = Number(res.headers.get('Content-Range')?.split('/')[1]);
    if (res.status !== 206 || !Number.isFinite(total) || total <= 0) {
      // Sem suporte a Range: cancela para não baixar o arquivo inteiro duas vezes.
      await res.body?.cancel();
      return null;
    }
    const initialData = new Uint8Array(await res.arrayBuffer());
    const transport = new PDFJS.PDFDataRangeTransport(total, initialData);
    transport.requestDataRange = (begin: number, end: number) => {
      fetchRange(url, begin, end)
        .then((chunk) => transport.onDataRange(begin, chunk))
        .catch((err) =>
          logger.warn({ error: err, begin, end }, '[pdf-loader] Falha ao baixar trecho do PDF'),
        );
    };
    return transport;
  } catch (err) {
    logger.debug({ error: err }, '[pdf-loader] Range indisponível; usando download por URL');
    return null;
  }
}

/**
 * Carregador centralizado e deduplicado de documentos PDF para o White Memo.
 *
 * - Range sob demanda (openRangeTransport): só os bytes das páginas visíveis são baixados.
 * - disableAutoFetch: true -> sem pré-busca do arquivo inteiro em segundo plano.
 * - Singleton em memória: componentes concorrentes (ex.: visualizador + renderizador)
 *   compartilham exatamente a mesma Promise.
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

    const range = await openRangeTransport(PDFJS, url);

    const task = PDFJS.getDocument({
      ...(range ? { range, rangeChunkSize: RANGE_CHUNK_BYTES } : { url }),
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
