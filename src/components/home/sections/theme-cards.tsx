import Link from 'next/link';
import type { ThemeCard } from '@/lib/brand/contract';
import { Band, SectionHeader, GRID_COLUMNS } from '@/components/home/band';
import { Carousel, Slide } from '@/components/home/carousel';
import type { SectionOf, SectionContext } from '@/components/home/types';
import { resolveSurface } from '@/lib/brand/surface';
import { parseMediaFraming } from '@/lib/media/framing';

/**
 * Bloco de Cartões Temáticos (theme-cards).
 *
 * Cartões de destino livre com fundo colorido ou degradê, selo, ilustração
 * decorativa em marca d'água e botão próprio com seta.
 */
export function ThemeCards({
  section,
}: {
  section: SectionOf<'theme-cards'>;
  ctx?: SectionContext;
}) {
  if (!section.cards || section.cards.length === 0) return null;

  const display = section.display ?? 'grid';
  const perView = (section.columns ?? 2) as 2 | 3 | 4;

  return (
    <Band section={section}>
      {section.title && (
        <SectionHeader
          title={section.title}
          description={section.description}
          align={section.align}
        />
      )}
      {display === 'carousel' ? (
        <Carousel label={section.title || 'Cartões temáticos'} perView={perView}>
          {section.cards.map((card, idx) => (
            <Slide key={(card.button?.href ?? '') + card.title + idx} perView={perView}>
              <ThemeCardItem card={card} />
            </Slide>
          ))}
        </Carousel>
      ) : (
        <div className={`grid gap-gutter ${GRID_COLUMNS[perView] ?? GRID_COLUMNS[2]}`}>
          {section.cards.map((card, idx) => (
            <ThemeCardItem key={(card.button?.href ?? '') + card.title + idx} card={card} />
          ))}
        </div>
      )}
    </Band>
  );
};

export function ThemeCardItem({ card }: { card: ThemeCard }) {
  const surface = resolveSurface(card.background, card.text);
  const isClickable = card.clickable !== false && Boolean(card.button?.href);

  // Degradê suave automático quando solid (leve variação de luminosidade/opacidade)
  let backgroundStyle: string | undefined;
  if (card.background?.style === 'solid' && surface.background) {
    backgroundStyle = `linear-gradient(135deg, ${surface.background} 0%, ${surface.background}e6 100%)`;
  } else if (surface.background) {
    backgroundStyle = surface.background;
  }

  // Ilustração decorativa em marca d'água
  const { cleanUrl, style: framingStyle } = parseMediaFraming(card.illustration?.src);
  const pos = card.illustrationPosition ?? 'right';
  const posClass =
    pos === 'left'
      ? 'left-0 bottom-0 max-w-[45%] max-h-[70%]'
      : pos === 'bottom-right'
        ? 'right-0 bottom-0 max-w-[50%] max-h-[70%]'
        : 'right-0 top-1/2 -translate-y-1/2 max-w-[45%] max-h-[75%]';

  return (
    <article
      data-testid="theme-card"
      className={`group relative flex h-full min-h-[220px] flex-col overflow-hidden rounded-3xl p-6 sm:p-8 transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-xl ${
        backgroundStyle ? 'border border-[color:var(--surface-line)]' : 'bg-raised border border-line-subtle shadow-xs'
      }`}
      style={
        {
          ...(backgroundStyle ? { background: backgroundStyle } : {}),
          '--surface-ink': surface.ink,
          '--surface-ink-muted': surface.inkMuted,
          '--surface-line': surface.line,
        } as React.CSSProperties
      }
    >
      {/* Ilustração decorativa (marca d'água, aria-hidden, fora da ordem de leitura) */}
      {card.illustration?.src && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute select-none ${posClass} overflow-hidden transition-transform duration-500 ease-out group-hover:scale-105`}
          style={{ opacity: (card.illustrationOpacity ?? 100) / 100 }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={cleanUrl || card.illustration.src}
            alt=""
            loading="lazy"
            style={framingStyle}
            className="h-full w-full object-contain"
          />
        </div>
      )}

      {/* Conteúdo textual */}
      <div className="relative z-10 flex flex-1 flex-col gap-3">
        {(card.showBadge ?? true) && card.badge && (
          <div className="inline-flex items-center gap-1.5 self-start rounded-full px-3 py-1 text-xs font-semibold tracking-wider uppercase border border-[color:var(--surface-line)] bg-[color:var(--surface-ink)]/10 text-[color:var(--surface-ink)] backdrop-blur-xs">
            <span className="size-1.5 rounded-full bg-[color:var(--surface-ink)] opacity-70" />
            <span>{card.badge}</span>
          </div>
        )}

        <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[color:var(--surface-ink)] break-words">
          {card.title}
        </h3>

        {card.description && (
          <p className="text-sm sm:text-base leading-relaxed text-[color:var(--surface-ink-muted)] break-words">
            {card.description}
          </p>
        )}

        {card.button?.href && (
          <div className="mt-auto pt-6">
            <Link
              href={card.button.href}
              target={card.button.external ? '_blank' : undefined}
              rel={card.button.external ? 'noreferrer' : undefined}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-200 ${
                isClickable ? 'after:absolute after:inset-0' : ''
              } ${
                surface.onDark
                  ? 'bg-white/15 text-white hover:bg-white/25 border border-white/20 backdrop-blur-xs shadow-xs'
                  : 'bg-black/5 text-ink hover:bg-black/10 border border-black/10 shadow-xs'
              }`}
            >
              <span>{card.button.label || 'Acessar'}</span>
              <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1">
                →
              </span>
            </Link>
          </div>
        )}
      </div>
    </article>
  );
}
