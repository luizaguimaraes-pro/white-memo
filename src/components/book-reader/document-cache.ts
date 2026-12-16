/**
 * Document Cache — Sistema profissional de cache em dois níveis (L1 Memória + L2 IndexedDB)
 * para documentos e páginas PDF renderizadas no WhiteMemo.
 *
 * Arquitetura:
 * - Nível 1 (L1): In-Memory LRU Cache para alternâncias instantâneas (0ms) na mesma sessão.
 * - Nível 2 (L2): IndexedDB para persistência entre recarregamentos e visitas do usuário.
 * - Descarte inteligente (LRU) para controle de cota de armazenamento no cliente.
 * - Tolerância a falhas: se IndexedDB for bloqueado (navegação anônima rígida), degrada silenciosamente para L1.
 */

import { logger } from '@/lib/logger';

export interface CachedPage {
  readonly pageNumber: number;
  readonly dataUrl: string;
  readonly thumbUrl: string;
  readonly width: number;
  readonly height: number;
}

export interface CachedPageRaw {
  readonly pageNumber: number;
  readonly dataBlob: Blob;
  readonly thumbBlob: Blob;
  readonly width: number;
  readonly height: number;
  /** URLs já criadas pelo chamador para estes blobs (evita duplicar object URLs na memória). */
  readonly dataUrl?: string;
  readonly thumbUrl?: string;
}

export interface CachedDocumentResult {
  readonly pages: CachedPage[];
  readonly totalPages: number;
  readonly isComplete: boolean;
}

interface StoredDocMetadata {
  readonly url: string;
  readonly totalPages: number;
  readonly isComplete: boolean;
  readonly lastAccessed: number;
  readonly pageCount: number;
}

interface StoredPageRecord {
  readonly id: string; // `${url}#${pageNumber}`
  readonly docUrl: string;
  readonly pageNumber: number;
  readonly dataBlob: Blob;
  readonly thumbBlob: Blob;
  readonly width: number;
  readonly height: number;
  readonly timestamp: number;
}

const DB_NAME = 'white-memo-pdf-cache-v3';
const DB_VERSION = 2;
const STORE_DOCS = 'documents';
const STORE_PAGES = 'pages';

const MAX_L1_DOCUMENTS = 3;
const MAX_L2_DOCUMENTS = 10;

// ─────────────────────────────────────────────────────────────────────────────
// L1: In-Memory Hot Cache
// ─────────────────────────────────────────────────────────────────────────────
interface L1Entry {
  pages: CachedPage[];
  totalPages: number;
  isComplete: boolean;
  lastAccessed: number;
}

const l1Cache = new Map<string, L1Entry>();

function getL1(url: string): L1Entry | null {
  const entry = l1Cache.get(url);
  if (!entry) return null;
  entry.lastAccessed = Date.now();
  // Move para o final para manter ordem LRU
  l1Cache.delete(url);
  l1Cache.set(url, entry);
  return entry;
}

function setL1(url: string, data: L1Entry): void {
  if (l1Cache.has(url)) {
    l1Cache.delete(url);
  } else if (l1Cache.size >= MAX_L1_DOCUMENTS) {
    // Remove o mais antigo (primeira chave do Map)
    const oldestKey = l1Cache.keys().next().value;
    if (oldestKey) l1Cache.delete(oldestKey);
  }
  l1Cache.set(url, data);
}

// ─────────────────────────────────────────────────────────────────────────────
// L2: IndexedDB
// ─────────────────────────────────────────────────────────────────────────────
let dbPromise: Promise<IDBDatabase> | null = null;

