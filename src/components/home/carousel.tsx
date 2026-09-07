'use client';

import React, { useEffect, useRef, useState } from 'react';
import { HiChevronLeft as ChevronLeft, HiChevronRight as ChevronRight } from 'react-icons/hi2';

/**
 * Carrossel horizontal contínuo e infinito do acervo.
 */
export function Carousel({
  children,
  label,
  perView = 4,
}: {
  children: React.ReactNode;
  label: string;
  perView?: 2 | 3 | 4 | 5 | 6;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [cardHeight, setCardHeight] = useState(360);
  const measureRef = useRef<HTMLDivElement>(null);

  const rawChildren = React.Children.toArray(children);
  const total = rawChildren.length;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => setContainerWidth(el.clientWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (measureRef.current) {
      const h = measureRef.current.offsetHeight;
      if (h > 60 && h !== cardHeight) setCardHeight(h);
    }
  }, [containerWidth, children, cardHeight]);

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

  const nextSlide = () => setCurrentIndex((prev) => prev + 1);
  const prevSlide = () => setCurrentIndex((prev) => prev - 1);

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
      className="group/carousel relative py-1"
      role="region"
      aria-label={label}
    >
      <div className="w-full overflow-hidden rounded-2xl">
        <div
          className="relative w-full"
          style={{
            transform: `translateX(-${currentIndex * stride}px)`,
            transition: 'transform 320ms cubic-bezier(0.2, 0.8, 0.2, 1)',
            height: `${cardHeight}px`,
          }}
        >
          {visibleSlides.map(({ k, child, left }) => (
            <div
              key={k}
              ref={k === currentIndex ? measureRef : undefined}
              style={{
                position: 'absolute',
                left: `${left}px`,
                top: 0,
                width: `${cardWidth}px`,
                height: '100%',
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
}: {
  side: 'left' | 'right';
  disabled: boolean;
  onClick: () => void;
  label: string;
}) {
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
export function Slide({ children }: { perView?: 2 | 3 | 4 | 5 | 6; children: React.ReactNode }) {
  return <div className="w-full h-full">{children}</div>;
}
