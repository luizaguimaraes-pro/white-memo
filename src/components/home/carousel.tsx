'use client';

import React, { useCallback, useEffect, useState, useRef } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import { HiChevronLeft as ChevronLeft, HiChevronRight as ChevronRight } from 'react-icons/hi2';

export interface CarouselProps {
  readonly children: React.ReactNode;
  readonly label: string;
  readonly perView?: 2 | 3 | 4 | 5 | 6;
  readonly loop?: boolean;
  readonly autoPlayDelay?: number;
}

export interface SlideProps {
  readonly perView?: 2 | 3 | 4 | 5 | 6;
  readonly children: React.ReactNode;
  readonly className?: string;
}

const SWIPE_THRESHOLD_PX = 45;

const HIDE_ARROWS_BREAKPOINTS: Record<2 | 3 | 4 | 5 | 6, ReadonlyArray<readonly [number, string]>> = {
  2: [[2, 'sm:hidden']],
  3: [[2, 'sm:hidden'], [3, 'lg:hidden']],
  4: [[2, 'sm:hidden'], [3, 'lg:hidden'], [4, 'xl:hidden']],
  5: [[2, 'sm:hidden'], [3, 'md:hidden'], [4, 'lg:hidden'], [5, 'xl:hidden']],
  6: [[2, 'sm:hidden'], [3, 'md:hidden'], [4, 'lg:hidden'], [6, 'xl:hidden']],
};

function getArrowVisibilityClass(total: number, perView: 2 | 3 | 4 | 5 | 6): string {
  const match = HIDE_ARROWS_BREAKPOINTS[perView].find(([maxItems]) => total <= maxItems);
  return match ? match[1] : '';
}

const CAROUSEL_SLIDE_CSS = `
.embla__container > .embla-slide-4 { flex: 0 0 100%; max-width: 100%; min-width: 0; box-sizing: border-box; }
@media (min-width: 640px) { .embla__container > .embla-slide-4 { flex: 0 0 50%; max-width: 50%; } }
@media (min-width: 1024px) { .embla__container > .embla-slide-4 { flex: 0 0 33.333333%; max-width: 33.333333%; } }
@media (min-width: 1280px) { .embla__container > .embla-slide-4 { flex: 0 0 25%; max-width: 25%; } }

.embla__container > .embla-slide-3 { flex: 0 0 100%; max-width: 100%; min-width: 0; box-sizing: border-box; }
@media (min-width: 640px) { .embla__container > .embla-slide-3 { flex: 0 0 50%; max-width: 50%; } }
@media (min-width: 1024px) { .embla__container > .embla-slide-3 { flex: 0 0 33.333333%; max-width: 33.333333%; } }

.embla__container > .embla-slide-2 { flex: 0 0 100%; max-width: 100%; min-width: 0; box-sizing: border-box; }
@media (min-width: 640px) { .embla__container > .embla-slide-2 { flex: 0 0 50%; max-width: 50%; } }

.embla__container > .embla-slide-5 { flex: 0 0 100%; max-width: 100%; min-width: 0; box-sizing: border-box; }
@media (min-width: 640px) { .embla__container > .embla-slide-5 { flex: 0 0 50%; max-width: 50%; } }
@media (min-width: 768px) { .embla__container > .embla-slide-5 { flex: 0 0 33.333333%; max-width: 33.333333%; } }
@media (min-width: 1024px) { .embla__container > .embla-slide-5 { flex: 0 0 25%; max-width: 25%; } }
@media (min-width: 1280px) { .embla__container > .embla-slide-5 { flex: 0 0 20%; max-width: 20%; } }

.embla__container > .embla-slide-6 { flex: 0 0 100%; max-width: 100%; min-width: 0; box-sizing: border-box; }
@media (min-width: 640px) { .embla__container > .embla-slide-6 { flex: 0 0 50%; max-width: 50%; } }
@media (min-width: 768px) { .embla__container > .embla-slide-6 { flex: 0 0 33.333333%; max-width: 33.333333%; } }
@media (min-width: 1024px) { .embla__container > .embla-slide-6 { flex: 0 0 25%; max-width: 25%; } }
@media (min-width: 1280px) { .embla__container > .embla-slide-6 { flex: 0 0 16.666667%; max-width: 16.666667%; } }
`;