function getDB(): Promise<IDBDatabase> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.reject(new Error('IndexedDB não suportado neste ambiente'));
  }

  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (e) => {
        const db = (e.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(STORE_DOCS)) {
          db.createObjectStore(STORE_DOCS, { keyPath: 'url' });
        }
        if (!db.objectStoreNames.contains(STORE_PAGES)) {
          const pageStore = db.createObjectStore(STORE_PAGES, { keyPath: 'id' });
          pageStore.createIndex('by_docUrl', 'docUrl', { unique: false });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        logger.warn({ error: request.error }, '[DocumentCache] Erro ao abrir IndexedDB');
        reject(request.error);
      };
      request.onblocked = () => {
        logger.warn('[DocumentCache] IndexedDB bloqueado por outra aba');
      };
    } catch (err) {
      reject(err);
    }
  });

  return dbPromise;
}

/**
 * Busca documento do cache (L1 em memória primeiro, depois L2 no IndexedDB).
 * Se existir no IndexedDB, reconstitui os ObjectURLs instantaneamente.
 */
/**
 * Busca documento do cache (L1 em memória primeiro, depois L2 no IndexedDB).
 * Se existir no IndexedDB, reconstitui os ObjectURLs instantaneamente.
 */
export async function getCachedDocument(url: string): Promise<CachedDocumentResult | null> {
  const cleanUrl = url.split('?')[0];

  // 1. Tenta L1 em memória (0ms)
  const l1 = getL1(cleanUrl);
  if (l1 && l1.pages.length > 0) {
    return {
      pages: l1.pages,
      totalPages: l1.totalPages,
      isComplete: l1.isComplete,
    };
  }

  // 2. Tenta L2 no IndexedDB
  try {
    const db = await getDB();

    // Consulta metadados
    const meta = await new Promise<StoredDocMetadata | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_DOCS, 'readonly');
      const req = tx.objectStore(STORE_DOCS).get(cleanUrl);
      req.onsuccess = () => resolve(req.result as StoredDocMetadata | undefined);
      req.onerror = () => reject(req.error);
    });

    if (!meta || meta.pageCount === 0) return null;

    // Consulta páginas salvas
    const records = await new Promise<StoredPageRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_PAGES, 'readonly');
      const store = tx.objectStore(STORE_PAGES);
      const index = store.index('by_docUrl');
      const req = index.getAll(IDBKeyRange.only(cleanUrl));
      req.onsuccess = () => resolve((req.result as StoredPageRecord[]) || []);
      req.onerror = () => reject(req.error);
    });

    if (records.length === 0) return null;

    // Ordena páginas pelo número
    records.sort((a, b) => a.pageNumber - b.pageNumber);

    // Reconstitui os Object URLs para consumo pelo leitor
    const pages: CachedPage[] = records.map((r) => ({
      pageNumber: r.pageNumber,
      dataUrl: URL.createObjectURL(r.dataBlob),
      thumbUrl: URL.createObjectURL(r.thumbBlob || r.dataBlob),
      width: r.width,
      height: r.height,
    }));

    const result: CachedDocumentResult = {
      pages,
      totalPages: meta.totalPages,
      isComplete: meta.isComplete && pages.length >= meta.totalPages,
    };

    // Popula L1 para próximas requisições
    setL1(cleanUrl, {
      pages,
      totalPages: meta.totalPages,
      isComplete: result.isComplete,
      lastAccessed: Date.now(),
    });

    // Atualiza lastAccessed no IndexedDB em background
    void touchDoc(cleanUrl);

    return result;
  } catch {
    // Em caso de falha de I/O no IndexedDB, retorna nulo e permite renderização nativa
    return null;
  }
}

/**
 * Fast-path de altíssima velocidade: busca páginas específicas (ex.: spread alvo [36, 37])
 * diretamente do L1 (0ms) ou L2 (IndexedDB por chave primária em 2ms).
 * Não necessita deserializar ou aguardar o restante do livro completo.
 */
