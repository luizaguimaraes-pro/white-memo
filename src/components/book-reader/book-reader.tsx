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
import Image from 'next/image';
import dynamic from 'next/dynamic';
import type { PDFPage } from './pdf-to-images';
import { cn } from '@/lib/utils';
import { BookReaderToolbar } from './book-reader-toolbar';
import { playPaperSound } from './sound';
import {
  BookOpen,
  X,
  Search,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { MediaType } from '@/generated/prisma';

const PDFToImages = dynamic(
  () => import('./pdf-to-images').then((m) => ({ default: m.PDFToImages })),
  { ssr: false },
);

// ─────────────────────────────────────────────────────────────────────────────
// BookPage — formato normalizado (idêntico ao FJM)
// ─────────────────────────────────────────────────────────────────────────────
interface BookPage {
  readonly id: string;
  readonly src: string;
  readonly thumbSrc?: string;
  readonly alt?: string;
}

interface LeafState {
  readonly id: number;
  readonly frontSrc?: string;
  readonly backSrc?: string;
  readonly direction: 'forward' | 'backward';
  readonly targetSpread: number;
  readonly isCoverTransition?: boolean;
}

export interface BookReaderProps {
  readonly pdfUrl?: string | null;
  readonly initialPages?: PDFPage[];
  readonly title?: string;
  readonly className?: string;
  readonly defaultZoom?: number;
  readonly defaultLayoutMode?: 'single' | 'double';
  readonly mediaType?: MediaType | 'DOCUMENTO' | 'LIVRO' | 'IMAGEM' | 'VIDEO' | 'AUDIO';
  readonly downloadUrl?: string | null;
  readonly onPageChange?: (page: number) => void;
  readonly onClose?: () => void;
}

const TURN_MS = 650;
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 1.6;
const ZOOM_STEP = 0.15;

// ─────────────────────────────────────────────────────────────────────────────
// PageImg — React.memo com comparação por src (idêntico ao FJM)
// ─────────────────────────────────────────────────────────────────────────────
interface PageImgProps {
  readonly page: BookPage | null;
  readonly isMobile?: boolean;
  readonly isFullscreen?: boolean;
  readonly side?: 'left' | 'right';
}

const PageImg = React.memo(
  function PageImg({ page, isMobile, isFullscreen, side }: PageImgProps): React.JSX.Element | null {
    if (!page) return null;
    return (
      <img
        src={page.src}
        alt={page.alt ?? ''}
        className={cn(
          'h-full w-full',
          isFullscreen && isMobile ? 'object-contain' : 'object-cover',
          side === 'left' && 'object-right',
          side === 'right' && 'object-left',
        )}
        style={{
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
    prev.side === next.side,
);

// ─────────────────────────────────────────────────────────────────────────────
// AnimatedLeaf — card 3D com rotação Web Animations API (idêntico ao FJM)
// ─────────────────────────────────────────────────────────────────────────────
interface AnimatedLeafProps {
  readonly direction: 'forward' | 'backward';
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
  const frontShadowRef = useRef<HTMLDivElement>(null);
  const backShadowRef = useRef<HTMLDivElement>(null);
  const isForward = direction === 'forward';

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

      let frontAnim: Animation | undefined;
      let backAnim: Animation | undefined;

      if (frontShadowRef.current) {
        frontAnim = frontShadowRef.current.animate(
          [
            { opacity: isForward ? '0' : '0.45' },
            { opacity: isForward ? '0.45' : '0' },
          ],
          {
            duration: durationMs,
            easing,
            fill: 'forwards',
          },
        );
      }

      if (backShadowRef.current) {
        backAnim = backShadowRef.current.animate(
          [
            { opacity: isForward ? '0.45' : '0' },
            { opacity: isForward ? '0' : '0.45' },
          ],
          {
            duration: durationMs,
            easing,
            fill: 'forwards',
          },
        );
      }

      return () => {
        anim.cancel();
        frontAnim?.cancel();
        backAnim?.cancel();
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
              'h-full w-full object-cover pointer-events-none select-none',
              frontObjectPos,
            )}
            style={{
              imageRendering: 'high-quality' as React.CSSProperties['imageRendering'],
              WebkitFontSmoothing: 'antialiased',
            }}
            draggable={false}
          />
        ) : (
          <div className="h-full w-full bg-raised flex items-center justify-center border border-line-subtle" />
        )}
        <div
          ref={frontShadowRef}
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/5 via-black/15 to-black/35 opacity-0"
        />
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
              'h-full w-full object-cover pointer-events-none select-none',
              backObjectPos,
            )}
            style={{
              imageRendering: 'high-quality' as React.CSSProperties['imageRendering'],
              WebkitFontSmoothing: 'antialiased',
            }}
            draggable={false}
          />
        ) : (
          <div className="h-full w-full bg-raised flex items-center justify-center border border-line-subtle" />
        )}
        <div
          ref={backShadowRef}
          className="pointer-events-none absolute inset-0 bg-gradient-to-l from-black/5 via-black/15 to-black/35 opacity-0"
        />
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PageGrid — sobreposição de miniaturas (idêntico ao FJM)
// ─────────────────────────────────────────────────────────────────────────────
interface PageGridProps {
  readonly pages: BookPage[];
  readonly currentPage: number;
  readonly onSelect: (idx: number) => void;
  readonly onClose: () => void;
}

