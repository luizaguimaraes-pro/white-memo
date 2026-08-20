/* eslint-disable @next/next/no-img-element */
'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  ChevronUp,
  ChevronDown,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  Download,
  Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useBodyScrollLock } from '@/hooks/use-body-scroll-lock';
import type { PDFPage } from './pdf-to-images';

export interface DocumentReaderProps {
  pages: PDFPage[];
  isLoading?: boolean;
  expectedTotal?: number;
  title: string;
  downloadUrl?: string | null;
  className?: string;
}

export function DocumentReader({
  pages = [],
  isLoading = false,
  expectedTotal = 0,
  title,
  downloadUrl,
  className,
}: DocumentReaderProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [scale, setScale] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  useBodyScrollLock(isFullscreen);

  const totalPages = expectedTotal || pages.length;

  // Atualiza a página atual dinamicamente conforme o usuário rola o container
  const handleScroll = useCallback(() => {
    const container = scrollContainerRef.current;
    if (!container || pages.length === 0) return;

    const containerTop = container.getBoundingClientRect().top;
    const containerHeight = container.clientHeight;
    const midPoint = containerTop + containerHeight / 3;

    let closestPage = 1;
    let minDistance = Infinity;

    pages.forEach((p) => {
      const el = document.getElementById(`doc-page-${p.pageNumber}`);
      if (el) {
        const rect = el.getBoundingClientRect();
        const dist = Math.abs(rect.top - midPoint);
        if (dist < minDistance) {
          minDistance = dist;
          closestPage = p.pageNumber;
        }
      }
    });

    setCurrentPage(closestPage);
  }, [pages]);

  const scrollToPage = useCallback((pageNum: number) => {
    const el = document.getElementById(`doc-page-${pageNum}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setCurrentPage(pageNum);
    }
  }, []);

  const handleNext = useCallback(() => {
    if (currentPage < totalPages) {
      scrollToPage(currentPage + 1);
    }
  }, [currentPage, totalPages, scrollToPage]);

  const handlePrev = useCallback(() => {
    if (currentPage > 1) {
      scrollToPage(currentPage - 1);
    }
  }, [currentPage, scrollToPage]);

  // Atalhos de teclado
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        handleNext();
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        handlePrev();
      } else if (e.key === '+' || e.key === '=') {
        setScale((prev) => Math.min(prev + 0.2, 2.4));
      } else if (e.key === '-') {
        setScale((prev) => Math.max(prev - 0.2, 0.6));
      } else if (e.key === '0') {
        setScale(1);
      } else if (e.key.toLowerCase() === 'f') {
        setIsFullscreen((prev) => !prev);
      } else if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleNext, handlePrev, isFullscreen]);

  return (
    <div
      className={cn(
        'group/doc relative flex flex-col select-none overflow-hidden transition-all',
        isFullscreen
          ? 'fixed inset-0 z-50 h-screen w-screen bg-inverse'
          : 'rounded-card border border-line-subtle bg-sunken',
        className
      )}
    >
      {/* Caso as páginas ainda estejam sendo processadas do zero */}
      {pages.length === 0 && (
        <div className="flex min-h-[450px] w-full flex-col items-center justify-center gap-3 p-8 text-center bg-sunken">
          <Loader2 size={36} className="animate-spin text-action" />
          <p className="text-sm font-semibold text-ink">Carregando documento...</p>
          <p className="text-xs text-ink-muted">Processando páginas em alta resolução</p>
        </div>
      )}

      {/* Área de Rolagem Contínua Vertical do Documento */}
      {pages.length > 0 && (
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className={cn(
            'relative flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-8 scroll-smooth flex flex-col items-center gap-6 sm:gap-8 bg-sunken/60',
            isFullscreen ? 'h-[calc(100vh-56px)]' : 'min-h-[500px] h-[720px] max-h-[85vh]'
          )}
        >
          {pages.map((p) => {
            const pageRatio = p.width && p.height ? `${p.width} / ${p.height}` : '1 / 1.414';
            return (
              <div
                key={p.pageNumber}
                id={`doc-page-${p.pageNumber}`}
                className="relative flex flex-col items-center rounded-sm border border-line bg-page shadow-xl overflow-hidden transition-all"
                style={{
                  width: '100%',
                  maxWidth: `${Math.round(760 * scale)}px`,
                  aspectRatio: pageRatio,
                }}
              >
                <img
                  src={p.dataUrl}
                  alt={`${title} - Página ${p.pageNumber}`}
                  loading={p.pageNumber <= 3 ? 'eager' : 'lazy'}
                  className="h-full w-full object-contain pointer-events-none"
                />
                {/* Badge com número da página no rodapé */}
                <span className="absolute bottom-2.5 right-3 font-mono text-[10px] font-semibold tabular-nums text-ink-muted bg-page/90 px-2 py-0.5 rounded shadow-xs border border-line-subtle">
                  Pág. {p.pageNumber}
                </span>
              </div>
            );
          })}

          {/* Indicador de carregamento em streaming das próximas páginas */}
          {isLoading && expectedTotal > pages.length && (
            <div className="flex items-center gap-2 rounded-pill bg-raised/90 px-4 py-2 text-xs font-semibold text-ink-muted shadow-sm backdrop-blur-sm border border-line">
              <Loader2 size={14} className="animate-spin text-action" />
              <span>Carregando mais páginas ({pages.length}/{expectedTotal})...</span>
            </div>
          )}
        </div>
      )}

      {/* Barra de Ferramentas Inferior */}
      {pages.length > 0 && (
        <nav
          aria-label="Controles do Documento"
          className="relative z-30 flex flex-wrap items-center justify-between gap-3 border-t border-line-subtle bg-page/95 px-4 py-2.5 backdrop-blur-md"
        >
          {/* Navegação de Página e Slider */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrev}
              disabled={currentPage <= 1}
              aria-label="Página anterior"
              title="Página anterior (Seta para cima)"
              className="flex size-8 items-center justify-center rounded-pill border border-line bg-raised text-ink transition-all hover:border-action hover:text-action disabled:pointer-events-none disabled:opacity-40"
            >
              <ChevronUp size={18} />
            </button>

            <div className="flex items-center gap-1.5 px-1 text-xs font-semibold tabular-nums text-ink">
              <span>Pág.</span>
              <span className="min-w-[1.2rem] text-center font-bold text-action">{currentPage}</span>
              <span className="text-ink-muted">/</span>
              <span className="text-ink-muted">{totalPages}</span>
            </div>

            <button
              type="button"
              onClick={handleNext}
              disabled={currentPage >= totalPages}
              aria-label="Próxima página"
              title="Próxima página (Seta para baixo)"
              className="flex size-8 items-center justify-center rounded-pill border border-line bg-raised text-ink transition-all hover:border-action hover:text-action disabled:pointer-events-none disabled:opacity-40"
            >
              <ChevronDown size={18} />
            </button>

            {totalPages > 1 && (
              <input
                type="range"
                min={1}
                max={totalPages}
                value={currentPage}
                onChange={(e) => scrollToPage(Number(e.target.value))}
                aria-label="Navegar pelas páginas"
                className="hidden h-1.5 w-24 cursor-pointer accent-action sm:block md:w-36"
              />
            )}
          </div>

          {/* Controles de Zoom, Download e Tela Cheia */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 rounded-pill border border-line bg-raised p-0.5">
              <button
                type="button"
                onClick={() => setScale((prev) => Math.max(prev - 0.2, 0.6))}
                disabled={scale <= 0.6}
                aria-label="Diminuir zoom"
                title="Diminuir zoom (-)"
                className="flex size-7 items-center justify-center rounded-pill text-ink transition-colors hover:text-action disabled:opacity-30"
              >
                <ZoomOut size={15} />
              </button>

              <button
                type="button"
                onClick={() => setScale(1)}
                title="Redefinir zoom para 100%"
                className="px-1 text-[11px] font-semibold tabular-nums text-ink hover:text-action"
              >
                {Math.round(scale * 100)}%
              </button>

              <button
                type="button"
                onClick={() => setScale((prev) => Math.min(prev + 0.2, 2.4))}
                disabled={scale >= 2.4}
                aria-label="Aumentar zoom"
                title="Aumentar zoom (+)"
                className="flex size-7 items-center justify-center rounded-pill text-ink transition-colors hover:text-action disabled:opacity-30"
              >
                <ZoomIn size={15} />
              </button>
            </div>

            {downloadUrl && (
              <a
                href={downloadUrl}
                target="_blank"
                rel="noreferrer"
                download
                title="Baixar documento original"
                className="flex size-8 items-center justify-center rounded-pill border border-line bg-raised text-ink hover:border-action hover:text-action"
              >
                <Download size={15} />
              </a>
            )}

            <button
              type="button"
              onClick={() => setIsFullscreen(!isFullscreen)}
              title="Alternar tela cheia (F)"
              className="flex size-8 items-center justify-center rounded-pill border border-line bg-raised text-ink hover:border-action hover:text-action"
            >
              {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}
