'use client';

/**
 * Peças da prévia do construtor.
 *
 * A prévia é aproximação deliberada, não a home de verdade: as seções reais
 * são componentes de servidor que consultam o acervo pelo Prisma, e arrastá-las
 * para o editor levaria o cliente Prisma para o pacote do navegador.
 *
 * Por isso o conteúdo aparece como esqueleto cinza em vez de itens inventados.
 * Um cartão falso com título plausível faria o curador conferir o layout contra
 * um acervo que não existe — e ele só descobriria a diferença ao publicar.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { parseMediaFraming } from '@/lib/media/framing';

export function PreviewHeading({
  title,
  description,
  align,
}: {
  title?: string;
  description?: string;
  align?: 'left' | 'center';
}) {
  if (!title && !description) return null;
  const centered = align === 'center';

  return (
    <div className={`mb-8 flex flex-col ${centered ? 'items-center text-center' : ''}`}>
      <span aria-hidden className="mb-3 block h-1 w-10 rounded-pill bg-action" />
      {title && (
        <h2
          className={
            centered
              ? 'font-display text-3xl font-extrabold tracking-tight md:text-4xl'
              : 'text-2xl font-bold tracking-tight'
          }
        >
          {title}
        </h2>
      )}
      {description && (
        <div
          className="prose prose-sm mt-2 max-w-2xl text-ink-muted prose-p:my-1"
          dangerouslySetInnerHTML={{ __html: description }}
        />
      )}
    </div>
  );
}

export function CardGridPreview({
  count = 4,
  columns,
  display = 'grid',
  cardStyle = 'card',
  customCards,
}: {
  count?: number;
  columns?: number;
  display?: 'grid' | 'carousel';
  cardStyle?: 'card' | 'cover-only';
  customCards?: Array<{
    title: string;
    description?: string;
    href?: string;
    image?: { src: string; alt?: string };
  }>;
}) {
  const isCoverOnly = cardStyle === 'cover-only';
  const shouldLoop = items.length > 1;
  const loopItems = shouldLoop ? [...items, ...items, ...items] : items;

  const initializedRef = useRef(false);
  const isResettingRef = useRef(false);

  const sync = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setHasOverflow(max > 4);

    if (!shouldLoop || isResettingRef.current) return;

    const oneThird = el.scrollWidth / 3;
    if (oneThird <= 0) return;

    // Se avançou além do segundo terço, reposiciona para o primeiro terço instantaneamente
    if (el.scrollLeft >= 2 * oneThird - 20) {
      isResettingRef.current = true;
      el.scrollLeft = el.scrollLeft - oneThird;
      setTimeout(() => {
        isResettingRef.current = false;
      }, 50);
    } else if (el.scrollLeft <= oneThird - el.clientWidth + 20) {
      // Se recuou antes do terço central, avança para o terço central instantaneamente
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
    el.scrollBy({ left: direction * (el.clientWidth * 0.75), behavior: 'smooth' });
  };

  const cols =
    columns === 2
      ? 'sm:grid-cols-2'
      : columns === 3
        ? 'sm:grid-cols-2 lg:grid-cols-3'
        : columns === 5
          ? 'sm:grid-cols-2 lg:grid-cols-5'
          : columns === 6
            ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6'
            : 'sm:grid-cols-2 lg:grid-cols-4';

  const mockCards: Array<{ title: string; tag: string; items: string; desc: string; image?: string }> = [
    { title: 'Coleção A', tag: 'Categoria 1', items: '42 itens', desc: 'Conteúdo catalogado e organizado nesta coleção.' },
    { title: 'Coleção B', tag: 'Categoria 2', items: '128 itens', desc: 'Conteúdo catalogado e organizado nesta coleção.' },
    { title: 'Coleção C', tag: 'Categoria 3', items: '19 itens', desc: 'Conteúdo catalogado e organizado nesta coleção.' },
    { title: 'Coleção D', tag: 'Categoria 4', items: '64 itens', desc: 'Conteúdo catalogado e organizado nesta coleção.' },
    { title: 'Coleção E', tag: 'Categoria 5', items: '31 itens', desc: 'Conteúdo catalogado e organizado nesta coleção.' },
    { title: 'Coleção F', tag: 'Categoria 6', items: '55 itens', desc: 'Conteúdo catalogado e organizado nesta coleção.' },
  ];

  // Largura do item no carrossel proporcional às colunas da grade
  const itemWidth =
    columns === 2
      ? 'w-[85%] sm:w-[calc(50%-0.5rem)]'
      : columns === 3
        ? 'w-[85%] sm:w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.67rem)]'
        : columns === 5
          ? 'w-[85%] sm:w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.67rem)] xl:w-[calc(20%-0.8rem)]'
          : columns === 6
            ? 'w-[85%] sm:w-[calc(50%-0.5rem)] md:w-[calc(33.333%-0.67rem)] lg:w-[calc(16.666%-0.83rem)]'
            : 'w-[85%] sm:w-[calc(50%-0.5rem)] lg:w-[calc(25%-0.75rem)]';

  if (display === 'carousel') {
    return (
      <div className="group/preview-carousel relative">
        <div
          ref={trackRef}
          onScroll={sync}
          className="flex gap-4 overflow-x-auto scroll-smooth pb-3 pt-1 scrollbar-none"
        >
          {loopItems.map((item, index) => {
            const { cleanUrl, style: framingStyle } = parseMediaFraming(item.image);
            if (isCoverOnly) {
              return (
                <div
                  key={index}
                  className={`group flex shrink-0 items-center justify-center p-3 rounded-2xl aspect-[16/10] sm:aspect-[4/3] transition-all hover:scale-105 ${itemWidth}`}
                >
                  {item.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={cleanUrl || item.image} alt="" style={framingStyle} className="max-h-full max-w-full object-contain" />
                  ) : (
                    <div className="flex size-full items-center justify-center rounded-xl bg-surface-2 p-3 text-center text-xs font-bold text-ink-muted border border-dashed border-line">
                      {item.title}
                    </div>
                  )}
                </div>
              );
            }
            return (
              <div
                key={index}
                className={`group flex shrink-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-xs transition-all hover:shadow-md hover:border-line-strong ${itemWidth}`}
              >
                <div className="relative aspect-[16/10] w-full bg-gradient-to-br from-surface-2 via-surface-2/80 to-surface-3 flex items-center justify-center overflow-hidden">
                  {item.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={cleanUrl || item.image} alt="" style={framingStyle} className="size-full" />
                  ) : (
                    <>
                      <div className="size-9 rounded-full bg-surface/80 backdrop-blur-xs flex items-center justify-center text-ink-muted border border-line-subtle shadow-2xs">
                        <span className="text-xs font-bold">{index + 1}</span>
                      </div>
                      <span className="absolute bottom-2.5 left-3 rounded-md bg-surface/90 backdrop-blur-xs px-2 py-0.5 text-[10px] font-semibold text-ink-muted border border-line-subtle truncate max-w-[80%]">
                        {item.tag}
                      </span>
                    </>
                  )}
                </div>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <h3 className="text-sm font-bold tracking-tight text-ink line-clamp-1">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-[11px] text-ink-muted line-clamp-2 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-line-subtle pt-2.5 text-[10px] font-medium text-ink-muted">
                    <span>{item.items}</span>
                    <span className="text-action font-semibold">Acessar →</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {hasOverflow && (
          <>
            <button
              type="button"
              onClick={() => scrollByPage(-1)}
              disabled={false}
              aria-label="Item anterior"
              className="absolute top-1/2 left-0 md:-left-3 z-20 flex size-9 md:size-10 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-surface/95 backdrop-blur-md text-ink shadow-md transition-all hover:bg-action hover:text-on-action hover:border-action hover:scale-105 active:scale-95 cursor-pointer"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => scrollByPage(1)}
              disabled={false}
              aria-label="Próximo item"
              className="absolute top-1/2 right-0 md:-right-3 z-20 flex size-9 md:size-10 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-surface/95 backdrop-blur-md text-ink shadow-md transition-all hover:bg-action hover:text-on-action hover:border-action hover:scale-105 active:scale-95 cursor-pointer"
            >
              <ChevronRight size={18} />
            </button>
          </>
        )}
      </div>
    );
  }

  return (
    <div className={`grid gap-5 md:gap-6 ${cols}`}>
      {items.map((item, index) => {
        const { cleanUrl, style: framingStyle } = parseMediaFraming(item.image);
        if (isCoverOnly) {
          return (
            <div
              key={index}
              className="group flex aspect-[16/10] sm:aspect-[4/3] w-full items-center justify-center p-3 rounded-2xl transition-all hover:scale-105"
            >
              {item.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={cleanUrl || item.image} alt="" style={framingStyle} className="max-h-full max-w-full object-contain" />
              ) : (
                <div className="flex size-full items-center justify-center rounded-xl bg-surface-2 p-3 text-center text-xs font-bold text-ink-muted border border-dashed border-line">
                  {item.title}
                </div>
              )}
            </div>
          );
        }
        return (
          <div
            key={index}
            className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-xs transition-all hover:shadow-md hover:border-line-strong"
          >
            <div className="relative aspect-[16/10] w-full bg-gradient-to-br from-surface-2 via-surface-2/80 to-surface-3 flex items-center justify-center overflow-hidden">
              {item.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={cleanUrl || item.image} alt="" style={framingStyle} className="size-full" />
              ) : (
                <>
                  <div className="size-9 rounded-full bg-surface/80 backdrop-blur-xs flex items-center justify-center text-ink-muted border border-line-subtle shadow-2xs">
                    <span className="text-xs font-bold">{index + 1}</span>
                  </div>
                  <span className="absolute bottom-2.5 left-3 rounded-md bg-surface/90 backdrop-blur-xs px-2 py-0.5 text-[10px] font-semibold text-ink-muted border border-line-subtle truncate max-w-[80%]">
                    {item.tag}
                  </span>
                </>
              )}
            </div>
            <div className="flex flex-1 flex-col justify-between p-4">
              <div>
                <h3 className="text-sm font-bold tracking-tight text-ink line-clamp-1">
                  {item.title}
                </h3>
                <p className="mt-1 text-[11px] text-ink-muted line-clamp-2 leading-relaxed">
                  {item.desc}
                </p>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-line-subtle pt-2.5 text-[10px] font-medium text-ink-muted">
                <span>{item.items}</span>
                <span className="text-action font-semibold">Acessar →</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function PreviewBand({
  children,
  bordered = true,
}: {
  children: React.ReactNode;
  bordered?: boolean;
}) {
  return (
    <section className={`container-memo py-12 ${bordered ? 'border-t border-line-subtle' : ''}`}>
      {children}
    </section>
  );
}

/** Aviso de campo obrigatório em branco, visível na própria prévia. */
export function PreviewMissing({ children }: { children: React.ReactNode }) {
  return (
    <div className="container-memo my-8 rounded-card border border-dashed border-line bg-surface-2 p-8 text-center text-sm text-ink-muted">
      {children}
    </div>
  );
}