function isSlideElement(child: React.ReactNode): boolean {
  if (!React.isValidElement(child)) return false;
  const childType = child.type as { $$isSlide?: boolean; name?: string };
  const childProps = child.props as { perView?: unknown; className?: string };
  return (
    child.type === Slide ||
    childType?.$$isSlide === true ||
    childType?.name === 'Slide' ||
    childProps?.perView !== undefined ||
    Boolean(childProps?.className?.includes('embla-slide'))
  );
}

/**
 * Carrossel padrão do Centro de Memória utilizando Embla Carousel,
 * otimizado em fluidez, proporções e navegação.
 */
export function Carousel({
  children,
  label,
  perView = 4,
  loop = true,
  autoPlayDelay = 5000,
}: CarouselProps): React.JSX.Element {
  const rawChildren = React.Children.toArray(children);
  const total = rawChildren.length;

  const [emblaRef, emblaApi] = useEmblaCarousel(
    { loop: total > 1 ? loop : false, align: 'start', skipSnaps: false },
    total > 1 ? [Autoplay({ delay: autoPlayDelay, stopOnInteraction: true })] : [],
  );

  const [canScroll, setCanScroll] = useState(true);
  const arrowResponsiveClass = getArrowVisibilityClass(total, perView);

  const scrollPrev = useCallback(() => {
    if (emblaApi) emblaApi.scrollPrev();
  }, [emblaApi]);

  const scrollNext = useCallback(() => {
    if (emblaApi) emblaApi.scrollNext();
  }, [emblaApi]);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    const rootWidth = emblaApi.rootNode()?.clientWidth ?? 0;
    if (rootWidth > 0) {
      setCanScroll(emblaApi.scrollSnapList().length > 1);
    }
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    const timer = setTimeout(() => onSelect(), 0);
    emblaApi.on('reInit', onSelect);
    emblaApi.on('select', onSelect);
    emblaApi.on('resize', onSelect);
    return () => {
      clearTimeout(timer);
      emblaApi.off('reInit', onSelect);
      emblaApi.off('select', onSelect);
      emblaApi.off('resize', onSelect);
    };
  }, [emblaApi, onSelect]);

  // Suporte a ResizeObserver para atualizar em mudanças de tamanho de janela
  useEffect(() => {
    const handleResize = () => {
      if (emblaApi) emblaApi.reInit();
    };
    window.addEventListener('resize', handleResize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    if (ro && document.body) {
      ro.observe(document.body);
    }
    return () => {
      window.removeEventListener('resize', handleResize);
      if (ro) ro.disconnect();
    };
  }, [emblaApi]);

  // Teclado
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>): void => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        scrollPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        scrollNext();
      }
    },
    [scrollPrev, scrollNext],
  );

  // Gestos touch adicionais para fallback
  const touchStartXRef = useRef<number | null>(null);
  const touchDeltaXRef = useRef<number>(0);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>): void => {
    touchStartXRef.current = e.touches[0].clientX;
    touchDeltaXRef.current = 0;
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>): void => {
    if (touchStartXRef.current !== null) {
      touchDeltaXRef.current = e.touches[0].clientX - touchStartXRef.current;
    }
  };

  const handleTouchEnd = (): void => {
    if (touchDeltaXRef.current < -SWIPE_THRESHOLD_PX) {
      scrollNext();
    } else if (touchDeltaXRef.current > SWIPE_THRESHOLD_PX) {
      scrollPrev();
    }
    touchStartXRef.current = null;
    touchDeltaXRef.current = 0;
  };

  if (total <= 1) {
    return (
      <div className="relative w-full min-w-0">
        <div className="flex flex-col gap-4 -ml-4 sm:-ml-5">{children}</div>
      </div>
    );
  }

  return (
    <div
      className="group/carousel relative w-full max-w-full min-w-0 py-2 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-action/40 rounded-xl"
      role="region"
      aria-roledescription="carrossel"
      aria-label={label}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <style dangerouslySetInnerHTML={{ __html: CAROUSEL_SLIDE_CSS }} />
      {/* Embla Viewport */}
      <div
        className={`overflow-hidden px-1 ${canScroll ? 'cursor-grab active:cursor-grabbing' : ''}`}
        ref={emblaRef}
      >
        <div className="embla__container -ml-4 sm:-ml-5 flex pt-3 pb-16 -mb-13">
          {React.Children.map(children, (child) => {
            if (!React.isValidElement(child)) return child;
            if (isSlideElement(child)) {
              return React.cloneElement(child as React.ReactElement<SlideProps>, {
                perView: (child.props as SlideProps).perView ?? perView,
              });
            }
            return <Slide perView={perView}>{child}</Slide>;
          })}
        </div>
      </div>

      {/* Botões de Navegação flutuantes (ocultos automaticamente quando todos os itens já cabem na tela) */}
      <button
        type="button"
        onClick={scrollPrev}
        className={`absolute top-1/2 left-1 sm:-left-3 md:-left-5 lg:-left-7 z-20 ${
          canScroll ? 'flex' : 'hidden'
        } ${arrowResponsiveClass} size-9 sm:size-11 md:size-12 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#E5171E] shadow-[0_4px_14px_rgba(0,0,0,0.12)] transition-all duration-300 hover:text-red-700 hover:shadow-[0_6px_20px_rgba(0,0,0,0.18)] hover:scale-105 active:scale-95 cursor-pointer disabled:opacity-0 disabled:pointer-events-none`}
        aria-label="Item anterior"
      >
        <ChevronLeft className="size-5 sm:size-6" />
      </button>

      <button
        type="button"
        onClick={scrollNext}
        className={`absolute top-1/2 right-1 sm:-right-3 md:-right-5 lg:-right-7 z-20 ${
          canScroll ? 'flex' : 'hidden'
        } ${arrowResponsiveClass} size-9 sm:size-11 md:size-12 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#E5171E] shadow-[0_4px_14px_rgba(0,0,0,0.12)] transition-all duration-300 hover:text-red-700 hover:shadow-[0_6px_20px_rgba(0,0,0,0.18)] hover:scale-105 active:scale-95 cursor-pointer disabled:opacity-0 disabled:pointer-events-none`}
        aria-label="Próximo item"
      >
        <ChevronRight className="size-5 sm:size-6" />
      </button>
    </div>
  );
}

