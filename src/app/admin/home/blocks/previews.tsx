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

import { useEffect, useRef, useState } from 'react';
import {
  LuChevronLeft as ChevronLeft,
  LuChevronRight as ChevronRight,
  LuCirclePlay as PlayCircle,
} from 'react-icons/lu';
import { sanitizeRichHtml } from '@/lib/security/sanitize-html';
import { parseMediaFraming } from '@/lib/media/framing';
import type { SectionBadgeIcon, SectionBadgeVariant } from '@/lib/brand/contract';
import { SectionBadge } from '@/components/home/section-badge';

export interface PreviewHeadingProps {
  readonly title?: string;
  readonly description?: string;
  readonly align?: 'left' | 'center' | 'right';
  readonly badge?: string;
  readonly showBadge?: boolean;
  readonly badgeIcon?: SectionBadgeIcon;
  readonly badgeVariant?: SectionBadgeVariant;
  readonly badgeHref?: string;
  readonly action?: { readonly label: string; readonly href: string };
}

export function PreviewHeading({
  title,
  description,
  align,
  badge,
  showBadge,
  badgeIcon,
  badgeVariant,
  badgeHref,
  action,
}: PreviewHeadingProps): React.JSX.Element | null {
  const isBadgeVisible = showBadge !== undefined ? showBadge : Boolean(badge?.trim());
  const effectiveBadge = isBadgeVisible ? (badge?.trim() || undefined) : undefined;

  if (!title && !description && !effectiveBadge && !action) return null;

  if (align === 'center') {
    return (
      <div className="mb-8 flex flex-col items-center text-center">
        {effectiveBadge ? (
          <div className="mb-3">
            <SectionBadge
              text={effectiveBadge}
              icon={badgeIcon}
              variant={badgeVariant}
              href={badgeHref}
            />
          </div>
        ) : (
          <span aria-hidden className="mb-3 block h-1.5 w-12 rounded-pill bg-action" />
        )}
        {title && (
          <h2 className="font-display text-3xl font-extrabold tracking-tight md:text-4xl break-words whitespace-pre-line">
            {title.includes('<br') ? <span dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(title) }} /> : title}
          </h2>
        )}
        {description && (
          <div
            className="prose prose-sm mt-3 mx-auto w-full !max-w-5xl text-ink-muted prose-p:my-1 text-left [&_p]:!text-left"
            dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(description) }}
          />
        )}
        {action && action.label && (
          <span className="mt-5 inline-flex w-fit items-center gap-2 rounded-full bg-[#E7000B] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-red-900/20">
            {action.label.toLowerCase().includes('vídeo') ||
            action.label.toLowerCase().includes('video') ||
            action.href?.includes('#') ? (
              <PlayCircle size={18} strokeWidth={2.5} />
            ) : null}
            {action.label}
          </span>
        )}
      </div>
    );
  }

  if (align === 'right') {
    return (
      <div className="mb-8 flex flex-col items-end text-right">
        {effectiveBadge ? (
          <div className="mb-3">
            <SectionBadge
              text={effectiveBadge}
              icon={badgeIcon}
              variant={badgeVariant}
              href={badgeHref}
            />
          </div>
        ) : (
          <span aria-hidden className="mb-3 block h-1.5 w-12 rounded-pill bg-action" />
        )}
        {title && (
          <h2 className="font-display text-3xl font-extrabold tracking-tight md:text-4xl break-words whitespace-pre-line">
            {title.includes('<br') ? <span dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(title) }} /> : title}
          </h2>
        )}
        {description && (
          <div
            className="prose prose-sm mt-3 max-w-3xl text-ink-muted prose-p:my-1 text-right"
            dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(description) }}
          />
        )}
        {action && action.label && (
          <span className="mt-5 inline-flex w-fit items-center gap-2 rounded-full bg-[#E7000B] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-red-900/20">
            {action.label.toLowerCase().includes('vídeo') ||
            action.label.toLowerCase().includes('video') ||
            action.href?.includes('#') ? (
              <PlayCircle size={18} strokeWidth={2.5} />
            ) : null}
            {action.label}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {effectiveBadge ? (
          <div className="mb-3">
            <SectionBadge
              text={effectiveBadge}
              icon={badgeIcon}
              variant={badgeVariant}
              href={badgeHref}
            />
          </div>
        ) : (
          <span aria-hidden className="mb-3 block h-1 w-10 rounded-pill bg-action" />
        )}
        {title && (
          <h2 className="text-2xl font-bold tracking-tight break-words whitespace-pre-line">
            {title.includes('<br') ? <span dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(title) }} /> : title}
          </h2>
        )}
        {description && (
          <div
            className="prose prose-sm mt-2 max-w-2xl text-ink-muted prose-p:my-1"
            dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(description) }}
          />
        )}
      </div>
      {action && (
        <span className="text-sm font-semibold text-link underline-offset-4">
          {action.label} →
        </span>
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
    eyebrow?: string;
    itemsCount?: number;
  }>;
}) {
  const isCoverOnly = cardStyle === 'cover-only';

  const mockCards: Array<{ title: string; tag: string; items: string; desc: string; image?: string }> = [
    { title: 'Coleção A', tag: 'Categoria 1', items: '42 itens', desc: 'Conteúdo catalogado e organizado nesta coleção.' },
    { title: 'Coleção B', tag: 'Categoria 2', items: '128 itens', desc: 'Conteúdo catalogado e organizado nesta coleção.' },
    { title: 'Coleção C', tag: 'Categoria 3', items: '19 itens', desc: 'Conteúdo catalogado e organizado nesta coleção.' },
    { title: 'Coleção D', tag: 'Categoria 4', items: '64 itens', desc: 'Conteúdo catalogado e organizado nesta coleção.' },
    { title: 'Coleção E', tag: 'Categoria 5', items: '31 itens', desc: 'Conteúdo catalogado e organizado nesta coleção.' },
    { title: 'Coleção F', tag: 'Categoria 6', items: '55 itens', desc: 'Conteúdo catalogado e organizado nesta coleção.' },
  ];

  const items =
    customCards && customCards.length > 0
      ? customCards.map((c, i) => ({
          title: c.title || `Item ${i + 1}`,
          desc: c.description || 'Conteúdo catalogado e organizado nesta coleção.',
          image: c.image?.src,
          tag: c.eyebrow || c.href || 'Coleção',
          items: c.itemsCount !== undefined ? `${c.itemsCount} ${c.itemsCount === 1 ? 'item' : 'itens'}` : 'Destaque',
        }))
      : mockCards.slice(0, Math.max(count, 4));

  const [currentIndex, setCurrentIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => setContainerWidth(el.clientWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const total = items.length;
  const numColumns = columns ?? 4;
  const gap = 16;
  const cardWidth = containerWidth > 0 ? (containerWidth - (numColumns - 1) * gap) / numColumns : 280;
  const stride = cardWidth + gap;

  const nextSlide = () => setCurrentIndex((prev) => prev + 1);
  const prevSlide = () => setCurrentIndex((prev) => prev - 1);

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

  if (display === 'carousel') {
    const startK = currentIndex - 2;
    const endK = currentIndex + numColumns + 3;
    const visibleCards: Array<{ k: number; item: (typeof items)[number]; origIndex: number; left: number }> = [];
    for (let k = startK; k <= endK; k++) {
      const origIndex = ((k % total) + total) % total;
      visibleCards.push({
        k,
        item: items[origIndex],
        origIndex,
        left: k * stride,
      });
    }

    return (
      <div
        ref={containerRef}
        className="group/preview-carousel relative py-1"
        style={{ minHeight: isCoverOnly ? '180px' : '330px' }}
      >
        <div className="w-full overflow-hidden rounded-2xl">
          <div
            className="relative w-full"
            style={{
              transform: `translateX(-${currentIndex * stride}px)`,
              transition: 'transform 320ms cubic-bezier(0.2, 0.8, 0.2, 1)',
              height: isCoverOnly ? '180px' : '330px',
            }}
          >
            {visibleCards.map(({ k, item, origIndex, left }) => {
              const { cleanUrl, style: framingStyle } = parseMediaFraming(item.image);
              return (
                <div
                  key={k}
                  style={{
                    position: 'absolute',
                    left: `${left}px`,
                    top: 0,
                    width: `${cardWidth}px`,
                    height: '100%',
                  }}
                >
                  {isCoverOnly ? (
                    <div className="group flex size-full items-center justify-center p-3 rounded-2xl aspect-[16/10] sm:aspect-[4/3] transition-all hover:scale-105">
                      {item.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={cleanUrl || item.image} alt="" style={framingStyle} className="max-h-full max-w-full object-contain" />
                      ) : (
                        <div className="flex size-full items-center justify-center rounded-xl bg-surface-2 p-3 text-center text-xs font-bold text-ink-muted border border-dashed border-line">
                          {item.title}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="group flex size-full flex-col justify-between overflow-hidden rounded-2xl border border-line bg-surface shadow-xs transition-all hover:shadow-md hover:border-line-strong">
                      <div className="relative aspect-[16/10] w-full bg-gradient-to-br from-surface-2 via-surface-2/80 to-surface-3 flex items-center justify-center overflow-hidden shrink-0">
                        {item.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={cleanUrl || item.image} alt="" style={framingStyle} className="size-full" />
                        ) : (
                          <>
                            <div className="size-9 rounded-full bg-surface/80 backdrop-blur-xs flex items-center justify-center text-ink-muted border border-line-subtle shadow-2xs">
                              <span className="text-xs font-bold">{origIndex + 1}</span>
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
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {total > 1 && (
          <>
            <button
              type="button"
              onClick={prevSlide}
              aria-label="Item anterior"
              className="absolute top-1/2 left-0 md:-left-4 z-30 flex size-9 md:size-10 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-surface/95 backdrop-blur-md text-ink shadow-raised transition-all hover:bg-action hover:text-on-action hover:border-action hover:scale-110 active:scale-95 cursor-pointer"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={nextSlide}
              aria-label="Próximo item"
              className="absolute top-1/2 right-0 md:-right-4 z-30 flex size-9 md:size-10 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-surface/95 backdrop-blur-md text-ink shadow-raised transition-all hover:bg-action hover:text-on-action hover:border-action hover:scale-110 active:scale-95 cursor-pointer"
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
