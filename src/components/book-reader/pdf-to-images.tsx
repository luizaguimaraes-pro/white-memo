'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { LuTriangleAlert as AlertTriangle, LuFileText as FileText } from 'react-icons/lu';
import { getCachedDocument, getCachedPageSpread, saveCachedPage } from './document-cache';
import { getSharedPDFDocument } from './pdf-loader';
import { PDFRenderStatus } from './types';
import { logger } from '@/lib/logger';

export interface PDFPage {
  pageNumber: number;
  dataUrl: string;
  thumbUrl: string;
  width: number;
  height: number;
}

interface PDFToImagesProps {
  url: string;
  scale?: number;
  /** Página solicitada pelo usuário (ex: citação de busca ou navegação direta) */
  priorityPage?: number;
  /** Chamado progressivamente a cada página E ao final (allDone=true) */
  onPagesReady: (pages: PDFPage[], allDone: boolean) => void;
  /** Chamado IMEDIATAMENTE quando o total de páginas é conhecido (antes do streaming) */
  onTotalPages?: (total: number) => void;
  onError?: (error: string) => void;
}

interface PdfPageWithBoxes {
  _pageDict?: { get?: (key: string) => unknown };
  trimBox?: unknown;
  cropBox?: unknown;
  view?: unknown;
  getViewport: (opts: { scale: number; viewBox?: number[] }) => ReturnType<import('pdfjs-dist').PDFPageProxy['getViewport']>;
}

function getEffectiveViewBox(page: PdfPageWithBoxes): number[] | undefined {
  try {
    const pageDict = page._pageDict;
    const rawTrimBox =
      (pageDict && typeof pageDict.get === 'function' ? pageDict.get('TrimBox') : null) ||
      page.trimBox;
    const rawCropBox =
      (pageDict && typeof pageDict.get === 'function' ? pageDict.get('CropBox') : null) ||
      page.cropBox;

    const defaultView = Array.isArray(page.view) ? page.view : null;

    // Prefere TrimBox (área aparada final de gráfica sem marcas de corte)
    const candidate =
      Array.isArray(rawTrimBox) && rawTrimBox.length === 4
        ? rawTrimBox
        : Array.isArray(rawCropBox) && rawCropBox.length === 4
          ? rawCropBox
          : null;

    if (candidate && candidate.length === 4) {
      const [x1, y1, x2, y2] = candidate.map(Number);
      if (!isNaN(x1) && !isNaN(y1) && !isNaN(x2) && !isNaN(y2)) {
        const minX = Math.min(x1, x2);
        const minY = Math.min(y1, y2);
        const maxX = Math.max(x1, x2);
        const maxY = Math.max(y1, y2);
        const width = maxX - minX;
        const height = maxY - minY;

        if (width > 50 && height > 50) {
          if (defaultView && defaultView.length === 4) {
            const defW = Math.abs(defaultView[2] - defaultView[0]);
            const defH = Math.abs(defaultView[3] - defaultView[1]);
            if (width < defW - 2 || height < defH - 2) {
              return [minX, minY, maxX, maxY];
            }
          } else {
            return [minX, minY, maxX, maxY];
          }
        }
      }
    }
  } catch {
    // Fallback silencioso
  }
  return undefined;
}

