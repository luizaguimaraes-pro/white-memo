/* eslint-disable @next/next/no-img-element */
'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  LuChevronLeft as ChevronLeft,
  LuChevronRight as ChevronRight,
  LuZoomIn as ZoomIn,
  LuZoomOut as ZoomOut,
  LuMaximize2 as Maximize2,
  LuMinimize2 as Minimize2,
  LuDownload as Download,
  LuLoaderCircle as Loader2,
  LuLayoutGrid as LayoutGrid,
  LuFileText as FileText,
  LuCircleCheck as CheckCircle2,
} from 'react-icons/lu';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { cn } from '@/lib/utils';
import { useBodyScrollLock } from '@/hooks/use-body-scroll-lock';
import type { PDFPage } from './pdf-to-images';
import { PDFPageCanvas } from './pdf-page-canvas';
import { getSharedPDFDocument } from './pdf-loader';
import { logger } from '@/lib/logger';

export interface DocumentReaderProps {
  readonly pages: readonly PDFPage[];
  readonly isLoading?: boolean;
  readonly expectedTotal?: number;
  readonly title: string;
  readonly downloadUrl?: string | null;
  readonly pdfUrl?: string | null;
  readonly className?: string;
  readonly initialPage?: number;
  readonly onPageChange?: (page: number) => void;
}