/**
 * Slide do carrossel com largura responsiva baseada em perView:
 * 1 por linha em mobile, 2 em tablet,
 * 3 em desktop intermediário (lg) e 4 em desktop grande (xl).
 */
export function Slide({ children, perView = 4, className = '' }: SlideProps): React.JSX.Element {
  const widthClasses =
    perView === 2
      ? 'embla-slide-2 flex-[0_0_100%] max-w-full sm:flex-[0_0_50%] sm:max-w-[50%]'
      : perView === 3
        ? 'embla-slide-3 flex-[0_0_100%] max-w-full sm:flex-[0_0_50%] sm:max-w-[50%] lg:flex-[0_0_33.333%] lg:max-w-[33.333%]'
        : perView === 5
          ? 'embla-slide-5 flex-[0_0_100%] max-w-full sm:flex-[0_0_50%] sm:max-w-[50%] md:flex-[0_0_33.333%] md:max-w-[33.333%] lg:flex-[0_0_25%] lg:max-w-[25%] xl:flex-[0_0_20%] xl:max-w-[20%]'
          : perView === 6
            ? 'embla-slide-6 flex-[0_0_100%] max-w-full sm:flex-[0_0_50%] sm:max-w-[50%] md:flex-[0_0_33.333%] md:max-w-[33.333%] lg:flex-[0_0_25%] lg:max-w-[25%] xl:flex-[0_0_16.666%] xl:max-w-[16.666%]'
            : 'embla-slide-4 flex-[0_0_100%] max-w-full sm:flex-[0_0_50%] sm:max-w-[50%] lg:flex-[0_0_33.333%] lg:max-w-[33.333%] xl:flex-[0_0_25%] xl:max-w-[25%]';

  return (
    <div className={`min-w-0 shrink-0 pl-4 sm:pl-5 ${widthClasses} ${className}`}>
      <div className="w-full min-w-0 h-full flex flex-col">{children}</div>
    </div>
  );
}
(Slide as { $$isSlide?: boolean }).$$isSlide = true;
