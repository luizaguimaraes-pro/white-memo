/* eslint-disable @next/next/no-img-element */
'use client';

import React, {
  useState,
  useEffect,
  useCallback,
  useLayoutEffect,
  useRef,
  useMemo,
} from 'react';
import dynamic from 'next/dynamic';
import type { PDFPage } from './pdf-to-images';
import { cn } from '@/lib/utils';
import { BookReaderToolbar } from './book-reader-toolbar';
import { playPaperSound } from './sound';
import { LuX as X, LuFileText as FileText } from 'react-icons/lu';
import { MediaType } from '@/generated/prisma';
import { BookLayoutMode, LeafDirection, GridDensity, PageSide } from './types';

const PDFToImages = dynamic(
  () => import('./pdf-to-images').then((m) => ({ default: m.PDFToImages })),
  { ssr: false },
);

// ─────────────────────────────────────────────────────────────────────────────
// BookPage — formato normalizado de página editorial
// ─────────────────────────────────────────────────────────────────────────────
interface BookPage {
  readonly id: string;
  readonly src: string;
  readonly thumbSrc?: string;
  readonly alt?: string;
  readonly width?: number;
  readonly height?: number;
}

interface LeafState {
  readonly id: number;
  readonly frontSrc?: string;
  readonly backSrc?: string;
  readonly direction: LeafDirection;
  readonly targetSpread: number;
  readonly isCoverTransition?: boolean;
}

export interface BookReaderProps {
  readonly pdfUrl?: string | null;
  readonly initialPages?: PDFPage[];
  readonly title?: string;
  readonly className?: string;
  readonly defaultZoom?: number;
  readonly defaultLayoutMode?: BookLayoutMode;
  readonly mediaType?: MediaType;
  readonly downloadUrl?: string | null;
  readonly initialPage?: number;
  readonly onPageChange?: (page: number) => void;
  readonly onClose?: () => void;
}

const TURN_MS = 650;
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3.0;
const ZOOM_STEP = 0.25;
const DOUBLE_CLICK_ZOOM = 2.0;

// ─────────────────────────────────────────────────────────────────────────────
// PageSkeleton — placeholder editorial elegante com tokens semânticos anti-flicker
// ─────────────────────────────────────────────────────────────────────────────
interface PageSkeletonProps {
  readonly pageNumber?: number;
  readonly side?: PageSide;
}