export function PDFToImages({
  url,
  priorityPage,
  onPagesReady,
  onTotalPages,
  onError,
}: PDFToImagesProps): React.JSX.Element {
  const [status, setStatus] = useState<PDFRenderStatus>(PDFRenderStatus.LOADING);
  const [progress, setProgress] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const abortRef = useRef(false);
  const objectUrlsRef = useRef<string[]>([]);

  const onPagesReadyRef = useRef(onPagesReady);
  const onTotalPagesRef = useRef(onTotalPages);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onPagesReadyRef.current = onPagesReady;
    onTotalPagesRef.current = onTotalPages;
    onErrorRef.current = onError;
  }, [onPagesReady, onTotalPages, onError]);

  const renderPDF = useCallback(async () => {
    setStatus(PDFRenderStatus.LOADING);
    setProgress(0);

    const pages: PDFPage[] = [];

    // Determina o spread prioritário com base na página alvo solicitada
    const targetSpreadPages: number[] = [];
    if (priorityPage && priorityPage > 1) {
      const left = priorityPage % 2 === 0 ? priorityPage : priorityPage - 1;
      targetSpreadPages.push(left, left + 1);
    } else {
      targetSpreadPages.push(1, 2);
    }

    // ── 1. FAST PATH: Cache inteligente em dois níveis (L1 Memória + L2 IndexedDB) ────
    try {
      const cached = await getCachedDocument(url);
      if (cached && cached.isComplete && cached.pages.length > 0) {
        if (abortRef.current) return;
        setTotalPages(cached.totalPages);
        onTotalPagesRef.current?.(cached.totalPages);
        setProgress(100);
        setStatus(PDFRenderStatus.DONE);
        onPagesReadyRef.current?.(cached.pages, true);
        return;
      }
      if (cached && cached.pages.length > 0) {
        pages.push(...cached.pages);
        setTotalPages(cached.totalPages);
        onTotalPagesRef.current?.(cached.totalPages);
        setProgress(Math.round((cached.pages.length / cached.totalPages) * 100));
        onPagesReadyRef.current?.([...pages], false);
      } else {
        // Fast-path de página prioritária: tenta carregar o spread alvo especificamente do IndexedDB em 2ms
        const spreadPages = await getCachedPageSpread(url, targetSpreadPages);
        if (spreadPages.length > 0) {
          pages.push(...spreadPages);
          onPagesReadyRef.current?.([...pages], false);
        }
      }
    } catch (cacheErr) {
      logger.debug({ error: cacheErr }, '[PDFToImages] Cache miss ou erro ao ler cache');
    }

    try {
      const pdf = await getSharedPDFDocument(url);
      if (abortRef.current) return;

      const numPages = pdf.numPages;
      setTotalPages(numPages);
      onTotalPagesRef.current?.(numPages);

      // Clampa a página prioritária para não ultrapassar o total real do documento (ex: pág 204 num livro de 45 págs)
      const safePriorityPage = priorityPage ? Math.min(Math.max(1, priorityPage), numPages) : 1;
      const actualSpreadPages: number[] = [];
      if (safePriorityPage > 1) {
        const left = safePriorityPage % 2 === 0 ? safePriorityPage : safePriorityPage - 1;
        actualSpreadPages.push(left, Math.min(left + 1, numPages));
      } else {
        actualSpreadPages.push(1, Math.min(2, numPages));
      }

      // Conjunto de páginas já renderizadas ou recuperadas do cache
      const renderedSet = new Set<number>(pages.map((p) => p.pageNumber));

      // Monta fila de renderização prioritária:
      // 1. Spread alvo solicitado (ex.: páginas 36 e 37, ou páginas 44 e 45 se 204 foi pedido)
      // 2. Janela preditiva imediata
      // 3. Capa (página 1)
      // 4. Restante das páginas do documento
      const validSpreadPages = actualSpreadPages.filter((p) => p >= 1 && p <= numPages);
      const nextSpread = validSpreadPages.length > 0
        ? [validSpreadPages[0] + 2, validSpreadPages[0] + 3]
        : [];
      const prevSpread = validSpreadPages.length > 0
        ? [validSpreadPages[0] - 2, validSpreadPages[0] - 1]
        : [];

      const candidateQueue = [
        ...validSpreadPages,
        ...nextSpread,
        ...prevSpread,
        1,
        ...Array.from({ length: numPages }, (_, i) => i + 1),
      ];

      const renderQueue: number[] = [];
      const seen = new Set<number>();
      for (const p of candidateQueue) {
        if (p >= 1 && p <= numPages && !seen.has(p) && !renderedSet.has(p)) {
          seen.add(p);
          renderQueue.push(p);
        }
      }

      // Se todas as páginas já estavam no cache, finaliza imediatamente
      if (renderQueue.length === 0) {
        pages.sort((a, b) => a.pageNumber - b.pageNumber);
        setProgress(100);
        setStatus(PDFRenderStatus.DONE);
        onPagesReadyRef.current?.([...pages], true);
        return;
      }

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: false })!;

      // Miniaturas geradas em background para economizar RAM
      const thumbCanvas = document.createElement('canvas');
      const thumbCtx = thumbCanvas.getContext('2d')!;

      let processedCount = pages.length;
      let targetSpreadDispatched = pages.some((p) =>
        validSpreadPages.length > 0 ? validSpreadPages.includes(p.pageNumber) : p.pageNumber === 1,
      );

      for (const pageNum of renderQueue) {
        if (abortRef.current) break;

        const page = await pdf.getPage(pageNum);
        const effectiveViewBox = getEffectiveViewBox(page);

        // ESTRATÉGIA DE RESOLUÇÃO DINÂMICA:
        // Mirar em 2000px na maior dimensão da página útil (TrimBox) garante altíssima nitidez
        // e elimina as margens de corte de gráfica que causavam a divisão branca central.
        const unscaledViewport = effectiveViewBox
          ? (page as unknown as PdfPageWithBoxes).getViewport({ scale: 1.0, viewBox: effectiveViewBox })
          : page.getViewport({ scale: 1.0 });

        const maxIntrinsic = Math.max(unscaledViewport.width, unscaledViewport.height);
        const TARGET_DIMENSION = 2000;
        let currentScale = TARGET_DIMENSION / maxIntrinsic;
        currentScale = Math.min(currentScale, 3.0);

        const viewport = effectiveViewBox
          ? (page as unknown as PdfPageWithBoxes).getViewport({ scale: currentScale, viewBox: effectiveViewBox })
          : page.getViewport({ scale: currentScale });

        // Otimização: reaproveita o mesmo canvas
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);

        await page.render({ canvasContext: ctx, viewport }).promise;

        const blob = await new Promise<Blob | null>((res) =>
          canvas.toBlob(res, 'image/jpeg', 0.92),
        );
        if (!blob) throw new Error('Falha de memória ao processar frame.');
        const dataUrl = URL.createObjectURL(blob);
        objectUrlsRef.current.push(dataUrl);

        // Criação otimizada da miniatura
        const TARGET_THUMB_WIDTH = 600;
        const thumbScale = Math.min(TARGET_THUMB_WIDTH / viewport.width, 1.0);
        thumbCanvas.width = Math.round(viewport.width * thumbScale);
        thumbCanvas.height = Math.round(viewport.height * thumbScale);

        thumbCtx.imageSmoothingEnabled = true;
        thumbCtx.imageSmoothingQuality = 'high';
        thumbCtx.drawImage(canvas, 0, 0, thumbCanvas.width, thumbCanvas.height);

        const blobThumb = await new Promise<Blob | null>((res) =>
          thumbCanvas.toBlob(res, 'image/jpeg', 0.88),
        );
        let thumbUrl = dataUrl;
        if (blobThumb) {
          thumbUrl = URL.createObjectURL(blobThumb);
          objectUrlsRef.current.push(thumbUrl);
        }

        pages.push({
          pageNumber: pageNum,
          dataUrl,
          thumbUrl,
          width: Math.round(viewport.width),
          height: Math.round(viewport.height),
        });

        renderedSet.add(pageNum);
        processedCount++;

        // Persiste a página de forma não-bloqueante no cache de 2 níveis (L1 + L2)
        void saveCachedPage(
          url,
          numPages,
          {
            pageNumber: pageNum,
            dataBlob: blob,
            thumbBlob: blobThumb || blob,
            width: Math.round(viewport.width),
            height: Math.round(viewport.height),
          },
          processedCount >= numPages,
        );

        // Limpeza do canvas de thumbnail para liberar pipeline do GC
        thumbCanvas.width = 0;
        thumbCanvas.height = 0;

        setProgress(Math.round((processedCount / numPages) * 100));

        // Despacha imediatamente quando a página/spread prioritário estiver pronto
        const hasNowSpread = validSpreadPages.length > 0
          ? validSpreadPages.some((p) => p === pageNum)
          : pageNum === 1;

        if (!targetSpreadDispatched && hasNowSpread) {
          targetSpreadDispatched = true;
          pages.sort((a, b) => a.pageNumber - b.pageNumber);
          onPagesReadyRef.current?.([...pages], false);
        } else if (processedCount % 5 === 0 && processedCount < numPages) {
          pages.sort((a, b) => a.pageNumber - b.pageNumber);
          onPagesReadyRef.current?.([...pages], false);
        }

        page.cleanup();

        // Relaxa a Main Thread para permitir que o GC limpe memória nativa entre renderizações
        await new Promise((r) => setTimeout(r, 15));
      }

      if (!abortRef.current) {
        pages.sort((a, b) => a.pageNumber - b.pageNumber);
        onPagesReadyRef.current?.([...pages], true);
        setStatus(PDFRenderStatus.DONE);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao processar o documento PDF.';
      logger.error({ error: err }, '[BookReader/PDFToImages] Falha ao processar PDF');

      if (pages.length > 0) {
        pages.sort((a, b) => a.pageNumber - b.pageNumber);
        onPagesReadyRef.current?.([...pages], true);
      }

      setErrorMsg(msg);
      setStatus(PDFRenderStatus.ERROR);
      onErrorRef.current?.(msg);
    }
  }, [url, priorityPage]);

  useEffect(() => {
    abortRef.current = false;
    void Promise.resolve().then(() => {
      if (!abortRef.current) {
        renderPDF();
      }
    });
    return () => {
      abortRef.current = true;
      // NÃO revogar objectURLs aqui — as URLs são consumidas pelo BookReader/DocumentReader
      // no componente pai (media-viewer) e devem sobreviver ao unmount do PDFToImages.
      // O browser libera a memória automaticamente ao navegar para outra página.
    };
  }, [renderPDF]);

  if (status === PDFRenderStatus.ERROR) {
    return (
      <div className="flex min-h-full w-full flex-col items-center justify-center gap-5 p-8 bg-sunken text-ink">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-900/20 ring-2 ring-red-500/30 text-red-500">
          <AlertTriangle size={32} />
        </div>
        <div className="text-center">
          <p className="text-base font-bold text-ink">Não foi possível carregar o documento</p>
          <p className="mt-1 max-w-xs text-xs text-ink-muted">{errorMsg}</p>
        </div>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 rounded-pill bg-action px-6 py-2.5 text-sm font-semibold text-on-action shadow-md transition-all hover:opacity-90 active:scale-95"
        >
          Abrir documento original
        </a>
      </div>
    );
  }

  // ── Loading Screen Otimizado & White-Label Compliant ───────────────────────
  const pagesLoaded = Math.round((progress / 100) * (totalPages || 1));
  const R = 80;
  const circ = 2 * Math.PI * R;
  const dashOffset = circ - (progress / 100) * circ;

  return (
    <div className="relative flex min-h-full w-full flex-col items-center justify-center overflow-hidden py-12 bg-sunken text-ink select-none">
      {/* ── Ambient Background Glow ── */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div
          className="rounded-full blur-3xl opacity-20"
          style={{
            width: 380,
            height: 380,
            background: 'var(--t-action-primary-bg, currentColor)',
          }}
        />
      </div>

      {/* ── Main Loading Card ── */}
      <div className="relative z-10 flex flex-col items-center gap-6 px-8 py-6 text-center">
        {/* Circular Progress Indicator */}
        <div className="relative" style={{ width: 180, height: 180 }}>
          <svg
            width="180"
            height="180"
            viewBox="0 0 200 200"
            style={{ transform: 'rotate(-90deg)' }}
          >
            <circle
              cx="100"
              cy="100"
              r={R}
              fill="none"
              stroke="currentColor"
              className="text-line-subtle opacity-30"
              strokeWidth="6"
            />
            <circle
              cx="100"
              cy="100"
              r={R}
              fill="none"
              stroke="var(--t-action-primary-bg, currentColor)"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={dashOffset}
              style={{ transition: 'stroke-dashoffset 0.35s ease' }}
            />
          </svg>

          {/* Center Content */}
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
            <div className="relative mb-1 flex items-center justify-center text-action">
              <FileText size={32} className="animate-pulse" />
            </div>
            <span className="tabular-nums text-2xl font-bold tracking-tight text-ink">
              {progress}
              <span className="text-xs font-normal text-ink-muted ml-0.5">%</span>
            </span>
          </div>
        </div>

        {/* Text hierarchy */}
        <div className="flex flex-col items-center gap-1">
          <h2 className="text-base font-semibold text-ink tracking-tight">
            Preparando edição digital
          </h2>

          <p className="text-xs text-ink-muted">
            {totalPages > 0
              ? `${pagesLoaded} de ${totalPages} ${
                  totalPages === 1 ? 'página processada' : 'páginas processadas'
                }`
              : 'Analisando documento…'}
          </p>
        </div>

        {/* Slim progress bar */}
        <div className="w-48 overflow-hidden rounded-full h-1.5 bg-line-subtle/50">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${progress}%`,
              background: 'var(--t-action-primary-bg, currentColor)',
            }}
          />
        </div>
      </div>
    </div>
  );
}
