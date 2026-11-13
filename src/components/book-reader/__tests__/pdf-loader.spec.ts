// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getSharedPDFDocument, clearSharedPDFDocumentCache } from '../pdf-loader';

vi.mock('pdfjs-dist', () => {
  return {
    version: '4.10.38',
    GlobalWorkerOptions: { workerSrc: '' },
    getDocument: vi.fn(({ url, disableRange, disableStream, disableAutoFetch }) => {
      return {
        promise: Promise.resolve({
          numPages: 10,
          url,
          disableRange,
          disableStream,
          disableAutoFetch,
          getPage: vi.fn(),
        }),
      };
    }),
  };
});

describe('getSharedPDFDocument (Deduplicação e Eliminação de Chamadas Repetidas)', () => {
  beforeEach(() => {
    clearSharedPDFDocumentCache();
    vi.clearAllMocks();
  });

  it('retorna a mesma Promise para chamadas concorrentes da mesma URL (deduplicação)', async () => {
    const url = 'https://exemplo.com/documento.pdf';

    const p1 = getSharedPDFDocument(url);
    const p2 = getSharedPDFDocument(url);
    const p3 = getSharedPDFDocument(url);

    expect(p1).toBe(p2);
    expect(p2).toBe(p3);

    const doc = await p1;
    expect(doc.numPages).toBe(10);
  });

  it('permite streaming e range requests para suporte a arquivos grandes, mas desativa autoFetch', async () => {
    const url = 'https://exemplo.com/ata.pdf';
    const doc = (await getSharedPDFDocument(url)) as unknown as {
      disableRange: boolean;
      disableStream: boolean;
      disableAutoFetch: boolean;
    };

    expect(doc.disableRange).toBe(false);
    expect(doc.disableStream).toBe(false);
    expect(doc.disableAutoFetch).toBe(true);
  });

  it('normaliza URLs com query strings para compartilhar o mesmo cache', async () => {
    const urlA = 'https://exemplo.com/relatorio.pdf?token=123';
    const urlB = 'https://exemplo.com/relatorio.pdf?token=456';

    const pA = getSharedPDFDocument(urlA);
    const pB = getSharedPDFDocument(urlB);

    expect(pA).toBe(pB);
  });

  it('limpa o cache adequadamente ao chamar clearSharedPDFDocumentCache', async () => {
    const url = 'https://exemplo.com/doc.pdf';
    const p1 = getSharedPDFDocument(url);
    clearSharedPDFDocumentCache();
    const p2 = getSharedPDFDocument(url);

    expect(p1).not.toBe(p2);
  });
});
