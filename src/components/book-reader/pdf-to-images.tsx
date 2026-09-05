'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { AlertTriangle, FileText } from 'lucide-react';
import { getCachedDocument, saveCachedPage } from './document-cache';
import { getSharedPDFDocument } from './pdf-loader';

async function getPDFJS() {
  const PDFJS = await import('pdfjs-dist');
  if (typeof window !== 'undefined' && !PDFJS.GlobalWorkerOptions.workerSrc) {
    PDFJS.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
  }
  return PDFJS;
}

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
  /** Chamado progressivamente a cada página E ao final (allDone=true) */
  onPagesReady: (pages: PDFPage[], allDone: boolean) => void;
  /** Chamado IMEDIATAMENTE quando o total de páginas é conhecido (antes do streaming) */
  onTotalPages?: (total: number) => void;
  onError?: (error: string) => void;
}

export function PDFToImages({
  url,
  onPagesReady,
  onTotalPages,
  onError,
}: PDFToImagesProps): React.JSX.Element {
  const [status, setStatus] = useState<'loading' | 'done' | 'error'>('loading');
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
    setStatus('loading');
    setProgress(0);

    const pages: PDFPage[] = [];

    // ── 1. FAST PATH: Cache inteligente em dois níveis (L1 Memória + L2 IndexedDB) ────
    try {
      const cached = await getCachedDocument(url);
      if (cached && cached.isComplete && cached.pages.length > 0) {
        if (abortRef.current) return;
        setTotalPages(cached.totalPages);
        onTotalPagesRef.current?.(cached.totalPages);
        setProgress(100);
        setStatus('done');
        onPagesReadyRef.current?.(cached.pages, true);
        return;
      }
      if (cached && cached.pages.length > 0) {
        pages.push(...cached.pages);
        setTotalPages(cached.totalPages);
        onTotalPagesRef.current?.(cached.totalPages);
        setProgress(Math.round((cached.pages.length / cached.totalPages) * 100));
        onPagesReadyRef.current?.([...pages], false);
      }
    } catch (cacheErr) {
      console.debug('[PDFToImages] Cache miss ou erro ao ler cache:', cacheErr);
    }

    try {
      const pdf = await getSharedPDFDocument(url);
      if (abortRef.current) return;

      const numPages = pdf.numPages;
      setTotalPages(numPages);
      onTotalPagesRef.current?.(numPages);

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: false })!;

      // Miniaturas geradas em background para economizar RAM
      const thumbCanvas = document.createElement('canvas');
      const thumbCtx = thumbCanvas.getContext('2d')!;

      const startPage = pages.length + 1;
      for (let i = startPage; i <= numPages; i++) {
        if (abortRef.current) break;

        const page = await pdf.getPage(i);
        // ESTRATÉGIA DE RESOLUÇÃO DINÂMICA:
        // Mirar em 2000px na maior dimensão garante altíssima nitidez (Retina/4K)
        // sem estourar os limites de memória de canvas do Safari.
        const unscaledViewport = page.getViewport({ scale: 1.0 });
        const maxIntrinsic = Math.max(unscaledViewport.width, unscaledViewport.height);
        const TARGET_DIMENSION = 2000;
        let currentScale = TARGET_DIMENSION / maxIntrinsic;
        // Limita a no máximo 3x para PDFs que já nasceram minúsculos
        currentScale = Math.min(currentScale, 3.0);

        const viewport = page.getViewport({ scale: currentScale });

        // Otimização: reaproveita o mesmo canvas
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);

        await page.render({ canvasContext: ctx, viewport }).promise;

        // URL.createObjectURL(blob) usa ~60% menos memória que canvas.toDataURL()
        // e não sofre do bug de "Controller is already closed" que afeta blobs inline
        const blob = await new Promise<Blob | null>((res) =>
          canvas.toBlob(res, 'image/jpeg', 0.92)
        );
        if (!blob) throw new Error('Falha de memória ao processar frame.');
        const dataUrl = URL.createObjectURL(blob);
        objectUrlsRef.current.push(dataUrl);

        // Criação otimizada de alta fidelidade da miniatura para o PageGrid e Drawer
        const TARGET_THUMB_WIDTH = 600;
        const thumbScale = Math.min(TARGET_THUMB_WIDTH / viewport.width, 1.0);
        thumbCanvas.width = Math.round(viewport.width * thumbScale);
        thumbCanvas.height = Math.round(viewport.height * thumbScale);

        // Habilita interpolação bicúbica de alta qualidade para texto nítido
        thumbCtx.imageSmoothingEnabled = true;
        thumbCtx.imageSmoothingQuality = 'high';
        thumbCtx.drawImage(canvas, 0, 0, thumbCanvas.width, thumbCanvas.height);

        const blobThumb = await new Promise<Blob | null>((res) =>
          thumbCanvas.toBlob(res, 'image/jpeg', 0.88)
        );
        let thumbUrl = dataUrl;
        if (blobThumb) {
          thumbUrl = URL.createObjectURL(blobThumb);
          objectUrlsRef.current.push(thumbUrl);
        }

        pages.push({
          pageNumber: i,
          dataUrl,
          thumbUrl,
          width: Math.round(viewport.width),
          height: Math.round(viewport.height),
        });

        // Persiste a página de forma não-bloqueante no cache de 2 níveis (L1 + L2)
        void saveCachedPage(
          url,
          numPages,
          {
            pageNumber: i,
            dataBlob: blob,
            thumbBlob: blobThumb || blob,
            width: Math.round(viewport.width),
            height: Math.round(viewport.height),
          },
          i === numPages,
        );

        // Limpeza do canvas de thumbnail para liberar pipeline do GC
        thumbCanvas.width = 0;
        thumbCanvas.height = 0;

        setProgress(Math.round((i / numPages) * 100));

        // Stream da primeira página imediatamente para o usuário iniciar a leitura sem espera,
        // e atualiza em lotes subsequentes de 5 páginas para evitar 250+ re-renders da UI e engasgos visuais
        if (i === 1) {
          onPagesReadyRef.current?.([...pages], false);
        } else if (i % 5 === 0 && i < numPages) {
          onPagesReadyRef.current?.([...pages], false);
        }

        page.cleanup();

        // Relaxa a Main Thread para permitir que o GC limpe memória nativa entre renderizações
        await new Promise((r) => setTimeout(r, 15));
      }

      if (!abortRef.current) {
        onPagesReadyRef.current?.([...pages], true);
        setStatus('done');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao processar o documento PDF.';
      console.error('[BookReader/PDFToImages]', err);

      if (pages.length > 0) {
        onPagesReadyRef.current?.([...pages], true);
      }

      setErrorMsg(msg);
      setStatus('error');
      onErrorRef.current?.(msg);
    }
  }, [url]);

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

  if (status === 'error') {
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
