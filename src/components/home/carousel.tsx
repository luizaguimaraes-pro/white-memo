'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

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
  const trackRef = useRef<HTMLDivElement>(null);
  const [hasOverflow, setHasOverflow] = useState(false);
  const initializedRef = useRef(false);
  const isResettingRef = useRef(false);

  const rawChildren = React.Children.toArray(children);
  const shouldLoop = rawChildren.length > 1;

  // Triplicamos os itens para garantir faixa contínua infinita sem reversão brusca
  const renderedChildren = shouldLoop
    ? [
        ...rawChildren.map((child, i) =>
          React.isValidElement(child) ? React.cloneElement(child, { key: `loop-prev-${child.key || i}` }) : child,
        ),
        ...rawChildren.map((child, i) =>
          React.isValidElement(child) ? React.cloneElement(child, { key: `loop-mid-${child.key || i}` }) : child,
        ),
        ...rawChildren.map((child, i) =>
          React.isValidElement(child) ? React.cloneElement(child, { key: `loop-next-${child.key || i}` }) : child,
        ),
      ]
    : children;

  const sync = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setHasOverflow(max > 4);

    if (!shouldLoop || isResettingRef.current) return;

    const oneThird = el.scrollWidth / 3;
    if (oneThird <= 0) return;

    // Se passou do meio para o bloco final, reposiciona para o bloco do meio instantaneamente
    if (el.scrollLeft >= 2 * oneThird - 20) {
      isResettingRef.current = true;
      el.scrollLeft = el.scrollLeft - oneThird;
      setTimeout(() => {
        isResettingRef.current = false;
      }, 50);
    } else if (el.scrollLeft <= oneThird - el.clientWidth + 20) {
      // Se voltou antes do bloco do meio, avança para o bloco do meio instantaneamente
      isResettingRef.current = true;
      el.scrollLeft = el.scrollLeft + oneThird;
      setTimeout(() => {
        isResettingRef.current = false;
      }, 50);
    }
  }, [shouldLoop]);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    // Posiciona inicialmente no conjunto central (bloco 2)
    if (shouldLoop && !initializedRef.current && el.scrollWidth > el.clientWidth) {
      const oneThird = el.scrollWidth / 3;
      el.scrollLeft = oneThird;
      initializedRef.current = true;
    }

    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(el);
    return () => observer.disconnect();
  }, [sync, shouldLoop]);

  const scrollByPage = (direction: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    const scrollAmount = el.clientWidth * 0.8;
    el.scrollBy({ left: direction * scrollAmount, behavior: 'smooth' });
  };

  return (
    <div className="group/carousel relative">
      <div
        ref={trackRef}
        onScroll={sync}
        role="region"
        aria-label={label}
        tabIndex={0}
        className="carousel-track flex snap-x snap-mandatory gap-gutter overflow-x-auto scroll-smooth pb-3 pt-1"
      >
        {renderedChildren}
      </div>

      {hasOverflow && (
        <>
          <Arrow
            side="left"
            disabled={false}
            onClick={() => scrollByPage(-1)}
            label="Item anterior"
          />
          <Arrow
            side="right"
            disabled={false}
            onClick={() => scrollByPage(1)}
            label="Próximo item"
          />
        </>
      )}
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
      className={`absolute top-1/2 z-20 flex size-10 md:size-11 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-surface/95 backdrop-blur-md text-ink shadow-md transition-all hover:bg-action hover:text-on-action hover:border-action hover:scale-105 active:scale-95 disabled:opacity-0 disabled:pointer-events-none cursor-pointer ${
        side === 'left' ? 'left-1 md:-left-4 lg:-left-5' : 'right-1 md:-right-4 lg:-right-5'
      }`}
    >
      {side === 'left' ? <ChevronLeft size={22} /> : <ChevronRight size={22} />}
    </button>
  );
}

/**
 * Slide do carrossel. Exibe 1 cartão por vez no celular (basis-full)
 * e escala de forma responsiva conforme a tela cresce.
 */
export function Slide({ perView = 4, children }: { perView?: 2 | 3 | 4 | 5 | 6; children: React.ReactNode }) {
  const width =
    perView === 2
      ? 'basis-full sm:basis-[calc(50%-var(--t-space-gutter)/2)]'
      : perView === 3
        ? 'basis-full sm:basis-[calc(50%-var(--t-space-gutter)/2)] lg:basis-[calc(33.333%-var(--t-space-gutter)*2/3)]'
        : perView === 5
          ? 'basis-full sm:basis-[calc(50%-var(--t-space-gutter)/2)] lg:basis-[calc(33.333%-var(--t-space-gutter)*2/3)] xl:basis-[calc(20%-var(--t-space-gutter)*4/5)]'
          : perView === 6
            ? 'basis-full sm:basis-[calc(50%-var(--t-space-gutter)/2)] md:basis-[calc(33.333%-var(--t-space-gutter)*2/3)] lg:basis-[calc(16.666%-var(--t-space-gutter)*5/6)]'
            : 'basis-full sm:basis-[calc(50%-var(--t-space-gutter)/2)] lg:basis-[calc(25%-var(--t-space-gutter)*3/4)]';

  return <div className={`min-w-0 shrink-0 grow-0 snap-start h-full ${width}`}>{children}</div>;
}