function PageGrid({
  pages,
  currentPage,
  onSelect,
  onClose,
}: PageGridProps): React.JSX.Element {
  const [gridDensity, setGridDensity] = useState<'sm' | 'md' | 'lg'>('md');
  const [jumpPage, setJumpPage] = useState('');
  const activeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      activeRef.current?.scrollIntoView({ block: 'center', inline: 'center' });
    }, 80);
    return () => clearTimeout(t);
  }, []);

  const handleJump = (e: React.FormEvent): void => {
    e.preventDefault();
    const pageNum = parseInt(jumpPage, 10);
    if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= pages.length) {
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
            Todas as páginas — {pages.length} no total
          </span>

          {/* Salto Rápido de Página */}
          {pages.length > 8 && (
            <form onSubmit={handleJump} className="hidden sm:flex items-center gap-1.5 ml-2">
              <span className="text-2xs text-on-inverse/60 font-medium">Ir para:</span>
              <input
                type="number"
                min={1}
                max={pages.length}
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
              onClick={() => setGridDensity('sm')}
              className={cn(
                'rounded-md px-2.5 py-1 text-xs font-medium transition-all',
                gridDensity === 'sm'
                  ? 'bg-action text-on-action shadow-xs'
                  : 'text-on-inverse/70 hover:text-on-inverse hover:bg-raised/10',
              )}
              title="Miniaturas compactas (mais páginas por tela)"
            >
              Compacto
            </button>
            <button
              type="button"
              onClick={() => setGridDensity('md')}
              className={cn(
                'rounded-md px-2.5 py-1 text-xs font-medium transition-all',
                gridDensity === 'md'
                  ? 'bg-action text-on-action shadow-xs'
                  : 'text-on-inverse/70 hover:text-on-inverse hover:bg-raised/10',
              )}
              title="Miniaturas médias (equilíbrio ideal)"
            >
              Médio
            </button>
            <button
              type="button"
              onClick={() => setGridDensity('lg')}
              className={cn(
                'rounded-md px-2.5 py-1 text-xs font-medium transition-all',
                gridDensity === 'lg'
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
            gridDensity === 'sm' && 'grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10',
            gridDensity === 'md' && 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8',
            gridDensity === 'lg' && 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4',
          )}
        >
          {pages.map((page, idx) => {
            const isCurrent = idx === currentPage;
            const imgSrc = gridDensity === 'lg'
              ? (page.src || page.thumbSrc)
              : (page.thumbSrc || page.src);

            return (
              <button
                key={page.id}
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
                title={`Ir para página ${idx + 1}`}
              >
                <div className="relative w-full aspect-[1/1.414] overflow-hidden bg-white flex items-center justify-center">
                  <img
                    src={imgSrc}
                    alt={page.alt ?? `Página ${idx + 1}`}
                    className="h-full w-full object-contain pointer-events-none select-none transition-transform duration-200 group-hover:scale-[1.01]"
                    style={{
                      imageRendering: 'high-quality' as React.CSSProperties['imageRendering'],
                      WebkitFontSmoothing: 'antialiased',
                    }}
                    loading="lazy"
                    draggable={false}
                  />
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
                  {idx + 1}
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
// BookReader principal (lógica idêntica ao FJM, adaptada para props white-memo)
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
    })),
  );
  const [pdfAllDone, setPdfAllDone] = useState(!pdfUrl);
  const [pdfHasFirstPages, setPdfHasFirstPages] = useState(
    !pdfUrl || initialPages.length > 0,
  );

  // Total conhecido antes de renderizar (sem pular no slider)
  const [expectedTotal, setExpectedTotal] = useState(initialPages.length);

  // Sincroniza quando initialPages muda (streaming do media-viewer)
  useEffect(() => {
    if (initialPages.length === 0) return;
    setPages((prev) => {
      const prevMap = new Map(prev.map((p) => [p.id, p]));
      return initialPages.map((p) => {
        const id = `pdf-p${p.pageNumber}`;
        const existing = prevMap.get(id);
        if (existing && existing.src === p.dataUrl) return existing; // mesma ref
        return { id, src: p.dataUrl, thumbSrc: p.thumbUrl, alt: `Página ${p.pageNumber}` };
      });
    });
    setPdfHasFirstPages(true);
    setExpectedTotal((prev) => Math.max(prev, initialPages.length));
  }, [initialPages]);

  const [currentSpread, setCurrentSpread] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isGridOpen, setIsGridOpen] = useState(false);

  const [userLayoutChoice, setUserLayoutChoice] = useState<'single' | 'double'>(() => {
    if (defaultLayoutMode) return defaultLayoutMode;
    return 'double';
  });

  // Zoom
  const [zoom, setZoom] = useState(defaultZoom);
  const [zoomOrigin, setZoomOrigin] = useState('center center');

  // Animação
  const [leaf, setLeaf] = useState<LeafState | null>(null);
  const [leafVisible, setLeafVisible] = useState(false);

  const onPageChangeRef = useRef(onPageChange);
  onPageChangeRef.current = onPageChange;

  const turnTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    return () => {
      turnTimersRef.current.forEach(clearTimeout);
    };
  }, []);

  // ── Responsive (idêntico ao FJM) ───────────────────────────────────
  useEffect(() => {
    const check = (): void => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      // Zoom padrão menor no mobile/tablet para caber na tela
      setZoom(mobile ? 0.8 : defaultZoom);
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
          return { id, src: p.dataUrl, thumbSrc: p.thumbUrl, alt: `Página ${p.pageNumber}` };
        });
      });
      setPdfHasFirstPages(true);
      if (allDone) setPdfAllDone(true);
    },
    [],
  );

  // ── Spreads (Capa, Miolo e Contracapa) ─────────────────────────────────
  const useSingleMode = isMobile || userLayoutChoice === 'single';

  const totalSpreads = useSingleMode
    ? pages.length
    : pages.length <= 1
      ? 1
      : Math.ceil(pages.length / 2) + 1;

  const getSpread = useCallback(
    (
      idx: number,
    ): {
      left: BookPage | null;
      right: BookPage | null;
      isCover: boolean;
      isBackCover: boolean;
    } => {
      if (useSingleMode) {
        return {
          left: null,
          right: pages[idx] ?? null,
          isCover: false,
          isBackCover: false,
        };
      }
      if (pages.length <= 1) {
        return {
          left: null,
          right: pages[0] ?? null,
          isCover: true,
          isBackCover: false,
        };
      }

      const lastSpreadIdx = totalSpreads - 1;

      // Capa frontal (livro fechado à esquerda)
      if (idx === 0) {
        return {
          left: null,
          right: pages[0] ?? null,
          isCover: true,
          isBackCover: false,
        };
      }

      // Contracapa final (livro fechado à direita)
      if (idx === lastSpreadIdx) {
        const lastPage = pages[pages.length - 1] ?? null;
        const backCoverPage = pages.length % 2 === 0 ? lastPage : null;
        return {
          left: backCoverPage,
          right: null,
          isCover: false,
          isBackCover: true,
        };
      }

      // Miolo interno (páginas duplas normais)
      const base = 1 + (idx - 1) * 2;
      return {
        left: pages[base] ?? null,
        right: pages[base + 1] ?? null,
        isCover: false,
        isBackCover: false,
      };
    },
    [pages, useSingleMode, totalSpreads],
  );

  // ── Navigation (idêntica ao FJM com suporte a Capa e Contracapa) ────
  const goTo = useCallback(
    (target: number, dir: 'forward' | 'backward') => {
      if (
        leafVisible ||
        target < 0 ||
        target >= totalSpreads ||
        target === currentSpread
      )
        return;

      const from = getSpread(currentSpread);
      const to = getSpread(target);

      const frontSrc = dir === 'forward' ? from.right?.src : from.left?.src;
      const backSrc = dir === 'forward' ? to.left?.src : to.right?.src;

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
    () => goTo(currentSpread + 1, 'forward'),
    [currentSpread, goTo],
  );
  const goPrev = useCallback(
    () => goTo(currentSpread - 1, 'backward'),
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
      const dir = target > currentSpread ? 'forward' : 'backward';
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
    setUserLayoutChoice((prev) => (prev === 'single' ? 'double' : 'single'));
    setCurrentSpread(0);
  }, []);

  // ── Zoom (idêntico ao FJM) ──────────────────────────────────────────
  const zoomIn = useCallback(
    () => setZoom((z) => Math.min(MAX_ZOOM, +(z + ZOOM_STEP).toFixed(2))),
    [],
  );
  const zoomOut = useCallback(() => {
    setZoom((z) => {
      const newZoom = Math.max(MIN_ZOOM, +(z - ZOOM_STEP).toFixed(2));
      if (newZoom <= 1.0) setZoomOrigin('center center');
      return newZoom;
    });
  }, []);
  const resetZoom = useCallback(() => {
    setZoom(1.0);
    setZoomOrigin('center center');
  }, []);

  const handleDoubleClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (zoom > 1.0) {
        setZoom(1.0);
        setZoomOrigin('center center');
        return;
      }
      const rect = e.currentTarget.getBoundingClientRect();
      const xPercent = ((e.clientX - rect.left) / rect.width) * 100;
      const yPercent = ((e.clientY - rect.top) / rect.height) * 100;
      setZoomOrigin(`${xPercent}% ${yPercent}%`);
      setZoom(MAX_ZOOM);
    },
    [zoom],
  );

  // ── Keyboard (idêntico ao FJM + extras) ──────────────────────────────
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

  // ── Body lock (idêntico ao FJM) ──────────────────────────────────────
  useEffect(() => {
    document.body.style.overflow = isFullscreen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isFullscreen]);

  // ── Layout helpers (idênticos ao FJM) ────────────────────────────────
  const spread = getSpread(currentSpread);

  // Lógica de "underlying page" para que a "próxima aba" já esteja por baixo da folha
  let layoutLeft = spread.left;
  let layoutRight = spread.right;

  if (leafVisible && leaf) {
    const targetSpreadObj = getSpread(leaf.targetSpread);
    if (leaf.direction === 'forward') {
      layoutRight = targetSpreadObj.right; // Próxima página já aparece!
      layoutLeft = spread.left;
    } else {
      layoutLeft = targetSpreadObj.left; // Página anterior já aparece!
      layoutRight = spread.right;
    }
  }

  const bookH = isFullscreen ? 'calc(100vh - 80px)' : 'min(85vh, 850px)';
  const isForward = leaf?.direction === 'forward';

  // Transições sincronizadas de Capa e Contracapa
  const isCoverForward = !useSingleMode && currentSpread === 0 && leafVisible && leaf?.direction === 'forward';
  const isCoverBackward = !useSingleMode && leafVisible && leaf?.targetSpread === 0 && leaf?.direction === 'backward';
  const isBackCoverForward = !useSingleMode && leafVisible && leaf?.targetSpread === totalSpreads - 1 && leaf?.direction === 'forward';
  const isBackCoverBackward = !useSingleMode && currentSpread === totalSpreads - 1 && leafVisible && leaf?.direction === 'backward';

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

  // Total real (esperado) vs carregado até agora
  const knownTotal = expectedTotal > 0 ? expectedTotal : pages.length;
  const loadedCount = pages.length;

  // ── Page label (Issuu-style) ──
  const pageLabel = useMemo(() => {
    if (knownTotal === 0) return '0 / 0';
    if (useSingleMode) return `${currentSpread + 1} / ${knownTotal}`;
    if (currentSpread === 0) return `1 / ${knownTotal}`;
    if (spread.isBackCover) return `${knownTotal} / ${knownTotal}`;
    const leftPage = 1 + (currentSpread - 1) * 2 + 1;
    const rightPage = Math.min(leftPage + 1, knownTotal);
    if (leftPage === rightPage) return `${leftPage} / ${knownTotal}`;
    return `${leftPage}-${rightPage} / ${knownTotal}`;
  }, [currentSpread, knownTotal, useSingleMode, spread.isBackCover]);

  // ── Render (estrutura idêntica ao FJM) ────────────────────────────────
  return (
    <div
      className={cn(
        'book-reader-container relative flex flex-col select-none overflow-hidden bg-sunken',
        isFullscreen
          ? 'fixed inset-0 z-[9999] h-full rounded-none border-0'
          : 'rounded-card border border-line-subtle shadow-2xl',
        className,
      )}
    >
      {/* ── Stage ── */}
      <div
        className={cn(
          'relative flex items-center justify-center overflow-hidden bg-sunken',
          isFullscreen ? 'min-h-0 flex-1' : 'flex-1',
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
              'absolute inset-0 z-50 flex items-center justify-center bg-sunken transition-opacity duration-700',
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

        {/* MOBILE / SINGLE — paginação single-page (idêntico ao FJM) */}
        {pages.length > 0 && useSingleMode && (
          <div
            className="relative flex h-full w-full items-center justify-center"
            style={{ height: bookH }}
          >
            {/* Sombra */}
            <div
              className="pointer-events-none absolute bottom-[-6px] left-1/2 h-6 w-2/5 -translate-x-1/2 rounded-full blur-xl"
              style={{ background: 'rgba(0,0,0,0.3)' }}
            />

            {/* Página principal */}
            {pages[currentSpread] && (
              <div
                onDoubleClick={handleDoubleClick}
                className={cn(
                  'relative overflow-hidden transition-all duration-300',
                  isFullscreen
                    ? 'h-full w-full rounded-none bg-raised'
                    : 'rounded-card shadow-2xl bg-raised',
                  leafVisible && 'scale-95 opacity-60',
                )}
                style={{
                  height: isFullscreen ? '100%' : 'calc(100% - 32px)',
                  aspectRatio: isFullscreen ? 'unset' : '0.71',
                  maxWidth: isFullscreen ? '100%' : 'calc(100vw - 32px)',
                  transform: `scale(${zoom})`,
                  transformOrigin: zoomOrigin,
                  transition: leafVisible
                    ? 'all 0.2s ease'
                    : 'transform 0.3s cubic-bezier(0.2,0,0,1)',
                }}
              >
                <PageImg
                  page={pages[currentSpread]}
                  isMobile={isMobile}
                  isFullscreen={isFullscreen}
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

            {/* Setas laterais visíveis no mobile/tablet */}
            <button
              type="button"
              onClick={goPrev}
              disabled={currentSpread === 0 || leafVisible}
              aria-label="Página anterior"
              className="absolute top-1/2 left-1 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/40 text-white/80 shadow-lg backdrop-blur-sm transition-all active:scale-90 disabled:opacity-20"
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
              className="absolute top-1/2 right-1 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/40 text-white/80 shadow-lg backdrop-blur-sm transition-all active:scale-90 disabled:opacity-20"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>
        )}

        {/* DESKTOP — spread duplo com animação 3D (idêntico ao FJM) */}
        {pages.length > 0 && !useSingleMode && (
          <div
            className="book-no-select relative flex items-center justify-center"
            style={{ height: bookH, width: '100%', maxWidth: '98vw' }}
          >
            {/* Sombra */}
            <div
              className="pointer-events-none absolute bottom-[-4px] left-1/2 h-3 w-1/4 -translate-x-1/2 rounded-full blur-lg"
              style={{ background: 'rgba(0,0,0,0.08)' }}
            />

            {/* Bloco do livro + zoom via scale */}
            <div
              onDoubleClick={handleDoubleClick}
              style={{
                transform: `scale(${zoom})`,
                transformOrigin: zoomOrigin,
                transition: 'transform 0.3s cubic-bezier(0.2, 0, 0, 1)',
              }}
            >
              <div
                className="book-scene relative flex"
                style={{
                  height: bookH,
                  maxHeight: '100%',
                  aspectRatio: '1.42',
                  transform: bookTranslate,
                  transition: `transform ${TURN_MS}ms cubic-bezier(0.645, 0.045, 0.355, 1)`,
                }}
              >
                {/* Esquerda */}
                <div
                  className="relative h-full w-1/2 overflow-hidden"
                  style={{
                    // Transparente na capa frontal (fechada ou em transição para/de capa)
                    background:
                      spread.isCover || isCoverForward || isCoverBackward
                        ? 'transparent'
                        : 'var(--t-surface-raised, white)',
                    borderRadius: '2px 0 0 2px',
                    boxShadow: spread.isBackCover
                      ? '0 10px 30px rgba(0,0,0,0.2)'
                      : undefined,
                  }}
                >
                  <PageImg
                    page={layoutLeft}
                    isMobile={isMobile}
                    isFullscreen={isFullscreen}
                    side={spread.isCover || isCoverForward || isCoverBackward ? undefined : 'left'}
                  />
                  {/* Sombra de lombada (apenas quando o livro está aberto no miolo) */}
                  {!spread.isCover &&
                    !spread.isBackCover &&
                    !isCoverBackward &&
                    !isBackCoverForward && (
                      <div className="book-spine-shadow-right" />
                    )}
                </div>

                {/* Direita */}
                <div
                  className="relative h-full w-1/2 overflow-hidden"
                  style={{
                    // Transparente na contracapa (fechada ou em transição para/de contracapa)
                    background:
                      spread.isBackCover ||
                      isBackCoverForward ||
                      isBackCoverBackward
                        ? 'transparent'
                        : 'var(--t-surface-raised, white)',
                    borderRadius: '0 2px 2px 0',
                    boxShadow: spread.isCover
                      ? '0 10px 30px rgba(0,0,0,0.2)'
                      : undefined,
                  }}
                >
                  <PageImg
                    page={layoutRight}
                    isMobile={isMobile}
                    isFullscreen={isFullscreen}
                    side={spread.isBackCover || isBackCoverForward || isBackCoverBackward ? undefined : 'right'}
                  />
                  {/* Sombra de lombada (apenas quando o livro está aberto no miolo) */}
                  {!spread.isCover &&
                    !spread.isBackCover &&
                    !isCoverForward &&
                    !isBackCoverBackward && (
                      <div className="book-spine-shadow-left" />
                    )}
                </div>

                {/* ── TURNING LEAF (idêntico ao FJM) ── */}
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
              className="absolute top-1/2 left-2 md:left-6 z-40 flex h-32 w-12 -translate-y-1/2 items-center justify-center rounded-2xl text-ink-muted/50 transition-all hover:scale-105 hover:bg-raised/95 hover:text-action hover:shadow-lg hover:border hover:border-line-subtle active:scale-95 disabled:opacity-10 disabled:pointer-events-none"
              aria-label="Página anterior"
            >
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
            <button
              type="button"
              onClick={goNext}
              disabled={currentSpread >= totalSpreads - 1 || leafVisible}
              className="absolute top-1/2 right-2 md:right-6 z-40 flex h-32 w-12 -translate-y-1/2 items-center justify-center rounded-2xl text-ink-muted/50 transition-all hover:scale-105 hover:bg-raised/95 hover:text-action hover:shadow-lg hover:border hover:border-line-subtle active:scale-95 disabled:opacity-10 disabled:pointer-events-none"
              aria-label="Próxima página"
            >
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>
        )}

        {/* ── PAGE GRID OVERLAY ── */}
        {isGridOpen && pages.length > 0 && (
          <PageGrid
            pages={pages}
            currentPage={
              useSingleMode
                ? currentSpread
                : currentSpread === 0
                  ? 0
                  : spread.isBackCover
                    ? knownTotal - 1
                    : 1 + (currentSpread - 1) * 2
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
              ? currentSpread
              : currentSpread === 0
                ? 0
                : spread.isBackCover
                  ? knownTotal - 1
                  : 1 + (currentSpread - 1) * 2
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
