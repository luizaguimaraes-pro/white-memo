'use client';

/**
 * ViewModel do livro em PDF: expõe à View (BookReader) o estado imutável do
 * PageRenderScheduler e o comando para informar quais páginas estão na tela.
 */
import { useCallback, useMemo, useSyncExternalStore } from 'react';
import {
  EMPTY_RENDER_SNAPSHOT,
  PageRenderScheduler,
  type BookRenderSnapshot,
  type PageRenderRequest,
} from './page-render-scheduler';

export interface PdfBookPagesViewModel {
  readonly snapshot: BookRenderSnapshot;
  readonly requestPages: (request: PageRenderRequest) => void;
}

const noopUnsubscribe = (): void => {};
const getEmptySnapshot = (): BookRenderSnapshot => EMPTY_RENDER_SNAPSHOT;

export function usePdfBookPages(url: string | null | undefined): PdfBookPagesViewModel {
  // Construção pura (sem efeitos): o pipeline só inicia quando o React se inscreve.
  const scheduler = useMemo(() => (url ? new PageRenderScheduler(url) : null), [url]);

  const subscribe = useCallback(
    (listener: () => void) => (scheduler ? scheduler.subscribe(listener) : noopUnsubscribe),
    [scheduler],
  );

  const snapshot = useSyncExternalStore(
    subscribe,
    scheduler ? scheduler.getSnapshot : getEmptySnapshot,
    getEmptySnapshot,
  );

  const requestPages = useCallback(
    (request: PageRenderRequest) => scheduler?.setDemand(request),
    [scheduler],
  );

  return { snapshot, requestPages };
}
