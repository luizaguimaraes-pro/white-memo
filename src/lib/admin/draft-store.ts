/**
 * Rascunho automático dos formulários da curadoria.
 *
 * Módulo de navegador — só pode ser importado de componentes cliente.
 *
 * O problema real: catalogar um item leva vinte minutos de digitação, e a
 * sessão expira, o navegador atualiza, a aba fecha. Sem isto o trabalho some
 * inteiro e o curador reescreve tudo de memória.
 *
 * É IndexedDB e não `localStorage` por um motivo só: o `File` da capa. O
 * `localStorage` guarda string, então a imagem escolhida teria de virar
 * base64 — que infla um terço, estoura a cota de 5 MB com uma foto de
 * celular, e trava a aba enquanto codifica. O IndexedDB guarda `Blob` e
 * `File` direto, sem conversão.
 *
 * Sem dependência: o wrapper abaixo é o mínimo para ler, gravar e apagar uma
 * chave. Uma biblioteca de IndexedDB traria transação, índice, migração e
 * cursor — nada disso é usado aqui.
 */

const DB_NAME = 'memo-admin';
const DB_VERSION = 1;
const STORE = 'rascunhos';

/**
 * Rascunho velho é mais atrapalho que ajuda: o curador não lembra do que se
 * trata e restaurar traz de volta um texto que ele já decidiu abandonar.
 */
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export interface DraftMediaItem {
  file: File;
  caption?: string;
  coverFile?: File | null;
  focalPoint?: { x: number; y: number };
  fitMode?: 'cover' | 'contain';
}

export interface Draft {
  /** Identifica o formulário. Ex.: `colecao:nova`, `colecao:clx123`. */
  key: string;
  savedAt: number;
  /**
   * Campos do formulário. Lista por chave porque caixa de seleção múltipla
   * (`personIds`) manda o mesmo nome várias vezes.
   */
  values: Record<string, string[]>;
  /** Arquivos únicos escolhidos (ex: capa). */
  files: Record<string, File>;
  /** Listas de arquivos com legenda e metadados associados (ex: arquivos do item ou álbum). */
  mediaLists?: Record<string, DraftMediaItem[]>;
  /**
   * Marcado no envio. Se o salvamento der certo a página navega e o registro
   * fica para trás — e sem esta marca o formulário ofereceria, na próxima
   * abertura, restaurar um rascunho que já virou registro no banco. Quem
   * encontra um rascunho marcado descarta em silêncio.
   */
  pending: boolean;
}

/* ── IndexedDB ────────────────────────────────────────────────────────── */

let connection: Promise<IDBDatabase | null> | null = null;

/**
 * Devolve `null` — em vez de lançar — quando o IndexedDB não está disponível.
 *
 * Navegação privada, cota esgotada e políticas de armazenamento bloqueado são
 * situações normais, e rascunho é conforto, não requisito: o formulário tem
 * de continuar salvando pelo caminho de sempre. Todo o resto do módulo trata
 * `null` como "não há rascunho".
 */
function open(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);

  connection ??= new Promise((resolve) => {
    let request: IDBOpenDBRequest;
    try {
      request = indexedDB.open(DB_NAME, DB_VERSION);
    } catch {
      resolve(null);
      return;
    }

    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) {
        request.result.createObjectStore(STORE, { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
    request.onblocked = () => resolve(null);
  });

  return connection;
}

function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>) {
  return open().then(
    (db) =>
      new Promise<T | null>((resolve) => {
        if (!db) {
          resolve(null);
          return;
        }
        try {
          const request = work(db.transaction(STORE, mode).objectStore(STORE));
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      }),
  );
}

/* ── Operações ────────────────────────────────────────────────────────── */

/**
 * Lê o rascunho da chave. Devolve `null` quando não há, quando já foi enviado
 * ou quando passou do prazo — e nos dois últimos casos apaga o registro, para
 * o banco não acumular lixo de meses.
 */
export async function readDraft(key: string): Promise<Draft | null> {
  const draft = await run<Draft>('readonly', (store) => store.get(key));
  if (!draft) return null;

  if (draft.pending || Date.now() - draft.savedAt > MAX_AGE_MS) {
    await clearDraft(key);
    return null;
  }

  return draft;
}

export async function writeDraft(
  draft: Omit<Draft, 'savedAt' | 'pending'> & Partial<Pick<Draft, 'pending'>>,
): Promise<void> {
  await run('readwrite', (store) =>
    store.put({ pending: false, ...draft, savedAt: Date.now() } satisfies Draft),
  );
}

/** Marca como enviado sem apagar: se a action recusar, `revertPending` volta atrás. */
export async function markDraftPending(key: string): Promise<void> {
  const draft = await run<Draft>('readonly', (store) => store.get(key));
  if (!draft) return;
  await run('readwrite', (store) => store.put({ ...draft, pending: true }));
}

/** Desfaz a marca quando o salvamento voltou com erro e o curador segue na tela. */
export async function revertDraftPending(key: string): Promise<void> {
  const draft = await run<Draft>('readonly', (store) => store.get(key));
  if (!draft?.pending) return;
  await run('readwrite', (store) => store.put({ ...draft, pending: false }));
}

export async function clearDraft(key: string): Promise<void> {
  await run('readwrite', (store) => store.delete(key));
}
