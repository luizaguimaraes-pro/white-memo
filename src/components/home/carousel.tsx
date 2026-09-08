'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { HiChevronLeft as ChevronLeft, HiChevronRight as ChevronRight } from 'react-icons/hi2';

export interface CarouselProps {
  readonly children: React.ReactNode;
  readonly label: string;
  readonly perView?: 2 | 3 | 4 | 5 | 6;
}

export interface SlideProps {
  readonly perView?: 2 | 3 | 4 | 5 | 6;
  readonly children: React.ReactNode;
}

interface ArrowProps {
  readonly side: 'left' | 'right';
  readonly disabled: boolean;
  readonly onClick: () => void;
  readonly label: string;
}

const SWIPE_THRESHOLD_PX = 45;

/**
 * Carrossel horizontal contínuo e infinito do acervo com navegação por teclado e gestos touch.
 */
export function Carousel({
  children,
  label,
  perView = 4,
}: CarouselProps): React.JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [cardHeight, setCardHeight] = useState(480);
  const measureContainerRef = useRef<HTMLDivElement>(null);

  // Rastreamento de gestos touch para dispositivos móveis
  const touchStartXRef = useRef<number | null>(null);
  const touchDeltaXRef = useRef<number>(0);

  const rawChildren = React.Children.toArray(children);
  const total = rawChildren.length;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = (): void => setContainerWidth(el.clientWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const numColumns =
    containerWidth === 0
      ? perView
      : containerWidth < 640
        ? 1
        : containerWidth < 1024
          ? Math.min(2, perView)
          : perView;

  const gap = 20;
  const cardWidth = containerWidth > 0 ? (containerWidth - (numColumns - 1) * gap) / numColumns : 280;
  const stride = cardWidth + gap;

  const measureHeights = useCallback((): void => {
    if (!measureContainerRef.current) return;
    const items = measureContainerRef.current.children;
    let max = 0;
    for (let i = 0; i < items.length; i++) {
      const el = items[i] as HTMLElement;
      const h = el.offsetHeight || el.getBoundingClientRect().height;
      if (h > max) max = h;
    }
    if (max > 60) {
      setCardHeight((prev) => (Math.abs(prev - max) > 1 ? Math.ceil(max) : prev));
    }
  }, []);

  useEffect(() => {
    const el = measureContainerRef.current;
    if (!el) return;

    measureHeights();

    const ro = new ResizeObserver(() => {
      measureHeights();
    });
    ro.observe(el);
    for (let i = 0; i < el.children.length; i++) {
      ro.observe(el.children[i]);
    }

    const handleImgLoad = (): void => measureHeights();
    const imgs = el.querySelectorAll('img');
    imgs.forEach((img) => {
      if (!img.complete) {
        img.addEventListener('load', handleImgLoad);
      }
    });

    return () => {
      ro.disconnect();
      imgs.forEach((img) => img.removeEventListener('load', handleImgLoad));
    };
  }, [containerWidth, rawChildren.length, measureHeights]);

  const nextSlide = useCallback((): void => setCurrentIndex((prev) => prev + 1), []);
  const prevSlide = useCallback((): void => setCurrentIndex((prev) => prev - 1), []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>): void => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prevSlide();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        nextSlide();
      }
    },
    [nextSlide, prevSlide],
  );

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
      nextSlide();
    } else if (touchDeltaXRef.current > SWIPE_THRESHOLD_PX) {
      prevSlide();
    }
    touchStartXRef.current = null;
    touchDeltaXRef.current = 0;
  };

  if (total <= 1) {
    return (
      <div className="relative">
        <div className="flex gap-gutter">{children}</div>
      </div>
    );
  }

  const startK = currentIndex - 2;
  const endK = currentIndex + numColumns + 3;
  const visibleSlides = [];
  for (let k = startK; k <= endK; k++) {
    const origIndex = ((k % total) + total) % total;
    visibleSlides.push({
      k,
      child: rawChildren[origIndex],
      left: k * stride,
    });
  }

  return (
    <div
      ref={containerRef}
      className="group/carousel relative py-1 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-action/40 rounded-xl"
      role="region"
      aria-roledescription="carrossel"
      aria-label={label}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Container invisível de medição natural unconstrained com altura zero para não expandir o scroll da página */}
      <div
        ref={measureContainerRef}
        aria-hidden="true"
        className="pointer-events-none invisible absolute left-0 top-0 h-0 max-h-0 -z-50 opacity-0 select-none overflow-hidden"
        style={{ width: `${cardWidth}px`, height: 0, maxHeight: 0 }}
      >
        {rawChildren.map((child, idx) => (
          <div
            key={`measure-${idx}`}
            className="w-full"
            style={{ width: `${cardWidth}px`, height: 'auto', marginBottom: '16px' }}
          >
            {child}
          </div>
        ))}
      </div>

      {/* Esteira com espaço para sombra inferior e headroom para hover */}
      <div className="w-full overflow-hidden px-1 -mx-1">
        <div
          className="relative w-full"
          style={{
            transform: `translateX(-${currentIndex * stride}px)`,
            transition: 'transform 320ms cubic-bezier(0.2, 0.8, 0.2, 1)',
            height: `${cardHeight + 24}px`,
          }}
        >
          {visibleSlides.map(({ k, child, left }) => (
            <div
              key={k}
              style={{
                position: 'absolute',
                left: `${left}px`,
                top: '8px',
                width: `${cardWidth}px`,
                height: `${cardHeight}px`,
              }}
            >
              {child}
            </div>
          ))}
        </div>
      </div>

      <Arrow
        side="left"
        disabled={false}
        onClick={prevSlide}
        label="Item anterior"
      />
      <Arrow
        side="right"
        disabled={false}
        onClick={nextSlide}
        label="Próximo item"
      />
    </div>
  );
}

function Arrow({
  side,
  disabled,
  onClick,
  label,
}: ArrowProps): React.JSX.Element {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={`absolute top-1/2 z-30 flex size-10 md:size-11 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-surface/95 backdrop-blur-md text-ink shadow-raised transition-all hover:bg-action hover:text-on-action hover:border-action hover:scale-110 active:scale-95 disabled:opacity-0 disabled:pointer-events-none cursor-pointer ${
        side === 'left' ? 'left-1 md:-left-5' : 'right-1 md:-right-5'
      }`}
    >
      {side === 'left' ? <ChevronLeft size={22} /> : <ChevronRight size={22} />}
    </button>
  );
}

/**
 * Slide do carrossel.
 */
export function Slide({ children }: SlideProps): React.JSX.Element {
  return <div className="w-full h-full flex flex-col">{children}</div>;
}