export function DocumentReader({
  pages = [],
  isLoading = false,
  expectedTotal = 0,
  title,
  downloadUrl,
  pdfUrl,
  className,
  initialPage = 1,
  onPageChange,
}: DocumentReaderProps): React.JSX.Element {
  const [currentPage, setCurrentPage] = useState(() => Math.max(1, initialPage));
  const [scale, setScale] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showThumbnails, setShowThumbnails] = useState(false);
  const [isEditingPage, setIsEditingPage] = useState(false);
  const [pageInputValue, setPageInputValue] = useState(() => String(Math.max(1, initialPage)));
  const [pdfDocument, setPdfDocument] = useState<PDFDocumentProxy | null>(null);

  const viewerAreaRef = useRef<HTMLDivElement>(null);
  const pageInputRef = useRef<HTMLInputElement>(null);
  const thumbnailStripRef = useRef<HTMLDivElement>(null);
  const activeThumbnailRef = useRef<HTMLButtonElement>(null);

  const [viewerDims, setViewerDims] = useState<{ width: number; height: number }>({
    width: 620,
    height: 876,
  });

  useBodyScrollLock(isFullscreen);

  const totalPages = Math.max(
    pdfDocument?.numPages || 0,
    expectedTotal || 0,
    pages.length,
    1,
  );

  // Clampa currentPage se totalPages for menor que a página atual (ex: troca de arquivo)
  useEffect(() => {
    if (totalPages > 0 && currentPage > totalPages) {
      setCurrentPage(totalPages);
      setPageInputValue(String(totalPages));
    }
  }, [totalPages, currentPage]);

  // Sincroniza página apenas quando initialPage mudar externamente
  const prevInitialPageRef = useRef(initialPage);
  useEffect(() => {
    if (initialPage !== prevInitialPageRef.current) {
      prevInitialPageRef.current = initialPage;
      if (initialPage >= 1 && totalPages > 0) {
        const clamped = Math.min(initialPage, totalPages);
        setCurrentPage(clamped);
        setPageInputValue(String(clamped));
      }
    }
  }, [initialPage, totalPages]);

  // Carrega documento PDF para renderização vetorial + OCR nativo
  useEffect(() => {
    if (!pdfUrl) {
      setPdfDocument(null);
      return;
    }
    let isCancelled = false;
    getSharedPDFDocument(pdfUrl)
      .then((doc) => {
        if (!isCancelled) setPdfDocument(doc);
      })
      .catch((err) => {
        logger.warn({ error: err }, '[DocumentReader] Falha ao carregar pdfDocument para canvas/OCR');
      });
    return () => {
      isCancelled = true;
    };
  }, [pdfUrl]);

  // Mede dimensões disponíveis da área de visualização com precisão para evitar qualquer scroll horizontal
  const measure = useCallback(() => {
    const el = viewerAreaRef.current;
    if (!el) return;

    const clientW = el.clientWidth;
    const clientH = el.clientHeight;
    if (clientW > 0 && clientH > 0) {
      const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;
      const isTablet = typeof window !== 'undefined' && window.innerWidth >= 640 && window.innerWidth < 768;
      const padX = isMobile ? 16 : isTablet ? 24 : 48;
      const nextW = Math.max(Math.floor(clientW - padX), 180);
      // Mantém a proporção A4 baseada na largura útil disponível
      const nextH = Math.max(Math.round(nextW * 1.414), Math.floor(clientH - (isMobile ? 16 : 48)));

      setViewerDims((prev) => {
        // Ignora variações inferiores a 6px para eliminar loops de redimensionamento ao surgir barra de rolagem
        if (Math.abs(prev.width - nextW) < 6 && Math.abs(prev.height - nextH) < 6) {
          return prev;
        }
        return { width: nextW, height: nextH };
      });
    }
  }, []);

  useEffect(() => {
    const el = viewerAreaRef.current;
    if (!el) return;

    measure();
    const obs = new ResizeObserver(measure);
    obs.observe(el);
    return () => obs.disconnect();
  }, [isFullscreen, measure]);

  // Navega com validação de limites
  const goTo = useCallback(
    (page: number) => {
      const target = Math.max(1, Math.min(page, totalPages));
      setCurrentPage(target);
      onPageChange?.(target);
    },
    [totalPages, onPageChange]
  );

  const handlePrev = useCallback(() => {
    if (currentPage > 1) {
      goTo(currentPage - 1);
    }
  }, [currentPage, goTo]);

  const handleNext = useCallback(() => {
    if (currentPage < totalPages) {
      goTo(currentPage + 1);
    }
  }, [currentPage, totalPages, goTo]);

  const zoomIn = useCallback(() => setScale((s) => Math.min(Number((s + 0.2).toFixed(1)), 3.0)), []);
  const zoomOut = useCallback(() => setScale((s) => Math.max(Number((s - 0.2).toFixed(1)), 0.6)), []);
  const resetZoom = useCallback(() => setScale(1), []);

  // Atalhos de teclado
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (isEditingPage) return;

      // Se o usuário estiver com texto selecionado no documento, não intercepta setas
      const activeSelection = typeof window !== 'undefined' ? window.getSelection() : null;
      if (activeSelection && !activeSelection.isCollapsed && activeSelection.toString().length > 0) {
        return;
      }

      if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'Home') {
        e.preventDefault();
        goTo(1);
      } else if (e.key === 'End') {
        e.preventDefault();
        goTo(totalPages);
      } else if (e.key === '+' || e.key === '=') {
        zoomIn();
      } else if (e.key === '-') {
        zoomOut();
      } else if (e.key === '0') {
        resetZoom();
      } else if (e.key.toLowerCase() === 'f' && !e.ctrlKey && !e.metaKey) {
        setIsFullscreen((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (isFullscreen) setIsFullscreen(false);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handlePrev, handleNext, goTo, totalPages, zoomIn, zoomOut, resetZoom, isFullscreen, isEditingPage]);

  // Modo de edição direta do número da página
  const startEditingPage = useCallback(() => {
    setPageInputValue(String(currentPage));
    setIsEditingPage(true);
    setTimeout(() => {
      pageInputRef.current?.select();
    }, 20);
  }, [currentPage]);

  const commitPageInput = useCallback(() => {
    const parsed = parseInt(pageInputValue, 10);
    if (!isNaN(parsed)) {
      goTo(parsed);
    }
    setIsEditingPage(false);
  }, [pageInputValue, goTo]);

  // Rola a fita de miniaturas para manter a página ativa centralizada
  useEffect(() => {
    if (
      showThumbnails &&
      activeThumbnailRef.current &&
      typeof activeThumbnailRef.current.scrollIntoView === 'function'
    ) {
      activeThumbnailRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'center',
      });
    }
  }, [currentPage, showThumbnails]);

  // Página ativa atual (1 página por vez)
  const activePage = useMemo(() => {
    return pages.find((p) => p.pageNumber === currentPage);
  }, [pages, currentPage]);

  // Páginas adjacentes para pré-carregamento imediato no cache da imagem
  const adjacentPages = useMemo(() => {
    const adj: PDFPage[] = [];
    if (currentPage > 1) {
      const prev = pages.find((p) => p.pageNumber === currentPage - 1);
      if (prev) adj.push(prev);
    }
    if (currentPage < totalPages) {
      const next = pages.find((p) => p.pageNumber === currentPage + 1);
      if (next) adj.push(next);
    }
    return adj;
  }, [pages, currentPage, totalPages]);

  return (
    <div
      role="region"
      aria-label={`Visualizador de Documento: ${title}`}
      className={cn(
        'group/doc relative flex flex-col select-none overflow-hidden w-full max-w-full',
        isFullscreen
          ? 'fixed inset-0 z-[9999] h-screen w-screen bg-inverse'
          : 'rounded-card border border-line-subtle bg-sunken',
        className
      )}
    >
      {/* ── BARRA DE FERRAMENTAS SUPERIOR (RESPONSIVA, COMPACTA NO MOBILE, ZERO QUEBRA) ── */}
      <header
        aria-label="Barra de Ferramentas do Documento"
        className="relative z-30 flex h-12 sm:h-14 shrink-0 flex-nowrap items-center justify-between gap-1 sm:gap-2 md:gap-3 border-b border-line-subtle bg-page/95 px-2 sm:px-3 md:px-4 backdrop-blur-md shadow-xs w-full max-w-full overflow-hidden"
      >
        {/* Bloco Esquerda: Badge, Título e Gaveta de Miniaturas */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          {/* Badge PDF: visível em telas largas (xl) ou em tela cheia para preservar espaço aos controles */}
          <span
            className={cn(
              'shrink-0 rounded-xs bg-action/10 px-2 py-0.5 font-mono text-[11px] font-bold tracking-wider text-action border border-action/20',
              isFullscreen ? 'inline-flex' : 'hidden xl:inline-flex'
            )}
          >
            PDF
          </span>
          {totalPages > 1 && (
            <button
              type="button"
              onClick={() => setShowThumbnails((prev) => !prev)}
              aria-label={showThumbnails ? 'Ocultar miniaturas' : 'Exibir miniaturas'}
              title={showThumbnails ? 'Ocultar miniaturas' : 'Exibir miniaturas de páginas'}
              className={cn(
                'flex h-8 sm:h-9 shrink-0 items-center justify-center gap-1.5 rounded-pill border px-2 sm:px-2.5 text-xs font-semibold transition-all shadow-2xs',
                showThumbnails
                  ? 'bg-action text-on-action border-action shadow-xs'
                  : 'border-line bg-raised text-ink hover:border-action hover:text-action'
              )}
            >
              <LayoutGrid size={15} strokeWidth={2} />
              <span className={isFullscreen ? 'inline' : 'hidden 2xl:inline'}>Miniaturas</span>
            </button>
          )}
          {title && isFullscreen && (
            <span
              className="truncate text-xs sm:text-sm font-semibold text-ink min-w-0 max-w-[200px] lg:max-w-[400px]"
              title={title}
            >
              {title}
            </span>
          )}
        </div>

        {/* Bloco Central: Grupo Segmentado de Paginação (Nunca quebra nem sobrepõe) */}
        <div className="flex shrink-0 items-center">
          <div className="inline-flex h-8 sm:h-9 items-center rounded-pill border border-line bg-raised shadow-2xs divide-x divide-line overflow-hidden">
            <button
              type="button"
              onClick={handlePrev}
              disabled={currentPage <= 1}
              aria-label="Página anterior (← ou PageUp)"
              title="Página anterior (←)"
              className="flex h-full w-7 sm:w-9 items-center justify-center text-ink transition-colors hover:bg-page hover:text-action disabled:pointer-events-none disabled:opacity-30"
            >
              <ChevronLeft size={16} strokeWidth={2.2} />
            </button>

            <div className="flex h-full items-center justify-center px-2 sm:px-3.5">
              {isEditingPage ? (
                <input
                  ref={pageInputRef}
                  type="number"
                  min={1}
                  max={totalPages}
                  value={pageInputValue}
                  onChange={(e) => setPageInputValue(e.target.value)}
                  onBlur={commitPageInput}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitPageInput();
                    if (e.key === 'Escape') setIsEditingPage(false);
                  }}
                  className="w-10 sm:w-12 bg-transparent text-center font-mono text-xs sm:text-sm font-bold text-ink outline-none"
                  aria-label="Digitar número da página"
                />
              ) : (
                <button
                  type="button"
                  onClick={startEditingPage}
                  title="Clique para digitar o número da página"
                  className="flex items-baseline gap-1 font-mono text-xs sm:text-sm font-semibold text-ink hover:text-action transition-colors whitespace-nowrap"
                >
                  <span className="hidden sm:inline">Pág.</span>
                  <span className="font-bold text-action tabular-nums">{currentPage}</span>
                  <span className="text-ink-muted text-xs">/</span>
                  <span className="text-ink-muted tabular-nums">{totalPages}</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleNext}
              disabled={currentPage >= totalPages}
              aria-label="Próxima página (→ ou PageDown)"
              title="Próxima página (→)"
              className="flex h-full w-7 sm:w-9 items-center justify-center text-ink transition-colors hover:bg-page hover:text-action disabled:pointer-events-none disabled:opacity-30"
            >
              <ChevronRight size={16} strokeWidth={2.2} />
            </button>
          </div>
        </div>

        {/* Bloco Direita: Zoom Segmentado (desktop/tablet), Download e Tela Cheia (Linha Única) */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5 md:gap-2">
          {/* Zoom Segmentado (apenas telas >= sm para não quebrar a barra no mobile) */}
          <div className="hidden sm:inline-flex h-9 items-center rounded-pill border border-line bg-raised shadow-2xs divide-x divide-line overflow-hidden">
            <button
              type="button"
              onClick={zoomOut}
              disabled={scale <= 0.6}
              aria-label="Diminuir zoom (-)"
              title="Diminuir zoom (-)"
              className="flex h-full w-7 sm:w-8 items-center justify-center text-ink transition-colors hover:bg-page hover:text-action disabled:pointer-events-none disabled:opacity-30"
            >
              <ZoomOut size={14} strokeWidth={2} />
            </button>

            <button
              type="button"
              onClick={resetZoom}
              aria-label="Redefinir zoom para 100%"
              title="Redefinir zoom para 100% (0)"
              className="flex h-full items-center justify-center px-2 sm:px-2.5 font-mono text-xs font-bold tabular-nums text-ink transition-colors hover:bg-page hover:text-action"
            >
              {Math.round(scale * 100)}%
            </button>

            <button
              type="button"
              onClick={zoomIn}
              disabled={scale >= 3.0}
              aria-label="Aumentar zoom (+)"
              title="Aumentar zoom (+)"
              className="flex h-full w-7 sm:w-8 items-center justify-center text-ink transition-colors hover:bg-page hover:text-action disabled:pointer-events-none disabled:opacity-30"
            >
              <ZoomIn size={14} strokeWidth={2} />
            </button>
          </div>

          {downloadUrl && (
            <a
              href={downloadUrl}
              target="_blank"
              rel="noreferrer"
              download
              aria-label="Baixar documento original"
              title="Baixar documento PDF original"
              className="flex size-8 sm:size-9 items-center justify-center rounded-pill border border-line bg-raised text-ink transition-all hover:border-action hover:text-action shadow-2xs"
            >
              <Download size={14} strokeWidth={2} />
            </a>
          )}

          <button
            type="button"
            onClick={() => setIsFullscreen((prev) => !prev)}
            aria-label={isFullscreen ? 'Sair da tela cheia (Esc)' : 'Expandir para tela cheia (F)'}
            title={isFullscreen ? 'Sair da tela cheia (F)' : 'Tela cheia (F)'}
            className="flex size-8 sm:size-9 items-center justify-center rounded-pill border border-line bg-raised text-ink transition-all hover:border-action hover:text-action shadow-2xs"
          >
            {isFullscreen ? <Minimize2 size={14} strokeWidth={2} /> : <Maximize2 size={14} strokeWidth={2} />}
          </button>
        </div>
      </header>

      {/* ── ÁREA DE LEITURA (SCROLL Y COMPLETO E CENTRAGEM INTELIGENTE COM MARGIN-AUTO) ── */}
      <div
        ref={viewerAreaRef}
        className={cn(
          'relative flex-1 overflow-y-auto overflow-x-hidden p-2 sm:p-4 md:p-6 bg-sunken/40 scrollbar-thin [scrollbar-gutter:stable]',
          isFullscreen
            ? 'h-[calc(100vh-112px)] min-h-0'
            : 'h-[75vh] sm:h-[calc(100vh-180px)] min-h-[580px] sm:min-h-[700px] lg:min-h-[820px] max-h-[1100px]'
        )}
      >
        <div className="flex min-h-full min-w-full">
          {/* Exibição sincronizada sub-pixel: Canvas + TextLayer nativo */}
          {pdfDocument ? (
            <div className="my-auto mx-auto shrink-0 py-2">
              <PDFPageCanvas
                key={`pdf-canvas-p${currentPage}`}
                pdfDocument={pdfDocument}
                pageNumber={currentPage}
                pageWidth={activePage?.width}
                pageHeight={activePage?.height}
                maxWidth={viewerDims.width}
                maxHeight={viewerDims.height}
                zoom={scale}
                placeholderUrl={activePage?.dataUrl}
              />
            </div>
          ) : activePage ? (
            /* Fallback para coleções de imagens puras (sem PDF binário) */
            <div
              className="my-auto mx-auto shrink-0 py-2"
              style={{
                transform: scale !== 1 ? `scale(${scale})` : undefined,
                transformOrigin: 'center center',
              }}
            >
              <div
                className="relative overflow-hidden rounded-xs border border-line bg-page shadow-2xl"
                style={{
                  aspectRatio:
                    activePage.width && activePage.height
                      ? `${activePage.width} / ${activePage.height}`
                      : '1 / 1.414',
                  maxHeight: isFullscreen ? 'calc(100vh - 140px)' : '720px',
                  maxWidth: 'calc(100vw - 48px)',
                }}
              >
                <img
                  src={activePage.dataUrl}
                  alt={`${title} - Página ${activePage.pageNumber}`}
                  className="block h-full w-full object-contain pointer-events-none"
                  style={{
                    maxHeight: isFullscreen ? 'calc(100vh - 140px)' : '720px',
                  }}
                />
                <div className="pointer-events-none absolute bottom-3 right-3 rounded-md bg-black/60 px-2.5 py-1 font-mono text-xs font-bold text-white shadow-sm backdrop-blur-xs">
                  {activePage.pageNumber} / {totalPages}
                </div>
              </div>
            </div>
          ) : (
            /* Caso sem páginas renderizadas ainda e sem documento PDF carregado: folha A4 em tamanho final instantânea */
            <div className="my-auto mx-auto shrink-0 py-2">
              <div
                className="relative flex flex-col items-center justify-center gap-4 rounded-xs border border-line bg-white shadow-2xl p-8 text-center w-[620px] max-w-full aspect-[1/1.414]"
              >
                <Loader2 size={42} className="animate-spin text-action" />
                <p className="text-base font-semibold text-ink">Carregando documento...</p>
                <p className="text-sm text-ink-muted">Formatando página em alta definição vetorial</p>
              </div>
            </div>
          )}
        </div>

        {/* Pré-carregamento invisível das páginas adjacentes para transição instantânea */}
        <div className="pointer-events-none absolute -left-[9999px] -top-[9999px] opacity-0" aria-hidden="true">
          {adjacentPages.map((p) => (
            <img key={`preload-${p.pageNumber}`} src={p.dataUrl} alt="" />
          ))}
        </div>
      </div>

      {/* ── FITA DE MINIATURAS HORIZONTAL (DRAWER) ── */}
      {showThumbnails && totalPages > 1 && pages.length > 0 && (
        <aside
          ref={thumbnailStripRef}
          aria-label="Navegação rápida por miniaturas"
          className="relative z-20 flex shrink-0 items-center gap-3 overflow-x-auto border-t border-line bg-page/95 px-5 py-3 shadow-inner backdrop-blur-md no-scrollbar scrollbar-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden scroll-smooth touch-pan-x"
          style={{ maxHeight: 125 }}
        >
          {pages.map((p) => {
            const isActive = p.pageNumber === currentPage;
            return (
              <button
                key={p.pageNumber}
                ref={isActive ? activeThumbnailRef : null}
                type="button"
                onClick={() => goTo(p.pageNumber)}
                aria-label={`Ir para página ${p.pageNumber}`}
                className={cn(
                  'group/thumb relative flex shrink-0 flex-col items-center gap-1.5 rounded-md border p-1 transition-all',
                  isActive
                    ? 'border-action bg-action/10 ring-2 ring-action shadow-xs'
                    : 'border-line bg-raised hover:border-line-subtle'
                )}
                style={{ width: 72 }}
              >
                <div className="relative aspect-[1/1.414] w-full overflow-hidden rounded-xs bg-sunken">
                  <img
                    src={p.thumbUrl || p.dataUrl}
                    alt={`Miniatura Pág. ${p.pageNumber}`}
                    loading="lazy"
                    className="h-full w-full object-cover pointer-events-none"
                  />
                </div>
                <span className="font-mono text-xs font-bold text-ink">
                  {p.pageNumber}
                </span>
              </button>
            );
          })}
        </aside>
      )}

      {/* ── BARRA DE RODAPÉ COM ATALHOS, SLIDER E STATUS ── */}
      <footer
        aria-label="Atalhos e Status"
        className="relative z-10 flex flex-wrap items-center justify-between gap-2 sm:gap-3 border-t border-line-subtle bg-page/95 px-3 sm:px-5 py-2 sm:py-2.5 text-xs text-ink-muted backdrop-blur-md shadow-2xs w-full max-w-full overflow-hidden"
      >
        {/* Esquerda: Atalhos de Teclado */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          <FileText size={14} className="opacity-70 text-action shrink-0" />
          <span className="hidden sm:inline font-medium">
            Navegação: <kbd className="rounded-sm bg-raised px-1.5 py-0.5 font-mono text-xs font-semibold text-ink border border-line shadow-2xs">←</kbd>{' '}
            <kbd className="rounded-sm bg-raised px-1.5 py-0.5 font-mono text-xs font-semibold text-ink border border-line shadow-2xs">→</kbd> · Zoom:{' '}
            <kbd className="rounded-sm bg-raised px-1.5 py-0.5 font-mono text-xs font-semibold text-ink border border-line shadow-2xs">+</kbd>{' '}
            <kbd className="rounded-sm bg-raised px-1.5 py-0.5 font-mono text-xs font-semibold text-ink border border-line shadow-2xs">-</kbd> · Tela Cheia:{' '}
            <kbd className="rounded-sm bg-raised px-1.5 py-0.5 font-mono text-xs font-semibold text-ink border border-line shadow-2xs">F</kbd>
          </span>
          <span className="sm:hidden font-semibold text-[11px]">Pág. {currentPage} de {totalPages}</span>
        </div>

        {/* Centro: Slider de Navegação Rápida */}
        {totalPages > 1 && (
          <div className="hidden md:flex items-center gap-2.5">
            <span className="font-mono text-xs text-ink-muted font-medium">1</span>
            <input
              type="range"
              min={1}
              max={totalPages}
              value={currentPage}
              onChange={(e) => goTo(Number(e.target.value))}
              aria-label="Controle deslizante de páginas"
              className="h-1.5 w-32 lg:w-48 cursor-pointer accent-action"
            />
            <span className="font-mono text-xs text-ink-muted font-medium">{totalPages}</span>
          </div>
        )}

        {/* Direita: Status de OCR ou Carregamento */}
        <div className="flex items-center gap-2 font-semibold">
          {isLoading && expectedTotal > pages.length ? (
            <div className="flex items-center gap-1.5 text-action text-xs">
              <Loader2 size={13} className="animate-spin" />
              <span>Carregando ({pages.length}/{expectedTotal})...</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 rounded-pill bg-raised px-2.5 py-0.5 font-mono text-[11px] font-medium text-ink-muted border border-line shadow-2xs">
              <CheckCircle2 size={12} className="text-action" />
              <span>OCR Ativo</span>
            </div>
          )}
        </div>
      </footer>
    </div>
  );
}
