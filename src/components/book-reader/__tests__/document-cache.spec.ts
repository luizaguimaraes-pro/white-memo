// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  getCachedDocument,
  getCachedPageSpread,
  saveCachedPage,
  clearAllDocumentCache,
} from '../document-cache';

describe('DocumentCache (L1 Memória + L2 IndexedDB)', () => {
  beforeEach(async () => {
    if (!globalThis.URL.createObjectURL) {
      globalThis.URL.createObjectURL = vi.fn((obj: Blob | MediaSource) => `blob:mock-${'size' in obj ? obj.size : 0}`);
    } else {
      vi.spyOn(globalThis.URL, 'createObjectURL').mockImplementation((obj: Blob | MediaSource) => `blob:mock-${'size' in obj ? obj.size : 0}`);
    }
    await clearAllDocumentCache();
  });

  it('retorna null para documentos não cacheados', async () => {
    const result = await getCachedDocument('https://exemplo.com/nao-existe.pdf');
    expect(result).toBeNull();
  });

  it('salva páginas progressivamente no cache L1 e recupera em alta velocidade', async () => {
    const docUrl = 'https://exemplo.com/contrato.pdf';
    const mockBlob1 = new Blob(['page-1-content'], { type: 'image/jpeg' });
    const mockBlob2 = new Blob(['page-2-content'], { type: 'image/jpeg' });

    await saveCachedPage(
      docUrl,
      2,
      {
        pageNumber: 1,
        dataBlob: mockBlob1,
        thumbBlob: mockBlob1,
        width: 1000,
        height: 1414,
      },
      false
    );

    const partial = await getCachedDocument(docUrl);
    expect(partial).not.toBeNull();
    expect(partial?.pages.length).toBe(1);
    expect(partial?.pages[0].pageNumber).toBe(1);
    expect(partial?.isComplete).toBe(false);

    // Adiciona a segunda página completando o documento
    await saveCachedPage(
      docUrl,
      2,
      {
        pageNumber: 2,
        dataBlob: mockBlob2,
        thumbBlob: mockBlob2,
        width: 1000,
        height: 1414,
      },
      true
    );

    const complete = await getCachedDocument(docUrl);
    expect(complete).not.toBeNull();
    expect(complete?.pages.length).toBe(2);
    expect(complete?.totalPages).toBe(2);
    expect(complete?.isComplete).toBe(true);
    expect(complete?.pages[0].pageNumber).toBe(1);
    expect(complete?.pages[1].pageNumber).toBe(2);
  });

  it('isola o cache entre URLs distintas de documentos', async () => {
    const docA = 'https://exemplo.com/doc-a.pdf';
    const docB = 'https://exemplo.com/doc-b.pdf';
    const blob = new Blob(['dummy'], { type: 'image/jpeg' });

    await saveCachedPage(
      docA,
      1,
      {
        pageNumber: 1,
        dataBlob: blob,
        thumbBlob: blob,
        width: 800,
        height: 1200,
      },
      true
    );

    const resA = await getCachedDocument(docA);
    const resB = await getCachedDocument(docB);

    expect(resA).not.toBeNull();
    expect(resA?.pages.length).toBe(1);
    expect(resB).toBeNull();
  });

  it('limpa todo o cache em memória via clearAllDocumentCache', async () => {
    const docUrl = 'https://exemplo.com/temporario.pdf';
    const blob = new Blob(['content'], { type: 'image/jpeg' });

    await saveCachedPage(
      docUrl,
      1,
      {
        pageNumber: 1,
        dataBlob: blob,
        thumbBlob: blob,
        width: 800,
        height: 1200,
      },
      true
    );

    expect(await getCachedDocument(docUrl)).not.toBeNull();

    await clearAllDocumentCache();

    expect(await getCachedDocument(docUrl)).toBeNull();
  });

  it('recupera páginas específicas de forma esparsa via getCachedPageSpread', async () => {
    const docUrl = 'https://exemplo.com/livro-grande.pdf';
    const blob36 = new Blob(['p36'], { type: 'image/jpeg' });
    const blob37 = new Blob(['p37'], { type: 'image/jpeg' });

    await saveCachedPage(
      docUrl,
      50,
      {
        pageNumber: 36,
        dataBlob: blob36,
        thumbBlob: blob36,
        width: 1000,
        height: 1414,
      },
      false,
    );

    await saveCachedPage(
      docUrl,
      50,
      {
        pageNumber: 37,
        dataBlob: blob37,
        thumbBlob: blob37,
        width: 1000,
        height: 1414,
      },
      false,
    );

    const spread = await getCachedPageSpread(docUrl, [36, 37]);
    expect(spread.length).toBe(2);
    expect(spread[0].pageNumber).toBe(36);
    expect(spread[1].pageNumber).toBe(37);

    // Página inexistente não deve quebrar
    const missingSpread = await getCachedPageSpread(docUrl, [99, 100]);
    expect(missingSpread.length).toBe(0);
  });
});
