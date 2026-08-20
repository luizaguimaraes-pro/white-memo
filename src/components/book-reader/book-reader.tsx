/* eslint-disable @next/next/no-img-element */
'use client';

import React, {
  useState,
  useEffect,
  useCallback,
  useLayoutEffect,
  useRef,
} from 'react';
import { PDFToImages, type PDFPage } from './pdf-to-images';
import { cn } from '@/lib/utils';
import { BookReaderToolbar } from './book-reader-toolbar';
import { playPaperSound } from './sound';
import Image from 'next/image';
import {
  ChevronLeft,
  ChevronRight,
  X,
  Search,
  BookOpen,
} from 'lucide-react';

export interface BookReaderProps {
  pdfUrl?: string | null;
  initialPages?: PDFPage[];
  title?: string;
  className?: string;
  defaultZoom?: number;
  downloadUrl?: string | null;
  onPageChange?: (page: number) => void;
  onClose?: () => void;
}

// ── Page Image Component ──────────────────────────────────────────────────
const PageImg = React.memo(
  function PageImg({
    page,
    priority = false,
  }: {
    page?: PDFPage;
    priority?: boolean;
  }) {
    const isBlobUrl = page?.dataUrl?.startsWith('blob:');
    const lastValidUrlRef = useRef<string | null>(null);

    if (page?.dataUrl) {
      lastValidUrlRef.current = page.dataUrl;
    }

    const currentUrl = page?.dataUrl || lastValidUrlRef.current;

    if (!currentUrl) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-neutral-900 text-neutral-400 select-none">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-action/30 border-t-action" />
        </div>
      );
    }

    if (isBlobUrl) {
      return (
        <img
          src={currentUrl}
          alt={`Página ${page?.pageNumber || ''}`}
          className="h-full w-full object-contain pointer-events-none select-none"
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          draggable={false}
        />
      );
    }

    return (
      <Image
        src={currentUrl}
        alt={`Página ${page?.pageNumber || ''}`}
        fill
        className="object-contain pointer-events-none select-none"
        priority={priority}
        sizes="(max-width: 768px) 100vw, 50vw"
        unoptimized
      />
    );
  },
  (prev, next) =>
    prev.page?.pageNumber === next.page?.pageNumber &&
    prev.page?.dataUrl === next.page?.dataUrl &&
    prev.priority === next.priority
);

// ── Animated Leaf Component ───────────────────────────────────────────────
interface AnimatedLeafProps {
  leaf: {
    origin: 'right' | 'left';
    frontPage?: PDFPage;
    backPage?: PDFPage;
    fromSpread: number;
    toSpread: number;
  };
  durationMs: number;
}

function AnimatedLeaf({ leaf, durationMs }: AnimatedLeafProps) {
  const leafRef = useRef<HTMLDivElement>(null);
  const isForward = leaf.origin === 'right';

  useLayoutEffect(() => {
    const el = leafRef.current;
    if (!el) return;

    el.style.transition = 'none';
    el.style.transform = isForward ? 'rotateY(0deg)' : 'rotateY(-180deg)';
    void el.offsetHeight; // force reflow

    el.style.transition = `transform ${durationMs}ms cubic-bezier(0.25, 1, 0.5, 1)`;
    el.style.transform = isForward ? 'rotateY(-180deg)' : 'rotateY(0deg)';
  }, [isForward, durationMs]);

  const originStyle: React.CSSProperties = {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: '50%',
    left: isForward ? '50%' : 0,
    transformOrigin: isForward ? 'left center' : 'right center',
    transformStyle: 'preserve-3d',
    zIndex: 30,
    pointerEvents: 'none',
  };

  return (
    <div ref={leafRef} style={originStyle}>
      {/* Frente */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
          transform: 'rotateY(0deg)',
          background: '#fff',
          overflow: 'hidden',
        }}
      >
        <PageImg page={leaf.frontPage} priority />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: isForward
              ? 'linear-gradient(to right, rgba(0,0,0,0.18) 0%, transparent 25%)'
              : 'linear-gradient(to left, rgba(0,0,0,0.18) 0%, transparent 25%)',
            pointerEvents: 'none',
          }}
        />
      </div>

      {/* Verso */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
          transform: 'rotateY(180deg)',
          background: '#fff',
          overflow: 'hidden',
        }}
      >
        <PageImg page={leaf.backPage} priority />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: isForward
              ? 'linear-gradient(to left, rgba(0,0,0,0.18) 0%, transparent 25%)'
              : 'linear-gradient(to right, rgba(0,0,0,0.18) 0%, transparent 25%)',
            pointerEvents: 'none',
          }}
        />
      </div>
    </div>
  );
}