function PageSkeleton({ pageNumber }: PageSkeletonProps): React.JSX.Element {
  return (
    <div
      className={cn(
        'relative flex h-full w-full select-none flex-col items-center justify-center p-8 bg-surface-raised overflow-hidden border-0',
      )}
    >
      {/* Shimmer pulse effect */}
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-line-subtle/15 to-transparent animate-pulse" />

      {/* Simulated page header */}
      <div className="absolute top-6 flex w-full justify-between px-8 text-2xs font-mono text-ink-muted/40">
        <span className="h-2 w-16 rounded-xs bg-line-subtle/30" />
        <span className="h-2 w-8 rounded-xs bg-line-subtle/30" />
      </div>

      {/* Central loading indicator */}
      <div className="relative z-10 flex flex-col items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-line-subtle/25 text-action animate-pulse">
          <FileText size={22} className="opacity-80" />
        </div>
        {pageNumber && (
          <span className="rounded-pill bg-line-subtle/40 px-2.5 py-0.5 font-mono text-xs font-semibold text-ink-muted">
            Pág. {pageNumber}
          </span>
        )}
        <span className="text-2xs font-medium text-ink-muted/70">Carregando visualização…</span>
      </div>

      {/* Simulated content text lines */}
      <div className="absolute bottom-8 flex w-full flex-col gap-2.5 px-10 opacity-30">
        <div className="h-2 w-full rounded-xs bg-line-subtle/40" />
        <div className="h-2 w-5/6 rounded-xs bg-line-subtle/40" />
        <div className="h-2 w-4/6 rounded-xs bg-line-subtle/40" />
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PageImg — React.memo com comparação por src e suporte a fallback de skeleton
// ─────────────────────────────────────────────────────────────────────────────
interface PageImgProps {
  readonly page: BookPage | null;
  readonly isMobile?: boolean;
  readonly isFullscreen?: boolean;
  readonly side?: PageSide | 'left' | 'right';
  readonly expectedPageNumber?: number;
}

const PageImg = React.memo(
  function PageImg({ page, isMobile, isFullscreen, side, expectedPageNumber }: PageImgProps): React.JSX.Element | null {
    if (!page) {
      if (!expectedPageNumber) return null;
      return <PageSkeleton pageNumber={expectedPageNumber} side={side} />;
    }

    const objectPosition =
      side === PageSide.LEFT
        ? 'right center'
        : side === PageSide.RIGHT
          ? 'left center'
          : 'center center';

    const isSpreadMode = side === PageSide.LEFT || side === PageSide.RIGHT;
    const objectFitStyle = isSpreadMode ? 'cover' : 'contain';

    return (
      <img
        src={page.src}
        alt={page.alt ?? (expectedPageNumber ? `Página ${expectedPageNumber}` : '')}
        className={cn(
          'h-full w-full block m-0 p-0 border-0',
          isSpreadMode ? 'object-cover' : 'object-contain',
          side === PageSide.LEFT && 'object-right',
          side === PageSide.RIGHT && 'object-left',
        )}
        style={{
          objectFit: objectFitStyle,
          objectPosition,
          imageRendering: 'high-quality' as React.CSSProperties['imageRendering'],
          WebkitFontSmoothing: 'antialiased',
        }}
        draggable={false}
      />
    );
  },
  (prev, next) =>
    prev.page?.src === next.page?.src &&
    prev.isMobile === next.isMobile &&
    prev.isFullscreen === next.isFullscreen &&
    prev.side === next.side &&
    prev.expectedPageNumber === next.expectedPageNumber,
);

// ─────────────────────────────────────────────────────────────────────────────
// AnimatedLeaf — card 3D com rotação Web Animations API
// ─────────────────────────────────────────────────────────────────────────────
interface AnimatedLeafProps {
  readonly direction: LeafDirection | 'forward' | 'backward';
  readonly frontSrc?: string;
  readonly backSrc?: string;
  readonly durationMs?: number;
  readonly isCoverTransition?: boolean;
}

function AnimatedLeaf({
  direction,
  frontSrc,
  backSrc,
  durationMs = TURN_MS,
  isCoverTransition = false,
}: AnimatedLeafProps): React.JSX.Element {
  const ref = useRef<HTMLDivElement>(null);
  const isForward = direction === LeafDirection.FORWARD;

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const easing = 'cubic-bezier(0.645, 0.045, 0.355, 1.000)';

    // Web Animations API: execução nativa no compositor da GPU sem race conditions
    if (typeof el.animate === 'function') {
      const keyframes = isForward
        ? [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(-180deg)' }]
        : [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(180deg)' }];

      const anim = el.animate(keyframes, {
        duration: durationMs,
        easing,
        fill: 'forwards',
      });

      return () => {
        anim.cancel();
      };
    } else {
      // Fallback para testes em jsdom
      el.style.transform = isForward ? 'rotateY(-180deg)' : 'rotateY(180deg)';
    }
  }, [isForward, durationMs]);

  const faceStyle: React.CSSProperties = {
    backfaceVisibility: 'hidden',
    WebkitBackfaceVisibility: 'hidden',
    position: 'absolute',
    inset: 0,
    overflow: 'hidden',
    background: 'var(--t-surface-raised, white)',
  };

  const frontObjectPos = isCoverTransition
    ? 'object-center'
    : isForward
      ? 'object-left'
      : 'object-right';

  const backObjectPos = isCoverTransition
    ? 'object-center'
    : isForward
      ? 'object-right'
      : 'object-left';

  return (
    <div
      ref={ref}
      style={{
        width: '100%',
        height: '100%',
        transformStyle: 'preserve-3d',
        WebkitTransformStyle: 'preserve-3d',
        transformOrigin: isForward ? 'left center' : 'right center',
        WebkitTransformOrigin: isForward ? 'left center' : 'right center',
        transform: 'rotateY(0deg)',
      }}
    >
      {/* Frente */}
      <div
        style={{
          ...faceStyle,
          borderRadius: isForward ? '0 2px 2px 0' : '2px 0 0 2px',
        }}
      >
        {frontSrc ? (
          <img
            src={frontSrc}
            alt=""
            className={cn(
              'h-full w-full block m-0 p-0 border-0 object-cover pointer-events-none select-none',
              frontObjectPos,
            )}
            style={{
              objectFit: 'cover',
              objectPosition: isCoverTransition
                ? 'center center'
                : isForward
                  ? 'left center'
                  : 'right center',
              imageRendering: 'high-quality' as React.CSSProperties['imageRendering'],
              WebkitFontSmoothing: 'antialiased',
            }}
            draggable={false}
          />
        ) : (
          <div className="h-full w-full bg-raised flex items-center justify-center border border-line-subtle" />
        )}
      </div>

      {/* Verso */}
      <div
        style={{
          ...faceStyle,
          transform: 'rotateY(180deg)',
          borderRadius: isForward ? '2px 0 0 2px' : '0 2px 2px 0',
        }}
      >
        {backSrc ? (
          <img
            src={backSrc}
            alt=""
            className={cn(
              'h-full w-full block m-0 p-0 border-0 object-cover pointer-events-none select-none',
              backObjectPos,
            )}
            style={{
              objectFit: 'cover',
              objectPosition: isCoverTransition
                ? 'center center'
                : isForward
                  ? 'right center'
                  : 'left center',
              imageRendering: 'high-quality' as React.CSSProperties['imageRendering'],
              WebkitFontSmoothing: 'antialiased',
            }}
            draggable={false}
          />
        ) : (
          <div className="h-full w-full bg-raised flex items-center justify-center border border-line-subtle" />
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PageGrid — sobreposição de miniaturas do acervo
// ─────────────────────────────────────────────────────────────────────────────
interface PageGridProps {
  readonly pages: readonly BookPage[];
  readonly totalExpected?: number;
  readonly pageMap: Map<number, BookPage>;
  readonly currentPage: number;
  readonly onSelect: (idx: number) => void;
  readonly onClose: () => void;
}

function PageGrid({
  pages,
  totalExpected,
  pageMap,
  currentPage,
  onSelect,
  onClose,
}: PageGridProps): React.JSX.Element {
  const [gridDensity, setGridDensity] = useState<GridDensity>(GridDensity.MEDIUM);
  const [jumpPage, setJumpPage] = useState('');
  const activeRef = useRef<HTMLButtonElement>(null);

  const totalCount = Math.max(totalExpected || 0, pages.length);

  useEffect(() => {
    const t = setTimeout(() => {
      activeRef.current?.scrollIntoView({ block: 'center', inline: 'center' });
    }, 80);
    return () => clearTimeout(t);
  }, []);

  const handleJump = (e: React.SyntheticEvent): void => {
    e.preventDefault();
    const pageNum = parseInt(jumpPage, 10);
    if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= totalCount) {
      onSelect(pageNum - 1);
      onClose();
    }
  };

  return (
    <div className="absolute inset-0 z-40 flex flex-col overflow-hidden bg-neutral-950/95 text-on-inverse backdrop-blur-xl">
      {/* Header com controles de densidade, salto rápido e contagem */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-line-subtle/30 px-5 py-3">
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-on-inverse/90">
            Todas as páginas — {totalCount} no total
          </span>

          {/* Salto Rápido de Página */}
          {totalCount > 8 && (
            <form onSubmit={handleJump} className="hidden sm:flex items-center gap-1.5 ml-2">
              <span className="text-2xs text-on-inverse/60 font-medium">Ir para:</span>
              <input
                type="number"
                min={1}
                max={totalCount}
                value={jumpPage}
                onChange={(e) => setJumpPage(e.target.value)}
                placeholder={`${currentPage + 1}`}
                className="w-16 rounded-md border border-line-subtle/40 bg-raised/10 px-2 py-0.5 text-center text-xs font-mono text-on-inverse placeholder:text-on-inverse/40 focus:border-action focus:outline-hidden"
              />
              <button
                type="submit"
                className="rounded-md bg-action/80 hover:bg-action px-2 py-0.5 text-2xs font-semibold text-on-action transition"
              >
                Ir
              </button>
            </form>
          )}
        </div>

        <div className="flex items-center gap-3">
          {/* Seletor de Densidade / Tamanho das Miniaturas */}
          <div className="flex items-center gap-0.5 rounded-lg border border-line-subtle/30 bg-raised/10 p-0.5" role="group" aria-label="Tamanho das miniaturas">
            <button
              type="button"
              onClick={() => setGridDensity(GridDensity.COMPACT)}
              className={cn(
                'rounded-md px-2.5 py-1 text-xs font-medium transition-all',
                gridDensity === GridDensity.COMPACT
                  ? 'bg-action text-on-action shadow-xs'
                  : 'text-on-inverse/70 hover:text-on-inverse hover:bg-raised/10',
              )}
              title="Miniaturas compactas (mais páginas por tela)"
            >
              Compacto
            </button>
            <button
              type="button"
              onClick={() => setGridDensity(GridDensity.MEDIUM)}
              className={cn(
                'rounded-md px-2.5 py-1 text-xs font-medium transition-all',
                gridDensity === GridDensity.MEDIUM
                  ? 'bg-action text-on-action shadow-xs'
                  : 'text-on-inverse/70 hover:text-on-inverse hover:bg-raised/10',
              )}
              title="Miniaturas médias (equilíbrio ideal)"
            >
              Médio
            </button>
            <button
              type="button"
              onClick={() => setGridDensity(GridDensity.LARGE)}
              className={cn(
                'rounded-md px-2.5 py-1 text-xs font-medium transition-all',
                gridDensity === GridDensity.LARGE
                  ? 'bg-action text-on-action shadow-xs'
                  : 'text-on-inverse/70 hover:text-on-inverse hover:bg-raised/10',
              )}
              title="Miniaturas em alta resolução HD (legibilidade máxima)"
            >
              Grande HD
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-raised/10 text-on-inverse/70 transition hover:bg-raised/20 hover:text-on-inverse"
            title="Fechar"
            aria-label="Fechar grade"
          >
            <X size={16} strokeWidth={2} />
          </button>
        </div>
      </div>

      {/* Grid com tamanho e resolução responsivos */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div
          className={cn(
            'grid gap-3 sm:gap-4',
            gridDensity === GridDensity.COMPACT && 'grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10',
            gridDensity === GridDensity.MEDIUM && 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8',
            gridDensity === GridDensity.LARGE && 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4',
          )}
        >
          {Array.from({ length: totalCount }, (_, idx) => {
            const pageNum = idx + 1;
            const page = pageMap.get(pageNum);
            const isCurrent = idx === currentPage;
            const imgSrc = page
              ? gridDensity === GridDensity.LARGE
                ? (page.src || page.thumbSrc)
                : (page.thumbSrc || page.src)
              : null;

            return (
              <button
                key={`grid-page-${pageNum}`}
                ref={isCurrent ? activeRef : null}
                type="button"
                onClick={() => {
                  onSelect(idx);
                  onClose();
                }}
                className={cn(
                  'group relative flex flex-col items-center justify-center overflow-hidden rounded-md border-2 bg-raised shadow-md transition-all duration-200 hover:scale-[1.03] hover:shadow-2xl active:scale-95',
                  isCurrent
                    ? 'border-action ring-2 ring-action/60 shadow-lg'
                    : 'border-line-subtle/30 hover:border-action/80',
                )}
                title={`Ir para página ${pageNum}`}
              >
                <div className="relative w-full aspect-[1/1.414] overflow-hidden bg-white flex items-center justify-center">
                  {imgSrc ? (
                    <img
                      src={imgSrc}
                      alt={page?.alt ?? `Página ${pageNum}`}
                      className="h-full w-full object-contain pointer-events-none select-none transition-transform duration-200 group-hover:scale-[1.01]"
                      style={{
                        imageRendering: 'high-quality' as React.CSSProperties['imageRendering'],
                        WebkitFontSmoothing: 'antialiased',
                      }}
                      loading="lazy"
                      draggable={false}
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 p-3 text-ink-muted bg-surface-raised animate-pulse">
                      <FileText size={18} className="opacity-60 text-action" />
                      <span className="text-[9px] font-mono font-medium opacity-70">Processando…</span>
                    </div>
                  )}
                </div>

                {/* Page number badge */}
                <div
                  className={cn(
                    'absolute bottom-1.5 left-1/2 -translate-x-1/2 rounded-full px-2 py-0.5 text-[10px] font-bold font-mono shadow-md backdrop-blur-sm transition-colors',
                    isCurrent
                      ? 'bg-action text-on-action ring-2 ring-action/50'
                      : 'bg-black/75 text-white group-hover:bg-action group-hover:text-on-action',
                  )}
                >
                  {pageNum}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// BookReader principal com suporte a spread duplo e animações 3D
// ─────────────────────────────────────────────────────────────────────────────
export function BookReader({
  pdfUrl,
  initialPages = [],
  title,
  className,
  defaultZoom = 1.0,
  defaultLayoutMode,
  mediaType,
  downloadUrl,
  initialPage,
  onPageChange,
  onClose,
}: BookReaderProps): React.JSX.Element {
  // ── Converte PDFPage[] → BookPage[] (estabilidade referencial) ──
  const [pages, setPages] = useState<BookPage[]>(() =>
    initialPages.map((p) => ({
      id: `pdf-p${p.pageNumber}`,
      src: p.dataUrl,
      thumbSrc: p.thumbUrl,
      alt: `Página ${p.pageNumber}`,
      width: p.width,
      height: p.height,
    })),
  );
  const [pdfAllDone, setPdfAllDone] = useState(!pdfUrl);
  const [pdfHasFirstPages, setPdfHasFirstPages] = useState(
    !pdfUrl || initialPages.length > 0,
  );

  // Total conhecido antes de renderizar (sem pular no slider)
  const [expectedTotal, setExpectedTotal] = useState(initialPages.length);

  // Sincroniza quando initialPages muda (streaming do media-viewer)
  const [prevInitialPages, setPrevInitialPages] = useState(initialPages);
  if (initialPages !== prevInitialPages) {
    setPrevInitialPages(initialPages);
    if (initialPages.length > 0) {
      setPages((prev) => {
        const prevMap = new Map(prev.map((p) => [p.id, p]));
        return initialPages.map((p) => {
          const id = `pdf-p${p.pageNumber}`;
          const existing = prevMap.get(id);
          if (existing && existing.src === p.dataUrl) return existing; // mesma ref
          return {
            id,
            src: p.dataUrl,
            thumbSrc: p.thumbUrl,
            alt: `Página ${p.pageNumber}`,
            width: p.width,
            height: p.height,
          };
        });
      });
      setPdfHasFirstPages(true);
      setExpectedTotal((prev) => Math.max(prev, initialPages.length));
    }
  }

  // Mapa indexado por número de página para lookup O(1) e suporte a páginas esparsas/prioritárias
  const pageMap = useMemo(() => {
    const map = new Map<number, BookPage>();
    for (const p of pages) {
      const match = p.id.match(/\d+$/);
      if (match) {
        map.set(parseInt(match[0], 10), p);
      }
    }
    return map;
  }, [pages]);

  const [isMobile, setIsMobile] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isGridOpen, setIsGridOpen] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });

  const [userLayoutChoice, setUserLayoutChoice] = useState<BookLayoutMode>(() => {
    if (defaultLayoutMode === BookLayoutMode.SINGLE) {
      return BookLayoutMode.SINGLE;
    }
    return BookLayoutMode.DOUBLE;
  });

  // Total real (esperado do PDF) vs carregado até agora
  const knownTotal = expectedTotal > 0 ? expectedTotal : pages.length;

  // ── Spreads (Capa, Miolo e Contracapa) ─────────────────────────────────
  const useSingleMode = isMobile || userLayoutChoice === BookLayoutMode.SINGLE;

  const totalSpreads = useSingleMode
    ? Math.max(knownTotal, 1)
    : knownTotal <= 1
      ? 1
      : Math.ceil(knownTotal / 2) + 1;

  const targetSpread = useMemo(() => {
    if (!initialPage || initialPage <= 1) return 0;
    const safePage = knownTotal > 0 ? Math.min(initialPage, knownTotal) : initialPage;
    if (safePage <= 1) return 0;
    if (defaultLayoutMode === BookLayoutMode.SINGLE) {
      const spread = safePage - 1;
      return totalSpreads > 0 ? Math.min(spread, totalSpreads - 1) : spread;
    }
    const spread = Math.floor(safePage / 2);
    return totalSpreads > 0 ? Math.min(spread, totalSpreads - 1) : spread;
  }, [initialPage, knownTotal, defaultLayoutMode, totalSpreads]);

  // Abre diretamente no targetSpread quando initialPage é fornecido (sem flash na capa)
  const [currentSpread, setCurrentSpread] = useState(() => {
    if (initialPage && initialPage > 1) {
      if (defaultLayoutMode === BookLayoutMode.SINGLE) return initialPage - 1;
      return Math.floor(initialPage / 2);
    }
    return 0;
  });

  // Proporção de aspecto natural calculada dinamicamente a partir das dimensões reais do documento
  const pageAspectRatio = useMemo(() => {
    const activePageNum = useSingleMode
      ? currentSpread + 1
      : currentSpread === 0
        ? 1
        : currentSpread * 2;
    const activeLeft = pageMap.get(activePageNum);
    const activeRight = !useSingleMode ? pageMap.get(activePageNum + 1) : undefined;
    const sample =
      (activeLeft?.width && activeLeft?.height ? activeLeft : undefined) ||
      (activeRight?.width && activeRight?.height ? activeRight : undefined) ||
      initialPages.find((p) => p.width && p.height) ||
      pages.find((p) => p.width && p.height);
    if (sample && sample.width && sample.height && sample.height > 0) {
      const ratio = sample.width / sample.height;
      if (ratio >= 0.4 && ratio <= 1.6) {
        return ratio;
      }
    }
    return 0.7071; // Proporção editorial padrão (1 / √2)
  }, [useSingleMode, currentSpread, pageMap, initialPages, pages]);

  const spreadAspectRatio = useMemo(() => {
    return (pageAspectRatio * 2).toFixed(4);
  }, [pageAspectRatio]);

  const singleAspectRatio = useMemo(() => {
    return pageAspectRatio.toFixed(4);
  }, [pageAspectRatio]);

  // Medição precisa do palco (Stage) para garantir que o livro nunca seja cortado vertical ou horizontalmente
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = (): void => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ width: rect.width, height: rect.height });
      }
    };
    update();
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => update());
      ro.observe(el);
    }
    window.addEventListener('resize', update);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [isFullscreen, isMobile, useSingleMode]);

  const fittedDoubleDims = useMemo(() => {
    if (stageSize.width <= 0 || stageSize.height <= 0) return null;
    const padX = isFullscreen ? 152 : Math.min(160, Math.max(96, stageSize.width * 0.14));
    const padY = isFullscreen ? 56 : 48;
    const availW = Math.max(200, stageSize.width - padX);
    const availH = Math.max(200, stageSize.height - padY);
    const ratio = pageAspectRatio * 2;
    let h = availH;
    let w = h * ratio;
    if (w > availW) {
      w = availW;
      h = w / ratio;
    }
    return {
      width: `${Math.floor(w)}px`,
      height: `${Math.floor(h)}px`,
    };
  }, [stageSize.width, stageSize.height, isFullscreen, pageAspectRatio]);

  const fittedSingleDims = useMemo(() => {
    if (stageSize.width <= 0 || stageSize.height <= 0) return null;
    const padX = isFullscreen
      ? stageSize.width < 640
        ? 24
        : 96
      : stageSize.width < 640
        ? 20
        : Math.min(112, Math.max(72, stageSize.width * 0.12));
    const padY = isFullscreen ? 36 : 32;
    const availW = Math.max(160, stageSize.width - padX);
    const availH = Math.max(180, stageSize.height - padY);
    const ratio = pageAspectRatio;
    let h = availH;
    let w = h * ratio;
    if (w > availW) {
      w = availW;
      h = w / ratio;
    }
    return {
      width: `${Math.floor(w)}px`,
      height: `${Math.floor(h)}px`,
    };
  }, [stageSize.width, stageSize.height, isFullscreen, pageAspectRatio]);

  const hasNavigatedToInitialRef = useRef(false);
  useEffect(() => {
    if (!initialPage || initialPage <= 1 || hasNavigatedToInitialRef.current) return;
    hasNavigatedToInitialRef.current = true;
    setCurrentSpread(targetSpread);
  }, [initialPage, targetSpread]);

  // Garante que currentSpread nunca aponte para um spread inexistente (ex: initialPage > total de páginas)
  if (totalSpreads > 0 && currentSpread >= totalSpreads) {
    setCurrentSpread(Math.max(0, totalSpreads - 1));
  }

  // Se initialPage foi solicitado além do total de páginas reais (ex: pág 204 num livro de 45 págs),
  // ajusta para o spread da última página do documento
  const [prevClampKey, setPrevClampKey] = useState('');
  const clampKey = `${knownTotal}:${initialPage ?? ''}:${useSingleMode}:${totalSpreads}`;
  if (clampKey !== prevClampKey) {
    setPrevClampKey(clampKey);
    if (knownTotal > 0 && initialPage && initialPage > knownTotal) {
      const lastSpread = useSingleMode
        ? knownTotal - 1
        : Math.floor(knownTotal / 2);
      setCurrentSpread(Math.min(lastSpread, Math.max(0, totalSpreads - 1)));
    }
  }

  // Zoom & Pan livre (permite dar zoom e arrastar para qualquer ponto do PDF)
  const [zoom, setZoom] = useState(defaultZoom);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const lastMousePosRef = useRef<{ clientX: number; clientY: number } | null>(null);

  // Animação
  const [leaf, setLeaf] = useState<LeafState | null>(null);
  const [leafVisible, setLeafVisible] = useState(false);

  const onPageChangeRef = useRef(onPageChange);
  useEffect(() => {
    onPageChangeRef.current = onPageChange;
  }, [onPageChange]);

  const turnTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    return () => {
      turnTimersRef.current.forEach(clearTimeout);
    };
  }, []);

  // ── Layout Responsivo ──────────────────────────────────────────────
  useEffect(() => {
    const check = (): void => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      // fittedSingleDims já ajusta proporcionalmente a página ao palco em tablets/mobile; mantém defaultZoom=1.0
      setZoom(defaultZoom);
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, [defaultZoom]);

  // ── PDF callbacks (quando BookReader processa PDF internamente) ──────
  const handleTotalPages = useCallback((total: number) => {
    setExpectedTotal(total);
  }, []);

  const handlePDFPages = useCallback(
    (pdfPages: PDFPage[], allDone: boolean) => {
      setPages((prev) => {
        // Reutiliza o mesmo objeto BookPage quando o src não mudou.
        // Garante estabilidade de referência para React.memo do PageImg.
        const prevMap = new Map(prev.map((p) => [p.id, p]));
        return pdfPages.map((p) => {
          const id = `pdf-p${p.pageNumber}`;
          const existing = prevMap.get(id);
          if (existing && existing.src === p.dataUrl) return existing; // mesma ref
          return {
            id,
            src: p.dataUrl,
            thumbSrc: p.thumbUrl,
            alt: `Página ${p.pageNumber}`,
            width: p.width,
            height: p.height,
          };
        });
      });
      setPdfHasFirstPages(true);
      if (allDone) setPdfAllDone(true);
    },
    [],
  );

  const getSpread = useCallback(
    (
      idx: number,
    ): {
      left: BookPage | null;
      right: BookPage | null;
      leftPageNum?: number;
      rightPageNum?: number;
      isCover: boolean;
      isBackCover: boolean;
    } => {
      if (useSingleMode) {
        const pageNum = Math.min(idx + 1, knownTotal || idx + 1);
        return {
          left: null,
          right: pageMap.get(pageNum) ?? null,
          rightPageNum: pageNum,
          isCover: false,
          isBackCover: false,
        };
      }
      if (knownTotal <= 1) {
        return {
          left: null,
          right: pageMap.get(1) ?? null,
          rightPageNum: 1,
          isCover: true,
          isBackCover: false,
        };
      }

      const safeIdx = Math.min(idx, totalSpreads - 1);
      const lastSpreadIdx = totalSpreads - 1;

      // Capa frontal (livro fechado à esquerda, capa à direita)
      if (safeIdx === 0) {
        return {
          left: null,
          right: pageMap.get(1) ?? null,
          rightPageNum: 1,
          isCover: true,
          isBackCover: false,
        };
      }

      // Contracapa final (livro fechado à direita, contracapa à esquerda)
      if (safeIdx === lastSpreadIdx) {
        const backCoverNum = knownTotal % 2 === 0 ? knownTotal : undefined;
        return {
          left: backCoverNum ? (pageMap.get(backCoverNum) ?? null) : null,
          right: null,
          leftPageNum: backCoverNum,
          isCover: false,
          isBackCover: true,
        };
      }

      // Miolo interno (páginas duplas normais)
      // Spread 1: Left=2, Right=3. Spread 18: Left=36, Right=37.
      const leftPageNum = safeIdx * 2;
      const rightPageNum = leftPageNum + 1;

      return {
        left: pageMap.get(leftPageNum) ?? null,
        right: rightPageNum <= knownTotal ? (pageMap.get(rightPageNum) ?? null) : null,
        leftPageNum: leftPageNum <= knownTotal ? leftPageNum : undefined,
        rightPageNum: rightPageNum <= knownTotal ? rightPageNum : undefined,
        isCover: false,
        isBackCover: false,
      };
    },
    [pageMap, useSingleMode, knownTotal, totalSpreads],
  );

  // ── Navegação Editorial (suporte a Capa e Contracapa) ──────────────
  const goTo = useCallback(
    (target: number, dir: LeafDirection) => {
      if (
        leafVisible ||
        target < 0 ||
        target >= totalSpreads ||
        target === currentSpread
      )
        return;

      const from = getSpread(currentSpread);
      const to = getSpread(target);

      const frontSrc = dir === LeafDirection.FORWARD ? from.right?.src : from.left?.src;
      const backSrc = dir === LeafDirection.FORWARD ? to.left?.src : to.right?.src;

      const isCoverTransition =
        from.isCover || to.isCover || from.isBackCover || to.isBackCover;

      setLeaf({
        id: Date.now(),
        frontSrc,
        backSrc,
        direction: dir,
        targetSpread: target,
        isCoverTransition,
      });
      setLeafVisible(true);
      playPaperSound();

      turnTimersRef.current.forEach(clearTimeout);
      turnTimersRef.current = [];

      const t1 = setTimeout(() => {
        // Passo 1: Altera a página base enquanto a folha animada AINDA a cobre!
        setCurrentSpread(target);
        const pageIdx = useSingleMode
          ? target
          : target === 0
            ? 0
            : target === totalSpreads - 1
              ? pages.length - 1
              : 1 + (target - 1) * 2;
        onPageChangeRef.current?.(pageIdx);
      }, TURN_MS + 20);

      const t2 = setTimeout(() => {
        // Passo 2: Remove a folha de cobertura quando a página real já assumiu
        setLeafVisible(false);
        setLeaf(null);
      }, TURN_MS + 60);

      turnTimersRef.current.push(t1, t2);
    },
    [leafVisible, totalSpreads, currentSpread, getSpread, useSingleMode, pages.length],
  );

  const goNext = useCallback(
    () => goTo(currentSpread + 1, LeafDirection.FORWARD),
    [currentSpread, goTo],
  );
  const goPrev = useCallback(
    () => goTo(currentSpread - 1, LeafDirection.BACKWARD),
    [currentSpread, goTo],
  );

  // ── Seek (de qualquer página diretamente) ───────────────────────────
  const handleSeek = useCallback(
    (pageIdx: number) => {
      const target = useSingleMode
        ? pageIdx
        : pageIdx === 0
          ? 0
          : pageIdx >= pages.length - 1 && pages.length % 2 === 0
            ? totalSpreads - 1
            : Math.floor((pageIdx - 1) / 2) + 1;
      const dir = target > currentSpread ? LeafDirection.FORWARD : LeafDirection.BACKWARD;
      if (Math.abs(target - currentSpread) > 2) {
        setCurrentSpread(target);
      } else if (target !== currentSpread) {
        goTo(target, dir);
      }
    },
    [useSingleMode, pages.length, totalSpreads, currentSpread, goTo],
  );

  // ── Toggle Layout Mode ────────────────────────────────────────────────
  const toggleLayoutMode = useCallback(() => {
    setUserLayoutChoice((prev) =>
      prev === BookLayoutMode.SINGLE ? BookLayoutMode.DOUBLE : BookLayoutMode.SINGLE,
    );
    setCurrentSpread(0);
    setPan({ x: 0, y: 0 });
  }, []);

  // ── Controle de Zoom e Pan Livre ────────────────────────────────────
  const clampPan = useCallback(
    (nextX: number, nextY: number, targetZoom: number): { x: number; y: number } => {
      if (targetZoom <= 1.0) return { x: 0, y: 0 };
      const baseW = stageSize.width > 0 ? stageSize.width : 960;
      const baseH = stageSize.height > 0 ? stageSize.height : 680;
      const maxX = Math.max(120, baseW * targetZoom * 0.45);
      const maxY = Math.max(120, baseH * targetZoom * 0.45);
      return {
        x: Math.max(-maxX, Math.min(maxX, nextX)),
        y: Math.max(-maxY, Math.min(maxY, nextY)),
      };
    },
    [stageSize.width, stageSize.height],
  );

  const zoomAtPoint = useCallback(
    (clientX: number, clientY: number, targetZoom: number) => {
      const clampedZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, +targetZoom.toFixed(2)));
      const el = stageRef.current;
      if (!el || clampedZoom <= 1.0) {
        setZoom(clampedZoom);
        setPan({ x: 0, y: 0 });
        return;
      }
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        setZoom(clampedZoom);
        return;
      }
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const ox = clientX - cx;
      const oy = clientY - cy;

      setPan((prevPan) => {
        const currentZ = zoom > 0 ? zoom : 1;
        const localX = (ox - prevPan.x) / currentZ;
        const localY = (oy - prevPan.y) / currentZ;
        const nextPanX = ox - localX * clampedZoom;
        const nextPanY = oy - localY * clampedZoom;
        return clampPan(nextPanX, nextPanY, clampedZoom);
      });
      setZoom(clampedZoom);
    },
    [zoom, clampPan],
  );

  const zoomIn = useCallback(() => {
    const nextZoom = Math.min(MAX_ZOOM, +(zoom + ZOOM_STEP).toFixed(2));
    if (lastMousePosRef.current && stageRef.current) {
      const rect = stageRef.current.getBoundingClientRect();
      const { clientX, clientY } = lastMousePosRef.current;
      if (
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom
      ) {
        zoomAtPoint(clientX, clientY, nextZoom);
        return;
      }
    }
    setPan((prev) => {
      const ratio = zoom > 0 ? nextZoom / zoom : 1;
      return clampPan(prev.x * ratio, prev.y * ratio, nextZoom);
    });
    setZoom(nextZoom);
  }, [zoom, zoomAtPoint, clampPan]);

  const zoomOut = useCallback(() => {
    const nextZoom = Math.max(MIN_ZOOM, +(zoom - ZOOM_STEP).toFixed(2));
    if (nextZoom <= 1.0) {
      setZoom(nextZoom);
      setPan({ x: 0, y: 0 });
      return;
    }
    setPan((prev) => {
      const ratio = zoom > 0 ? nextZoom / zoom : 1;
      return clampPan(prev.x * ratio, prev.y * ratio, nextZoom);
    });
    setZoom(nextZoom);
  }, [zoom, clampPan]);

  const resetZoom = useCallback(() => {
    setZoom(1.0);
    setPan({ x: 0, y: 0 });
    setIsDragging(false);
    dragStartRef.current = null;
  }, []);

  const handleDoubleClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      e.preventDefault();
      if (zoom > 1.05) {
        resetZoom();
        return;
      }
      zoomAtPoint(e.clientX, e.clientY, DOUBLE_CLICK_ZOOM);
    },
    [zoom, resetZoom, zoomAtPoint],
  );

  // Arrastar (Pan) com o mouse quando estiver com zoom > 1
  const handleStageMouseDown = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (zoom <= 1.0 || e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('button')) return;
      e.preventDefault();
      setIsDragging(true);
      dragStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        panX: pan.x,
        panY: pan.y,
      };
    },
    [zoom, pan.x, pan.y],
  );

  const handleStageMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      lastMousePosRef.current = { clientX: e.clientX, clientY: e.clientY };
      if (!isDragging || !dragStartRef.current) return;
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;
      setPan(
        clampPan(
          dragStartRef.current.panX + dx,
          dragStartRef.current.panY + dy,
          zoom,
        ),
      );
    },
    [isDragging, zoom, clampPan],
  );

  const handleStageMouseUp = useCallback(() => {
    if (isDragging) {
      setIsDragging(false);
      dragStartRef.current = null;
    }
  }, [isDragging]);

  const handleStageMouseLeave = useCallback(() => {
    lastMousePosRef.current = null;
    if (isDragging) {
      setIsDragging(false);
      dragStartRef.current = null;
    }
  }, [isDragging]);

  // Arrastar (Pan) via Touch quando estiver com zoom > 1
  const handleStageTouchStart = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (zoom <= 1.0 || e.touches.length !== 1) return;
      const touch = e.touches[0];
      if (!touch) return;
      setIsDragging(true);
      dragStartRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        panX: pan.x,
        panY: pan.y,
      };
    },
    [zoom, pan.x, pan.y],
  );

  const handleStageTouchMove = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (!isDragging || !dragStartRef.current || e.touches.length !== 1) return;
      const touch = e.touches[0];
      if (!touch) return;
      const dx = touch.clientX - dragStartRef.current.x;
      const dy = touch.clientY - dragStartRef.current.y;
      setPan(
        clampPan(
          dragStartRef.current.panX + dx,
          dragStartRef.current.panY + dy,
          zoom,
        ),
      );
    },
    [isDragging, zoom, clampPan],
  );

  const handleStageTouchEnd = useCallback(() => {
    if (isDragging) {
      setIsDragging(false);
      dragStartRef.current = null;
    }
  }, [isDragging]);

  // Zoom via Roda do Mouse (Wheel) ou Pinch no ponto exato do cursor
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent): void => {
      if (isGridOpen) return;
      e.preventDefault();
      const step = e.ctrlKey || e.metaKey ? ZOOM_STEP * 0.8 : ZOOM_STEP * 0.7;
      const delta = e.deltaY < 0 ? step : -step;
      const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, +(zoom + delta).toFixed(2)));
      zoomAtPoint(e.clientX, e.clientY, nextZoom);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoom, isGridOpen, zoomAtPoint]);

  // ── Navegação via Teclado ──────────────────────────────────────────
  useEffect(() => {
    const fn = (e: KeyboardEvent): void => {
      if (isGridOpen) {
        if (e.key === 'Escape') setIsGridOpen(false);
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') goNext();
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') goPrev();
      if (e.key === '+' || e.key === '=') zoomIn();
      if (e.key === '-') zoomOut();
      if (e.key === '0') resetZoom();
      if (e.key === 'g' || e.key === 'G') setIsGridOpen(true);
      if (e.key === 'Escape') {
        if (isFullscreen) setIsFullscreen(false);
        else onClose?.();
      }
    };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [goNext, goPrev, zoomIn, zoomOut, resetZoom, isGridOpen, isFullscreen, onClose]);

  // ── Bloqueio de Rolagem de Fundo ───────────────────────────────────
  useEffect(() => {
    document.body.style.overflow = isFullscreen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isFullscreen]);

  // ── Helpers de Layout ──────────────────────────────────────────────
  const spread = getSpread(currentSpread);

  // Lógica de "underlying page" para que a "próxima aba" já esteja por baixo da folha
  let layoutLeft = spread.left;
  let layoutRight = spread.right;
  let layoutLeftNum = spread.leftPageNum;
  let layoutRightNum = spread.rightPageNum;

  if (leafVisible && leaf) {
    const targetSpreadObj = getSpread(leaf.targetSpread);
    if (leaf.direction === LeafDirection.FORWARD) {
      layoutRight = targetSpreadObj.right; // Próxima página já aparece!
      layoutRightNum = targetSpreadObj.rightPageNum;
      layoutLeft = spread.left;
      layoutLeftNum = spread.leftPageNum;
    } else {
      layoutLeft = targetSpreadObj.left; // Página anterior já aparece!
      layoutLeftNum = targetSpreadObj.leftPageNum;
      layoutRight = spread.right;
      layoutRightNum = spread.rightPageNum;
    }
  }

  const bookH = isFullscreen
    ? '100%'
    : isMobile
      ? 'clamp(360px, 68vh, 560px)'
      : 'clamp(460px, 76vh, 740px)';
  const isForward = leaf?.direction === LeafDirection.FORWARD;

  // Transições sincronizadas de Capa e Contracapa
  const isCoverForward = !useSingleMode && currentSpread === 0 && leafVisible && leaf?.direction === LeafDirection.FORWARD;
  const isCoverBackward = !useSingleMode && leafVisible && leaf?.targetSpread === 0 && leaf?.direction === LeafDirection.BACKWARD;
  const isBackCoverForward = !useSingleMode && leafVisible && leaf?.targetSpread === totalSpreads - 1 && leaf?.direction === LeafDirection.FORWARD;
  const isBackCoverBackward = !useSingleMode && currentSpread === totalSpreads - 1 && leafVisible && leaf?.direction === LeafDirection.BACKWARD;

  let bookTranslate = 'translateX(0%)';
  if (!useSingleMode) {
    if (leafVisible && leaf) {
      if (isCoverForward) {
        bookTranslate = 'translateX(0%)'; // Abertura da capa: desliza para o centro
      } else if (isCoverBackward) {
        bookTranslate = 'translateX(-25%)'; // Fechamento para a capa: desliza para -25%
      } else if (isBackCoverForward) {
        bookTranslate = 'translateX(25%)'; // Fechamento para a contracapa: desliza para +25%
      } else if (isBackCoverBackward) {
        bookTranslate = 'translateX(0%)'; // Abertura da contracapa: desliza de volta ao centro
      }
    } else {
      if (spread.isCover) {
        bookTranslate = 'translateX(-25%)'; // Capa estática centralizada
      } else if (spread.isBackCover) {
        bookTranslate = 'translateX(25%)'; // Contracapa estática centralizada
      }
    }
  }

  const loadedCount = pages.length;

  // ── Page label (Issuu-style) ──
  const pageLabel = useMemo(() => {
    if (knownTotal === 0) return '0 / 0';
    if (useSingleMode) {
      const safeCurrent = Math.min(currentSpread + 1, knownTotal);
      return `${safeCurrent} / ${knownTotal}`;
    }
    if (currentSpread === 0) return `1 / ${knownTotal}`;
    if (spread.isBackCover || currentSpread >= totalSpreads - 1) {
      return `${knownTotal} / ${knownTotal}`;
    }
    const leftPage = currentSpread * 2;
    const rightPage = Math.min(leftPage + 1, knownTotal);
    if (leftPage >= knownTotal) {
      return `${knownTotal} / ${knownTotal}`;
    }
    return `${leftPage}-${rightPage} / ${knownTotal}`;
  }, [currentSpread, knownTotal, useSingleMode, spread.isBackCover, totalSpreads]);

  // ── Renderização Editorial ──────────────────────────────────────────
  return (
    <div
      className={cn(
        'book-reader-container relative flex w-full max-w-full min-w-0 flex-col select-none overflow-hidden bg-sunken',
        isFullscreen
          ? 'fixed inset-0 z-[9999] h-full rounded-none border-0'
          : 'isolate relative z-10 rounded-card border border-line-subtle shadow-2xl',
        className,
      )}
    >
      {/* ── Stage ── */}
      <div
        ref={stageRef}
        onMouseDown={handleStageMouseDown}
        onMouseMove={handleStageMouseMove}
        onMouseUp={handleStageMouseUp}
        onMouseLeave={handleStageMouseLeave}
        onTouchStart={handleStageTouchStart}
        onTouchMove={handleStageTouchMove}
        onTouchEnd={handleStageTouchEnd}
        className={cn(
          'relative flex items-center justify-center overflow-hidden bg-sunken',
          isFullscreen ? 'min-h-0 flex-1' : 'flex-1',
          zoom > 1.0 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in',
        )}
        style={isFullscreen ? {} : { minHeight: bookH }}
      >
        {/* Grain */}
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23n)' opacity='0.08'/%3E%3C/svg%3E\")",
          }}
        />

        {/* PDF loader interno (apenas quando pdfUrl é passado diretamente SEM initialPages já providenciadas) */}
        {pdfUrl && initialPages.length === 0 && (
          <div
            className={cn(
              'absolute inset-0 z-20 flex items-center justify-center bg-sunken transition-opacity duration-700',
              pdfHasFirstPages || pdfAllDone
                ? 'pointer-events-none opacity-0'
                : 'opacity-100',
            )}
          >
            <PDFToImages
              url={pdfUrl}
              scale={3.5}
              onPagesReady={handlePDFPages}
              onTotalPages={handleTotalPages}
            />
          </div>
        )}

        {pages.length === 0 && pdfAllDone && (
          <p className="text-sm text-ink-muted">Nenhuma página encontrada</p>
        )}

        {/* MOBILE / SINGLE — paginação página única */}
        {pages.length > 0 && useSingleMode && (
          <div
            className="relative flex h-full w-full items-center justify-center py-3 sm:py-4 px-2 sm:px-14"
            style={{ height: bookH }}
          >
            {/* Sombra */}
            <div
              className="pointer-events-none absolute bottom-1 left-1/2 h-6 w-2/5 -translate-x-1/2 rounded-full blur-xl"
              style={{ background: 'rgba(0,0,0,0.3)' }}
            />

            {/* Página principal */}
            {(pageMap.get(currentSpread + 1) || pages[currentSpread] || knownTotal > 0) && (
              <div
                onDoubleClick={handleDoubleClick}
                className={cn(
                  'relative overflow-hidden',
                  isFullscreen
                    ? 'rounded-none bg-raised shadow-2xl'
                    : 'rounded-card shadow-2xl bg-raised',
                  leafVisible && 'scale-95 opacity-60',
                )}
                style={{
                  width: fittedSingleDims ? fittedSingleDims.width : undefined,
                  height: fittedSingleDims
                    ? fittedSingleDims.height
                    : isFullscreen
                      ? 'calc(100% - 32px)'
                      : 'calc(100% - 32px)',
                  aspectRatio: fittedSingleDims ? undefined : singleAspectRatio,
                  maxWidth: '100%',
                  maxHeight: '100%',
                  transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                  transformOrigin: 'center center',
                  transition: isDragging
                    ? 'none'
                    : leafVisible
                      ? 'all 0.2s ease'
                      : 'transform 0.25s cubic-bezier(0.2,0,0,1)',
                }}
              >
                <PageImg
                  page={pageMap.get(currentSpread + 1) ?? pages[currentSpread] ?? null}
                  isMobile={isMobile}
                  isFullscreen={isFullscreen}
                  expectedPageNumber={currentSpread + 1}
                />
                {/* Título sobreposto */}
                <div className="absolute right-0 bottom-0 left-0 bg-gradient-to-t from-black/60 via-black/30 to-transparent px-4 pt-10 pb-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-white/70">
                      Página {currentSpread + 1} de {knownTotal}
                    </span>
                    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-white/60 backdrop-blur-sm">
                      {Math.round(zoom * 100)}%
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Setas laterais visíveis no mobile/tablet com alto contraste permanente */}
            <button
              type="button"
              onClick={goPrev}
              disabled={currentSpread === 0 || leafVisible}
              aria-label="Página anterior"
              className="absolute top-1/2 left-1.5 sm:left-3 z-40 flex h-10 w-10 sm:h-12 sm:w-12 -translate-y-1/2 items-center justify-center rounded-full border border-gray-200/90 bg-white/95 text-gray-800 shadow-xl backdrop-blur-md transition-all hover:scale-110 hover:bg-white hover:text-action active:scale-95 disabled:pointer-events-none disabled:opacity-0 cursor-pointer"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
            <button
              type="button"
              onClick={goNext}
              disabled={currentSpread >= totalSpreads - 1 || leafVisible}
              aria-label="Próxima página"
              className="absolute top-1/2 right-1.5 sm:right-3 z-40 flex h-10 w-10 sm:h-12 sm:w-12 -translate-y-1/2 items-center justify-center rounded-full border border-gray-200/90 bg-white/95 text-gray-800 shadow-xl backdrop-blur-md transition-all hover:scale-110 hover:bg-white hover:text-action active:scale-95 disabled:pointer-events-none disabled:opacity-0 cursor-pointer"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>
        )}

        {/* DESKTOP — spread duplo com animação 3D */}
        {pages.length > 0 && !useSingleMode && (
          <div
            className="book-no-select relative flex items-center justify-center py-6 px-8 md:px-14 lg:px-16"
            style={{ height: bookH, width: '100%', maxWidth: '100%' }}
          >
            {/* Sombra */}
            <div
              className="pointer-events-none absolute bottom-2 left-1/2 h-3 w-1/4 -translate-x-1/2 rounded-full blur-lg"
              style={{ background: 'rgba(0,0,0,0.08)' }}
            />

            {/* Bloco do livro + zoom & pan livre */}
            <div
              onDoubleClick={handleDoubleClick}
              className="flex items-center justify-center max-w-full max-h-full"
              style={{
                transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                transformOrigin: 'center center',
                transition: isDragging
                  ? 'none'
                  : 'transform 0.25s cubic-bezier(0.2, 0, 0, 1)',
              }}
            >
              <div
                className="book-scene relative flex items-stretch gap-0 m-0 p-0"
                style={{
                  width: fittedDoubleDims ? fittedDoubleDims.width : undefined,
                  height: fittedDoubleDims
                    ? fittedDoubleDims.height
                    : `min(calc(${bookH} - 48px), calc((100vw - 180px) / ${spreadAspectRatio}))`,
                  maxHeight: '100%',
                  maxWidth: '100%',
                  aspectRatio: fittedDoubleDims ? undefined : spreadAspectRatio,
                  transform: bookTranslate,
                  transition: `transform ${TURN_MS}ms cubic-bezier(0.645, 0.045, 0.355, 1)`,
                  borderRadius:
                    spread.isCover ||
                    spread.isBackCover ||
                    isCoverForward ||
                    isCoverBackward ||
                    isBackCoverForward ||
                    isBackCoverBackward
                      ? '0'
                      : '4px',
                  boxShadow:
                    spread.isCover ||
                    spread.isBackCover ||
                    isCoverForward ||
                    isCoverBackward ||
                    isBackCoverForward ||
                    isBackCoverBackward
                      ? 'none'
                      : '0 16px 40px -4px rgba(0, 0, 0, 0.28), 0 4px 12px rgba(0, 0, 0, 0.12)',
                  background:
                    spread.isCover ||
                    spread.isBackCover ||
                    isCoverForward ||
                    isCoverBackward ||
                    isBackCoverForward ||
                    isBackCoverBackward
                      ? 'transparent'
                      : 'var(--t-surface-raised, #fffef8)',
                }}
              >
                {/* Esquerda */}
                <div
                  className="relative h-full overflow-hidden m-0 p-0 border-0"
                  style={{
                    width: 'calc(50% + 1px)',
                    background:
                      spread.isCover || isCoverForward || isCoverBackward
                        ? 'transparent'
                        : 'var(--t-surface-raised, #fffef8)',
                    borderRadius:
                      spread.isBackCover && !isBackCoverBackward
                        ? '4px 2px 2px 4px'
                        : '2px 0 0 2px',
                    boxShadow:
                      spread.isBackCover && !isBackCoverBackward
                        ? '0 16px 40px -4px rgba(0, 0, 0, 0.28), 0 4px 12px rgba(0, 0, 0, 0.12)'
                        : undefined,
                    border: 'none',
                    borderRight: 'none',
                    outline: 'none',
                  }}
                >
                  <PageImg
                    page={layoutLeft}
                    isMobile={isMobile}
                    isFullscreen={isFullscreen}
                    side={spread.isCover || isCoverForward || isCoverBackward ? undefined : PageSide.LEFT}
                    expectedPageNumber={layoutLeftNum}
                  />
                </div>

                {/* Direita */}
                <div
                  className="relative h-full overflow-hidden m-0 p-0 border-0"
                  style={{
                    width: 'calc(50% + 1px)',
                    marginLeft: '-1px',
                    background:
                      spread.isBackCover ||
                      isBackCoverForward ||
                      isBackCoverBackward
                        ? 'transparent'
                        : 'var(--t-surface-raised, #fffef8)',
                    borderRadius:
                      spread.isCover && !isCoverForward
                        ? '2px 4px 4px 2px'
                        : '0 2px 2px 0',
                    boxShadow:
                      spread.isCover && !isCoverForward
                        ? '0 16px 40px -4px rgba(0, 0, 0, 0.28), 0 4px 12px rgba(0, 0, 0, 0.12)'
                        : undefined,
                    border: 'none',
                    borderLeft: 'none',
                    outline: 'none',
                  }}
                >
                  <PageImg
                    page={layoutRight}
                    isMobile={isMobile}
                    isFullscreen={isFullscreen}
                    side={spread.isCover || spread.isBackCover || isBackCoverForward || isBackCoverBackward ? undefined : PageSide.RIGHT}
                    expectedPageNumber={layoutRightNum}
                  />
                </div>

                {/* ── TURNING LEAF — Folha em Transição 3D ── */}
                {leafVisible && leaf && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      bottom: 0,
                      zIndex: 30,
                      pointerEvents: 'none',
                      left: isForward ? '50%' : 0,
                      right: isForward ? 0 : '50%',
                      perspective: '2500px',
                      perspectiveOrigin: isForward ? 'left center' : 'right center',
                      transformStyle: 'preserve-3d',
                      WebkitTransformStyle: 'preserve-3d',
                    }}
                  >
                    <AnimatedLeaf
                      key={leaf.id}
                      direction={leaf.direction}
                      frontSrc={leaf.frontSrc}
                      backSrc={leaf.backSrc}
                      isCoverTransition={leaf.isCoverTransition}
                      durationMs={TURN_MS}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Flechas laterais (White-label & Brand Token Compliant) */}
            <button
              type="button"
              onClick={goPrev}
              disabled={currentSpread === 0 || leafVisible}
              className="absolute top-1/2 left-1.5 md:left-4 lg:left-6 z-50 flex h-20 w-10 md:h-28 md:w-12 lg:h-32 lg:w-14 -translate-y-1/2 items-center justify-center rounded-2xl border border-gray-200/90 bg-white/95 text-gray-800 shadow-xl backdrop-blur-md transition-all hover:scale-105 hover:bg-white hover:text-action hover:shadow-2xl hover:border-action/40 active:scale-95 disabled:pointer-events-none disabled:opacity-0 cursor-pointer"
              aria-label="Página anterior"
            >
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
            <button
              type="button"
              onClick={goNext}
              disabled={currentSpread >= totalSpreads - 1 || leafVisible}
              className="absolute top-1/2 right-1.5 md:right-4 lg:right-6 z-50 flex h-20 w-10 md:h-28 md:w-12 lg:h-32 lg:w-14 -translate-y-1/2 items-center justify-center rounded-2xl border border-gray-200/90 bg-white/95 text-gray-800 shadow-xl backdrop-blur-md transition-all hover:scale-105 hover:bg-white hover:text-action hover:shadow-2xl hover:border-action/40 active:scale-95 disabled:pointer-events-none disabled:opacity-0 cursor-pointer"
              aria-label="Próxima página"
            >
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>
        )}

        {/* ── PAGE GRID OVERLAY ── */}
        {isGridOpen && (
          <PageGrid
            pages={pages}
            totalExpected={knownTotal}
            pageMap={pageMap}
            currentPage={
              useSingleMode
                ? Math.min(currentSpread, Math.max(0, knownTotal - 1))
                : currentSpread === 0
                  ? 0
                  : spread.isBackCover || currentSpread >= totalSpreads - 1
                    ? Math.max(0, knownTotal - 1)
                    : Math.min(Math.max(0, currentSpread * 2 - 1), Math.max(0, knownTotal - 1))
            }
            onSelect={handleSeek}
            onClose={() => setIsGridOpen(false)}
          />
        )}
      </div>

      {/* ── Toolbar ── */}
      {pages.length > 0 && (
        <BookReaderToolbar
          currentPage={
            useSingleMode
              ? Math.min(currentSpread, Math.max(0, knownTotal - 1))
              : currentSpread === 0
                ? 0
                : spread.isBackCover || currentSpread >= totalSpreads - 1
                  ? Math.max(0, knownTotal - 1)
                  : Math.min(Math.max(0, currentSpread * 2 - 1), Math.max(0, knownTotal - 1))
          }
          totalPages={knownTotal}
          loadedPages={loadedCount}
          isFullscreen={isFullscreen}
          isGridOpen={isGridOpen}
          zoom={zoom}
          minZoom={MIN_ZOOM}
          maxZoom={MAX_ZOOM}
          layoutMode={userLayoutChoice}
          pageLabel={pageLabel}
          onToggleLayoutMode={toggleLayoutMode}
          onPrev={goPrev}
          onNext={goNext}
          onSeek={handleSeek}
          onToggleFullscreen={() => setIsFullscreen((v) => !v)}
          onToggleGrid={() => setIsGridOpen((v) => !v)}
          onZoomIn={zoomIn}
          onZoomOut={zoomOut}
          onResetZoom={resetZoom}
          downloadUrl={downloadUrl ?? pdfUrl}
          title={title}
        />
      )}
    </div>
  );
}