export async function getCachedPageSpread(
  url: string,
  pageNumbers: number[],
): Promise<CachedPage[]> {
  const cleanUrl = url.split('?')[0];
  const found: CachedPage[] = [];
  const neededNumbers: number[] = [];

  // 1. Tenta recuperar do L1 (0ms)
  const l1 = getL1(cleanUrl);
  if (l1) {
    const l1Map = new Map(l1.pages.map((p) => [p.pageNumber, p]));
    for (const num of pageNumbers) {
      const p = l1Map.get(num);
      if (p) {
        found.push(p);
      } else {
        neededNumbers.push(num);
      }
    }
    if (neededNumbers.length === 0) {
      return found.sort((a, b) => a.pageNumber - b.pageNumber);
    }
  } else {
    neededNumbers.push(...pageNumbers);
  }

  // 2. Consulta L2 no IndexedDB por chave primária O(1) para os números pendentes
  try {
    const db = await getDB();
    const fetchedPages = await new Promise<CachedPage[]>((resolve) => {
      const tx = db.transaction(STORE_PAGES, 'readonly');
      const store = tx.objectStore(STORE_PAGES);
      const results: CachedPage[] = [];
      let pending = neededNumbers.length;

      if (pending === 0) {
        resolve(results);
        return;
      }

      for (const num of neededNumbers) {
        const id = `${cleanUrl}#${num}`;
        const req = store.get(id);
        req.onsuccess = () => {
          const rec = req.result as StoredPageRecord | undefined;
          if (rec) {
            results.push({
              pageNumber: rec.pageNumber,
              dataUrl: URL.createObjectURL(rec.dataBlob),
              thumbUrl: URL.createObjectURL(rec.thumbBlob || rec.dataBlob),
              width: rec.width,
              height: rec.height,
            });
          }
          pending--;
          if (pending === 0) resolve(results);
        };
        req.onerror = () => {
          pending--;
          if (pending === 0) resolve(results);
        };
      }
    });

    if (fetchedPages.length > 0) {
      found.push(...fetchedPages);
      // Atualiza L1 com as páginas recém-recuperadas
      const currentL1 = getL1(cleanUrl);
      if (currentL1) {
        const existingPages = currentL1.pages.filter(
          (p) => !fetchedPages.some((f) => f.pageNumber === p.pageNumber),
        );
        existingPages.push(...fetchedPages);
        existingPages.sort((a, b) => a.pageNumber - b.pageNumber);
        currentL1.pages = existingPages;
        setL1(cleanUrl, currentL1);
      }
    }
  } catch {
    // Falha silenciosa de IndexedDB
  }

  return found.sort((a, b) => a.pageNumber - b.pageNumber);
}

/**
 * Salva uma página recém-renderizada no cache L1 e persiste no IndexedDB (L2).
 */
export async function saveCachedPage(
  url: string,
  totalPages: number,
  page: CachedPageRaw,
  isComplete: boolean,
): Promise<void> {
  const cleanUrl = url.split('?')[0];

  // 1. Atualiza L1 instantaneamente (0ms)
  const existingL1 = getL1(cleanUrl);
  const dataUrl = page.dataUrl ?? URL.createObjectURL(page.dataBlob);
  const thumbUrl = page.thumbUrl ?? URL.createObjectURL(page.thumbBlob);
  const newCachedPage: CachedPage = {
    pageNumber: page.pageNumber,
    dataUrl,
    thumbUrl,
    width: page.width,
    height: page.height,
  };

  if (existingL1) {
    const existingPages = existingL1.pages.filter((p) => p.pageNumber !== page.pageNumber);
    existingPages.push(newCachedPage);
    existingPages.sort((a, b) => a.pageNumber - b.pageNumber);
    existingL1.pages = existingPages;
    existingL1.isComplete = isComplete || existingPages.length >= totalPages;
    setL1(cleanUrl, existingL1);
  } else {
    setL1(cleanUrl, {
      pages: [newCachedPage],
      totalPages,
      isComplete,
      lastAccessed: Date.now(),
    });
  }

  // 2. Persiste em L2 (IndexedDB)
  try {
    const db = await getDB();
    const pageId = `${cleanUrl}#${page.pageNumber}`;
    const pageRecord: StoredPageRecord = {
      id: pageId,
      docUrl: cleanUrl,
      pageNumber: page.pageNumber,
      dataBlob: page.dataBlob,
      thumbBlob: page.thumbBlob,
      width: page.width,
      height: page.height,
      timestamp: Date.now(),
    };

    const tx = db.transaction([STORE_DOCS, STORE_PAGES], 'readwrite');
    const docStore = tx.objectStore(STORE_DOCS);
    const pageStore = tx.objectStore(STORE_PAGES);

    pageStore.put(pageRecord);

    const docMeta: StoredDocMetadata = {
      url: cleanUrl,
      totalPages,
      pageCount: existingL1 ? existingL1.pages.length : 1,
      isComplete,
      lastAccessed: Date.now(),
    };
    docStore.put(docMeta);

    // Quando completar o documento, agenda expurgo de documentos antigos se exceder cota
    if (isComplete) {
      tx.oncomplete = () => {
        void evictOldDocuments();
      };
    }
  } catch (err) {
    // Falha silenciosa de IndexedDB não deve quebrar a experiência do usuário
    logger.debug({ error: err }, '[DocumentCache] Falha ao persistir página no IndexedDB');
  }
}

