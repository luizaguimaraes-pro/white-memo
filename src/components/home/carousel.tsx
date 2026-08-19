'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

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
  perView?: 2 | 3 | 4 | 5;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(true);

  const sync = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setAtStart(el.scrollLeft <= 1);
    // Margem de 1px: zoom do navegador produz fração e travaria a seta ativa.
    setAtEnd(el.scrollLeft >= max - 1);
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
    el.scrollBy({ left: direction * el.clientWidth * 0.9, behavior: 'smooth' });
  };

  // Sem transbordo não há o que navegar: esconder as setas evita o controle
  // morto que sobra quando a coleção tem menos itens que a largura da tela.
  const overflows = !(atStart && atEnd);

  return (
    <div className="group/carousel relative">
      <div
        ref={trackRef}
        onScroll={sync}
        role="region"
        aria-label={label}
        tabIndex={0}
        className="carousel-track flex snap-x snap-mandatory gap-gutter overflow-x-auto scroll-smooth pb-2"
      >
        {children}
      </div>

      {overflows && (
        <>
          <Arrow
            side="left"
            disabled={atStart}
            onClick={() => scrollByPage(-1)}
            label="Anterior"
            perView={perView}
          />
          <Arrow
            side="right"
            disabled={atEnd}
            onClick={() => scrollByPage(1)}
            label="Próximo"
            perView={perView}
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
  perView: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={`absolute top-1/2 z-10 hidden size-11 -translate-y-1/2 items-center justify-center rounded-pill border border-line-subtle bg-raised text-ink shadow-overlay transition-opacity md:flex ${
        side === 'left' ? '-left-3 lg:-left-5' : '-right-3 lg:-right-5'
      } ${disabled ? 'pointer-events-none opacity-0' : 'opacity-0 group-hover/carousel:opacity-100 focus-visible:opacity-100'}`}
    >
      <svg aria-hidden viewBox="0 0 20 20" className="size-5" fill="currentColor">
        {side === 'left' ? (
          <path d="M12.5 4 7 10l5.5 6 1.2-1.2L9.4 10l4.3-4.8z" />
        ) : (
          <path d="M7.5 4 13 10l-5.5 6-1.2-1.2L10.6 10 6.3 5.2z" />
        )}
      </svg>
    </button>
  );
}

/**
 * Slide do carrossel. A largura é responsiva porque um cartão de acervo com
 * 25% da tela num celular vira ilegível.
 */
export function Slide({ perView = 4, children }: { perView?: 2 | 3 | 4 | 5; children: React.ReactNode }) {
  const width =
    perView === 2
      ? 'basis-[85%] sm:basis-[60%] lg:basis-[calc(50%-var(--t-space-gutter)/2)]'
      : perView === 3
        ? 'basis-[85%] sm:basis-[48%] lg:basis-[calc(33.333%-var(--t-space-gutter)*2/3)]'
        : perView === 5
          ? 'basis-[85%] sm:basis-[48%] lg:basis-[calc(33.333%-var(--t-space-gutter)*2/3)] xl:basis-[calc(20%-var(--t-space-gutter)*4/5)]'
          : 'basis-[85%] sm:basis-[48%] lg:basis-[calc(33.333%-var(--t-space-gutter)*2/3)] xl:basis-[calc(25%-var(--t-space-gutter)*3/4)]';

  return <div className={`min-w-0 shrink-0 grow-0 snap-start ${width}`}>{children}</div>;
}