// ── Page Grid (Thumbnail Drawer) ───────────────────────────────────────────
interface PageGridProps {
  pages: PDFPage[];
  currentPage: number;
  isOpen: boolean;
  onClose: () => void;
  onSelectPage: (pageIndex: number) => void;
}

function PageGrid({
  pages,
  currentPage,
  isOpen,
  onClose,
  onSelectPage,
}: PageGridProps) {
  const [filter, setFilter] = useState('');

  if (!isOpen) return null;

  const filteredPages = pages.filter((p) =>
    filter ? String(p.pageNumber).includes(filter) : true
  );

  return (
    <div
      className="absolute inset-0 z-50 flex flex-col bg-black/90 p-4 text-white backdrop-blur-md transition-all sm:p-6"
      onClick={onClose}
    >
      <div
        className="flex w-full flex-1 flex-col overflow-hidden rounded-2xl border border-white/10 bg-neutral-900/95 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <BookOpen size={20} className="text-action" />
            <h3 className="font-semibold text-white">Todas as Páginas</h3>
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-neutral-400">
              {pages.length} páginas
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative flex items-center">
              <Search
                size={16}
                className="absolute left-3 text-neutral-400 pointer-events-none"
              />
              <input
                type="text"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Ir para pág..."
                className="w-32 rounded-full border border-white/10 bg-white/5 py-1.5 pl-8 pr-3 text-xs text-white placeholder-neutral-500 focus:border-action focus:outline-none sm:w-44"
              />
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-neutral-400 transition hover:bg-white/20 hover:text-white"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Grid List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
            {filteredPages.map((p, idx) => {
              const isSelected = p.pageNumber - 1 === currentPage;
              return (
                <button
                  key={p.pageNumber}
                  type="button"
                  onClick={() => {
                    onSelectPage(p.pageNumber - 1);
                    onClose();
                  }}
                  className={cn(
                    'group flex flex-col items-center gap-2 rounded-xl p-2 transition-all hover:scale-105',
                    isSelected
                      ? 'bg-action/20 ring-2 ring-action'
                      : 'hover:bg-white/5'
                  )}
                >
                  <div className="relative aspect-[1/1.414] w-full overflow-hidden rounded-lg border border-white/10 bg-neutral-800 shadow-md">
                    <img
                      src={p.thumbUrl || p.dataUrl}
                      alt={`Miniatura da página ${p.pageNumber}`}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>
                  <span
                    className={cn(
                      'text-xs font-semibold tabular-nums',
                      isSelected ? 'text-action' : 'text-neutral-400'
                    )}
                  >
                    Pág. {p.pageNumber}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main BookReader Component ─────────────────────────────────────────────
const TURN_MS = 650;

export function BookReader({
  pdfUrl,
  initialPages = [],
  title,
  className,
  defaultZoom = 1.0,
  downloadUrl,
  onPageChange,
  onClose,
}: BookReaderProps) {
  const [pages, setPages] = useState<PDFPage[]>(initialPages);
  const [totalPagesExpected, setTotalPagesExpected] = useState<number>(
    initialPages.length
  );
  const [isPdfDone, setIsPdfDone] = useState(false);
  const [currentSpread, setCurrentSpread] = useState<number>(0);
  const [isSinglePage, setIsSinglePage] = useState<boolean>(false);
  const [zoom, setZoom] = useState<number>(defaultZoom);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isGridOpen, setIsGridOpen] = useState<boolean>(false);

  // Animação de folheamento
  const [isTurning, setIsTurning] = useState(false);
  const [leaf, setLeaf] = useState<{
    origin: 'right' | 'left';
    frontPage?: PDFPage;
    backPage?: PDFPage;
    fromSpread: number;
    toSpread: number;
  } | null>(null);
  const [leafVisible, setLeafVisible] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const turnTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const onPageChangeRef = useRef(onPageChange);
  onPageChangeRef.current = onPageChange;

  useEffect(() => {
    return () => {
      if (turnTimeoutRef.current) clearTimeout(turnTimeoutRef.current);
    };
  }, []);

  const handleTotalPages = useCallback((t: number) => {
    setTotalPagesExpected(t);
  }, []);

  const handlePagesReady = useCallback((p: PDFPage[], done: boolean) => {
    setPages(p);
    if (done) {
      setTotalPagesExpected(p.length);
      setIsPdfDone(true);
    }
  }, []);

  // Sync initialPages (only if we don't have pages yet)
  useEffect(() => {
    if (initialPages.length > 0 && pages.length === 0) {
      setPages(initialPages);
      setTotalPagesExpected(initialPages.length);
    }
  }, [initialPages, pages.length]);

  // Responsive: single page on narrow screens
  useEffect(() => {
    const checkViewport = () => {
      setIsSinglePage(window.innerWidth < 768);
    };
    checkViewport();
    window.addEventListener('resize', checkViewport);
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  // Total de spreads
  const totalPages = Math.max(pages.length, totalPagesExpected);
  const totalSpreads = isSinglePage
    ? totalPages
    : Math.ceil((totalPages + 1) / 2);

  // Page mappings
  const getSpreadPages = useCallback(
    (spreadIndex: number) => {
      if (isSinglePage) {
        return {
          left: undefined,
          right: pages[spreadIndex],
          pageNumLeft: undefined,
          pageNumRight: spreadIndex + 1,
        };
      }

      if (spreadIndex === 0) {
        // Capa
        return {
          left: undefined,
          right: pages[0],
          pageNumLeft: undefined,
          pageNumRight: 1,
        };
      }

      const leftIdx = spreadIndex * 2 - 1;
      const rightIdx = spreadIndex * 2;

      return {
        left: pages[leftIdx],
        right: pages[rightIdx],
        pageNumLeft: leftIdx + 1,
        pageNumRight: rightIdx < totalPages ? rightIdx + 1 : undefined,
      };
    },
    [pages, isSinglePage, totalPages]
  );

  // Handlers para virar página com animação 3D precisa
  const turnNext = useCallback(() => {
    if (isTurning || currentSpread >= totalSpreads - 1) return;

    playPaperSound();

    if (isSinglePage) {
      setCurrentSpread((prev) => prev + 1);
      return;
    }

    const nextSpread = currentSpread + 1;
    const currPages = getSpreadPages(currentSpread);
    const targetPages = getSpreadPages(nextSpread);

    // Front: right page of current spread, Back: left page of next spread
    setLeaf({
      origin: 'right',
      frontPage: currPages.right,
      backPage: targetPages.left,
      fromSpread: currentSpread,
      toSpread: nextSpread,
    });
    setLeafVisible(true);
    setIsTurning(true);

    if (turnTimeoutRef.current) clearTimeout(turnTimeoutRef.current);
    turnTimeoutRef.current = setTimeout(() => {
      setCurrentSpread(nextSpread);
      setIsTurning(false);
      setLeafVisible(false);
      setLeaf(null);
    }, TURN_MS);
  }, [isTurning, currentSpread, totalSpreads, isSinglePage, getSpreadPages]);

  const turnPrev = useCallback(() => {
    if (isTurning || currentSpread <= 0) return;

    playPaperSound();

    if (isSinglePage) {
      setCurrentSpread((prev) => prev - 1);
      return;
    }

    const prevSpread = currentSpread - 1;
    const currPages = getSpreadPages(currentSpread);
    const targetPages = getSpreadPages(prevSpread);

    // Front: right page of prev spread, Back: left page of current spread
    setLeaf({
      origin: 'left',
      frontPage: targetPages.right,
      backPage: currPages.left,
      fromSpread: currentSpread,
      toSpread: prevSpread,
    });
    setLeafVisible(true);
    setIsTurning(true);

    if (turnTimeoutRef.current) clearTimeout(turnTimeoutRef.current);
    turnTimeoutRef.current = setTimeout(() => {
      setCurrentSpread(prevSpread);
      setIsTurning(false);
      setLeafVisible(false);
      setLeaf(null);
    }, TURN_MS);
  }, [isTurning, currentSpread, isSinglePage, getSpreadPages]);

  // Jump to direct page
  const goToPage = useCallback(
    (pageIndex: number) => {
      if (isTurning) return;
      let targetSpread = pageIndex;
      if (!isSinglePage) {
        targetSpread = pageIndex === 0 ? 0 : Math.floor((pageIndex + 1) / 2);
      }
      targetSpread = Math.max(0, Math.min(targetSpread, totalSpreads - 1));
      setCurrentSpread(targetSpread);
    },
    [isTurning, isSinglePage, totalSpreads]
  );

  // Notificar página ativa
  useEffect(() => {
    let activePage = currentSpread;
    if (!isSinglePage && currentSpread > 0) {
      activePage = currentSpread * 2 - 1;
    }
    onPageChangeRef.current?.(activePage);
  }, [currentSpread, isSinglePage]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isGridOpen) {
        if (e.key === 'Escape') setIsGridOpen(false);
        return;
      }
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        turnNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        turnPrev();
      } else if (e.key === 'f' || e.key === 'F') {
        setIsFullscreen((prev) => !prev);
      } else if (e.key === 'g' || e.key === 'G') {
        setIsGridOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (isFullscreen) setIsFullscreen(false);
        else onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [turnNext, turnPrev, isGridOpen, isFullscreen, onClose]);

  // Current display page index for toolbar (0-based)
  const currentDisplayPageIndex = isSinglePage
    ? currentSpread
    : currentSpread === 0
    ? 0
    : currentSpread * 2 - 1;

  // Spreads for rendering
  const activeSpreadPages = getSpreadPages(currentSpread);

  // Se a capa está ativa em modo desktop, centralizamos
  const effectiveSpread = isTurning && leaf ? leaf.toSpread : currentSpread;
  const isCover = !isSinglePage && effectiveSpread === 0;
  const isBackCover =
    !isSinglePage &&
    effectiveSpread === totalSpreads - 1 &&
    !getSpreadPages(effectiveSpread).right;

  // Quando viramos a página, o fundo mostra as páginas estáticas correspondentes
  let layoutLeft = activeSpreadPages.left;
  let layoutRight = activeSpreadPages.right;

  if (isTurning && leaf) {
    const fromPages = getSpreadPages(leaf.fromSpread);
    const toPages = getSpreadPages(leaf.toSpread);

    if (leaf.origin === 'right') {
      layoutLeft = fromPages.left;
      layoutRight = toPages.right;
    } else {
      layoutLeft = toPages.left;
      layoutRight = fromPages.right;
    }
  }

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative flex w-full flex-col overflow-hidden bg-[#ded8cd] select-none',
        isFullscreen
          ? 'fixed inset-0 z-50 h-screen w-screen'
          : 'h-[620px] min-h-[500px] w-full rounded-2xl border border-[#cfc6b6] shadow-2xl sm:h-[720px]',
        className
      )}
      style={{
        background:
          'radial-gradient(ellipse at center, #f4efe6 0%, #e8e0d2 50%, #ded5c5 100%)',
      }}
    >
      {/* ── Background PDF Converter (Worker) ── */}
      {pdfUrl && !isPdfDone && (
        <div
          className={
            pages.length === 0
              ? 'absolute inset-0 z-40'
              : 'pointer-events-none absolute -left-[9999px] top-0 h-0 w-0 overflow-hidden'
          }
          aria-hidden={pages.length > 0}
        >
          <PDFToImages
            url={pdfUrl}
            onTotalPages={handleTotalPages}
            onPagesReady={handlePagesReady}
          />
        </div>
      )}

      {/* ── Main Book Stage (Center Canvas) ── */}
      <div
        className="relative flex flex-1 items-center justify-center p-6 sm:p-12 md:p-14"
        style={{ perspective: '2400px' }}
      >
        {/* Prev Arrow Floating Button */}
        <button
          type="button"
          onClick={turnPrev}
          disabled={currentSpread <= 0 || isTurning}
          className="absolute left-3 z-30 flex h-10 w-10 items-center justify-center rounded-full bg-white/85 text-neutral-800 shadow-xl ring-1 ring-black/10 backdrop-blur-md transition-all hover:scale-110 hover:bg-white hover:text-black disabled:pointer-events-none disabled:opacity-0 sm:left-6 sm:h-12 sm:w-12"
          aria-label="Página anterior"
        >
          <ChevronLeft size={24} strokeWidth={2.5} />
        </button>

        {/* Next Arrow Floating Button */}
        <button
          type="button"
          onClick={turnNext}
          disabled={currentSpread >= totalSpreads - 1 || isTurning}
          className="absolute right-3 z-30 flex h-10 w-10 items-center justify-center rounded-full bg-white/85 text-neutral-800 shadow-xl ring-1 ring-black/10 backdrop-blur-md transition-all hover:scale-110 hover:bg-white hover:text-black disabled:pointer-events-none disabled:opacity-0 sm:right-6 sm:h-12 sm:w-12"
          aria-label="Próxima página"
        >
          <ChevronRight size={24} strokeWidth={2.5} />
        </button>

        {/* ── 3D Book Layout Container ── */}
        <div
          className="relative flex h-full max-h-[82%] w-full max-w-[1100px] items-center justify-center transition-transform duration-300"
          style={{
            transform: `scale(${zoom})`,
          }}
        >
          <div
            className={cn(
              'relative flex aspect-[1/1.414] h-full items-center justify-center transition-transform duration-500',
              !isSinglePage && 'aspect-[2/1.414]',
              isCover && 'translate-x-[-25%]',
              isBackCover && 'translate-x-[25%]'
            )}
            style={{
              filter:
                'drop-shadow(0 20px 30px rgba(50,40,30,0.22)) drop-shadow(0 6px 12px rgba(50,40,30,0.12))',
              transformStyle: 'preserve-3d',
            }}
          >
            {/* Lado Esquerdo */}
            {!isSinglePage && (
              <div
                className={cn(
                  'relative h-full w-1/2 overflow-hidden rounded-l-md border-y border-l border-neutral-300/80 bg-white transition-opacity',
                  isCover && 'opacity-0 pointer-events-none'
                )}
                onClick={turnPrev}
              >
                {layoutLeft ? (
                  <PageImg page={layoutLeft} priority />
                ) : (
                  <div className="h-full w-full bg-[#f8f6f0]" />
                )}
                {/* Sombra da Lombada Interna */}
                <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-black/25 to-transparent" />
              </div>
            )}

            {/* Lado Direito */}
            <div
              className={cn(
                'relative h-full overflow-hidden border-y border-r border-neutral-300/80 bg-white transition-opacity',
                isSinglePage ? 'w-full rounded-md border-l' : 'w-1/2 rounded-r-md',
                isBackCover && 'opacity-0 pointer-events-none'
              )}
              onClick={turnNext}
            >
              {layoutRight ? (
                <PageImg page={layoutRight} priority />
              ) : (
                <div className="h-full w-full bg-[#f8f6f0]" />
              )}
              {/* Sombra da Lombada Interna (apenas double page) */}
              {!isSinglePage && (
                <div className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-black/25 to-transparent" />
              )}
            </div>

            {/* ── Animated Leaf (Folha Virando em 3D) ── */}
            {leafVisible && leaf && (
              <AnimatedLeaf leaf={leaf} durationMs={TURN_MS} />
            )}
          </div>
        </div>
      </div>

      {/* ── Thumbnail Grid Overlay ── */}
      <PageGrid
        pages={pages}
        currentPage={currentDisplayPageIndex}
        isOpen={isGridOpen}
        onClose={() => setIsGridOpen(false)}
        onSelectPage={goToPage}
      />

      {/* ── Bottom Reader Toolbar ── */}
      <BookReaderToolbar
        currentPage={currentDisplayPageIndex}
        totalPages={totalPages}
        loadedPages={pages.length}
        isFullscreen={isFullscreen}
        isGridOpen={isGridOpen}
        zoom={zoom}
        onPrev={turnPrev}
        onNext={turnNext}
        onSeek={goToPage}
        onToggleFullscreen={() => setIsFullscreen((prev) => !prev)}
        onToggleGrid={() => setIsGridOpen((prev) => !prev)}
        onZoomIn={() => setZoom((z) => Math.min(1.6, Number((z + 0.1).toFixed(1))))}
        onZoomOut={() => setZoom((z) => Math.max(0.6, Number((z - 0.1).toFixed(1))))}
        downloadUrl={downloadUrl ?? pdfUrl}
        title={title}
      />
    </div>
  );
}
