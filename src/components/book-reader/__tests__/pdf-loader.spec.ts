// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getSharedPDFDocument, clearSharedPDFDocumentCache } from '../pdf-loader';

vi.mock('pdfjs-dist', () => {
  class PDFDataRangeTransport {
    constructor(
      public length: number,
      public initialData: Uint8Array,
    ) {}
    requestDataRange(_begin: number, _end: number): void {}
    onDataRange = vi.fn();
  }
  return {
    version: '4.10.38',
    GlobalWorkerOptions: { workerSrc: '' },
    PDFDataRangeTransport,
    getDocument: vi.fn(({ url, range, rangeChunkSize, disableRange, disableStream, disableAutoFetch }) => {
      return {
        promise: Promise.resolve({
          numPages: 10,
          url,
          range,
          rangeChunkSize,
          disableRange,
          disableStream,
          disableAutoFetch,
          getPage: vi.fn(),
        }),
      };
    }),
  };
});

/** Servidor sem suporte a Range: responde 200 ao pedido parcial. */
function stubFetchWithoutRange() {
  const cancel = vi.fn();
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ status: 200, headers: new Headers(), body: { cancel } })),
  );
  return cancel;
}

/** Servidor com Range: 206 + Content-Range com o tamanho total. */
function stubFetchWithRange(total: number) {
  const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
    const range = new Headers(init?.headers).get('Range') ?? '';
    const [start, end] = range.replace('bytes=', '').split('-').map(Number);
    return {
      status: 206,
      headers: new Headers({ 'Content-Range': `bytes ${start}-${end}/${total}` }),
      body: { cancel: vi.fn() },
      arrayBuffer: async () => new ArrayBuffer(end - start + 1),
    };
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('getSharedPDFDocument (Deduplicação e Eliminação de Chamadas Repetidas)', () => {
  beforeEach(() => {
    clearSharedPDFDocumentCache();
    vi.clearAllMocks();
    stubFetchWithoutRange();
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

  it('sem suporte a Range, cancela o pedido parcial e abre por URL', async () => {
    const cancel = stubFetchWithoutRange();
    const doc = (await getSharedPDFDocument('https://exemplo.com/sem-range.pdf')) as unknown as {
      url?: string;
      range?: unknown;
    };

    expect(cancel).toHaveBeenCalled();
    expect(doc.url).toBe('https://exemplo.com/sem-range.pdf');
    expect(doc.range).toBeUndefined();
  });
});

describe('getSharedPDFDocument (Range sob demanda para PDFs grandes)', () => {
  beforeEach(() => {
    clearSharedPDFDocumentCache();
    vi.clearAllMocks();
  });

  it('usa o tamanho do Content-Range e não baixa o arquivo inteiro', async () => {
    const fetchMock = stubFetchWithRange(177_324_237);
    const doc = (await getSharedPDFDocument('https://exemplo.com/livro.pdf')) as unknown as {
      url?: string;
      range: { length: number; initialData: Uint8Array };
      rangeChunkSize: number;
    };

    expect(doc.url).toBeUndefined();
    expect(doc.range.length).toBe(177_324_237);
    expect(doc.range.initialData.byteLength).toBe(256 * 1024);
    expect(doc.rangeChunkSize).toBe(512 * 1024);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('entrega ao pdf.js os trechos pedidos sob demanda', async () => {
    const fetchMock = stubFetchWithRange(10_000_000);
    const doc = (await getSharedPDFDocument('https://exemplo.com/trechos.pdf')) as unknown as {
      range: {
        requestDataRange: (b: number, e: number) => void;
        onDataRange: ReturnType<typeof vi.fn>;
      };
    };

    doc.range.requestDataRange(1_000_000, 1_524_288);
    await vi.waitFor(() => expect(doc.range.onDataRange).toHaveBeenCalled());

    const [begin, chunk] = doc.range.onDataRange.mock.calls[0];
    expect(begin).toBe(1_000_000);
    expect((chunk as Uint8Array).byteLength).toBe(524_288);
    const ranges = fetchMock.mock.calls.map(([, init]) => new Headers(init?.headers).get('Range'));
    expect(ranges).toContain('bytes=1000000-1524287');
  });
});