/**
 * Atualiza o timestamp de último acesso de um documento no IndexedDB.
 */
async function touchDoc(url: string): Promise<void> {
  try {
    const db = await getDB();
    const tx = db.transaction(STORE_DOCS, 'readwrite');
    const store = tx.objectStore(STORE_DOCS);
    const req = store.get(url);
    req.onsuccess = () => {
      const meta = req.result as StoredDocMetadata | undefined;
      if (meta) {
        store.put({ ...meta, lastAccessed: Date.now() });
      }
    };
  } catch {
    // No-op
  }
}

/**
 * Gerenciador de Cota (LRU): remove documentos antigos do IndexedDB quando
 * a contagem ultrapassa o limite de segurança para preservar armazenamento do cliente.
 */
export async function evictOldDocuments(maxDocuments = MAX_L2_DOCUMENTS): Promise<void> {
  try {
    const db = await getDB();
    const tx = db.transaction([STORE_DOCS, STORE_PAGES], 'readwrite');
    const docStore = tx.objectStore(STORE_DOCS);
    const pageStore = tx.objectStore(STORE_PAGES);

    const allDocsReq = docStore.getAll();
    allDocsReq.onsuccess = () => {
      const docs = (allDocsReq.result as StoredDocMetadata[]) || [];
      if (docs.length <= maxDocuments) return;

      // Ordena pelo último acesso (os mais antigos primeiro)
      docs.sort((a, b) => a.lastAccessed - b.lastAccessed);
      const docsToDelete = docs.slice(0, docs.length - maxDocuments);

      for (const doc of docsToDelete) {
        docStore.delete(doc.url);
        l1Cache.delete(doc.url);

        // Exclui todas as páginas vinculadas
        const index = pageStore.index('by_docUrl');
        const pagesReq = index.getAll(IDBKeyRange.only(doc.url));
        pagesReq.onsuccess = () => {
          const records = (pagesReq.result as StoredPageRecord[]) || [];
          for (const r of records) {
            pageStore.delete(r.id);
          }
        };
      }
    };
  } catch {
    // No-op
  }
}

/**
 * Limpa todo o cache de documentos em memória e IndexedDB (útil para testes e botão de recarga forçada).
 */
export async function clearAllDocumentCache(): Promise<void> {
  l1Cache.clear();
  try {
    const db = await getDB();
    const tx = db.transaction([STORE_DOCS, STORE_PAGES], 'readwrite');
    tx.objectStore(STORE_DOCS).clear();
    tx.objectStore(STORE_PAGES).clear();
  } catch {
    // No-op
  }
}
