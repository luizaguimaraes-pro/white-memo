'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Carrossel horizontal do acervo.
 *
 * Rolagem nativa com `scroll-snap`, não biblioteca. Três razões: o conteúdo
 * continua acessível por teclado e por leitor de tela sem trabalho extra; a
 * home não paga JavaScript de terceiro para exibir cartão; e quem chega pelo
 * celular usa o gesto que já conhece — as setas são um atalho para o mouse,
 * não o único caminho.
 *
 * Os filhos são renderizados no servidor e entram por `children`: o cliente
 * aqui só controla a rolagem.
 */
export function Carousel({
  children,
  label,
  /** Quantos cartões cabem por vez em telas largas. */
  perView = 4,
}: {
  children: React.ReactNode;
  label: string;
  perView?: 2 | 3 | 4 | 5 | 6;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  const [hasOverflow, setHasOverflow] = useState(false);

  const sync = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setHasOverflow(max > 4);
    setAtStart(el.scrollLeft <= 4);
    setAtEnd(el.scrollLeft >= max - 4);
  }, []);

  useEffect(() => {
    sync();
    const el = trackRef.current;
    if (!el) return;
    const observer = new ResizeObserver(sync);
    observer.observe(el);
    return () => observer.disconnect();
  }, [sync]);

  const scrollByPage = (direction: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;

    if (direction === 1) {
      // Se estiver no final (ou muito perto), volta ao início suavemente
      if (el.scrollLeft >= max - 10) {
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        el.scrollBy({ left: el.clientWidth * 0.8, behavior: 'smooth' });
      }
    } else {
      // Se estiver no início (ou muito perto), vai ao final suavemente
      if (el.scrollLeft <= 10) {
        el.scrollTo({ left: max, behavior: 'smooth' });
      } else {
        el.scrollBy({ left: -el.clientWidth * 0.8, behavior: 'smooth' });
      }
    }
    setTimeout(sync, 350);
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
        {children}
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
