import Link from 'next/link';
import type { ThemeCard } from '@/lib/brand/contract';
import { Band, SectionHeader, GRID_COLUMNS } from '@/components/home/band';
import { Carousel, Slide } from '@/components/home/carousel';
import type { SectionOf, SectionContext } from '@/components/home/types';
import { resolveSurface } from '@/lib/brand/surface';
import { parseMediaFraming } from '@/lib/media/framing';
import { sanitizeRichHtml } from '@/lib/security/sanitize-html';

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

  const hasHeader = Boolean(
    section.title ||
    section.description ||
    (section.showBadge !== false && section.badge?.trim())
  );

  return (
    <Band section={section}>
      {hasHeader && (
        <SectionHeader
          title={section.title}
          description={section.description}
          align={section.align}
          badge={section.badge}
          showBadge={section.showBadge}
          badgeIcon={section.badgeIcon}
          badgeVariant={section.badgeVariant}
          badgeHref={section.badgeHref}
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
        <div className={`grid gap-4 sm:gap-5 lg:gap-6 ${GRID_COLUMNS[perView] ?? GRID_COLUMNS[2]}`}>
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

  // Ilustração / Imagem decorativa ou ao lado
  const { cleanUrl, style: framingStyle } = parseMediaFraming(card.illustration?.src);
  const hasIllustration = Boolean(card.illustration?.src);
  const imageLayout = card.imageLayout ?? 'side';
  const mobileLayout = card.mobileLayout ?? 'side';
  const pos = card.illustrationPosition ?? 'right';
  const opacity = (card.illustrationOpacity ?? 100) / 100;
  const imageWidth = card.imageWidth ?? 'md';
  const imageAlign = card.imageAlign ?? 'start';

  const posClass =
    pos === 'left'
      ? 'left-4 sm:left-6 md:left-8 bottom-4 sm:bottom-6 max-w-[45%] max-h-[75%]'
      : pos === 'bottom-right'
        ? 'right-4 sm:right-6 md:right-8 bottom-4 sm:bottom-6 max-w-[50%] max-h-[75%]'
        : 'right-4 sm:right-6 md:right-8 top-1/2 -translate-y-1/2 max-w-[40%] sm:max-w-[45%] max-h-[75%]';

  const sideWidthClass =
    imageWidth === 'sm'
      ? 'w-[24%] min-w-[65px] max-w-[100px] sm:w-28 md:w-36 lg:w-40'
      : imageWidth === 'lg'
        ? 'w-[40%] min-w-[95px] max-w-[180px] sm:w-44 md:max-w-[200px]'
        : imageWidth === 'xl'
          ? 'w-[46%] min-w-[110px] max-w-[220px] sm:w-48 md:max-w-[220px]'
          : 'w-[32%] min-w-[85px] max-w-[140px] sm:w-36 md:max-w-[160px]';

  const sideImageHeightClass =
    mobileLayout === 'stack'
      ? imageWidth === 'xl'
        ? 'max-h-[175px] sm:max-h-[240px] md:max-h-[280px] w-auto sm:w-full'
        : imageWidth === 'lg'
          ? 'max-h-[145px] sm:max-h-[210px] md:max-h-[250px] w-auto sm:w-full'
          : imageWidth === 'sm'
            ? 'max-h-[85px] sm:max-h-[140px] md:max-h-[170px] w-auto sm:w-full'
            : 'max-h-[115px] sm:max-h-[180px] md:max-h-[220px] w-auto sm:w-full'
      : imageWidth === 'xl'
        ? 'max-h-[160px] sm:max-h-[240px] md:max-h-[280px] w-full'
        : imageWidth === 'lg'
          ? 'max-h-[135px] sm:max-h-[210px] md:max-h-[250px] w-full'
          : imageWidth === 'sm'
            ? 'max-h-[85px] sm:max-h-[140px] md:max-h-[170px] w-full'
            : 'max-h-[110px] sm:max-h-[180px] md:max-h-[220px] w-full';

  const stackedImageHeightClass =
    imageWidth === 'xl'
      ? 'max-h-[160px] sm:max-h-[220px]'
      : imageWidth === 'lg'
        ? 'max-h-[130px] sm:max-h-[175px]'
        : imageWidth === 'sm'
          ? 'max-h-[75px] sm:max-h-[110px]'
          : 'max-h-[100px] sm:max-h-[135px]';

  const btnVariant = card.button?.variant ?? 'auto';
  const buttonStyleClass =
    btnVariant === 'solid'
      ? surface.onDark
        ? 'bg-white text-[#A11E1E] hover:bg-white/95 shadow-md group-hover:shadow-lg font-bold text-xs uppercase tracking-wider'
        : 'bg-action text-on-action hover:bg-action-hover shadow-md group-hover:shadow-lg font-bold text-xs uppercase tracking-wider'
      : btnVariant === 'outline'
        ? surface.onDark
          ? 'border-2 border-white/60 text-white hover:bg-white/10 font-bold text-xs uppercase tracking-wider'
          : 'border-2 border-[color:var(--surface-line)] text-[color:var(--surface-ink)] hover:bg-black/5 font-bold text-xs uppercase tracking-wider'
        : surface.onDark
          ? 'bg-white/15 text-white hover:bg-white/25 border border-white/20 backdrop-blur-xs shadow-xs text-sm font-semibold'
          : 'bg-black/5 text-ink hover:bg-black/10 border border-black/10 shadow-xs text-sm font-semibold';

  return (
    <article
      data-testid="theme-card"
      className={`group relative flex h-full min-h-[220px] flex-col overflow-hidden rounded-3xl p-4 sm:p-7 md:p-8 transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-xl ${
        isClickable ? 'cursor-pointer' : ''
      } ${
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
      {isClickable && card.button?.href && (
        <Link
          href={card.button.href}
          target={card.button.external ? '_blank' : undefined}
          rel={card.button.external ? 'noreferrer' : undefined}
          tabIndex={-1}
          aria-hidden="true"
          className="absolute inset-0 z-20"
        />
      )}
      {/* 1. Layout: NO TOPO (Stacked Top) */}
      {imageLayout === 'top' && hasIllustration ? (
        <div className="relative z-10 flex flex-1 flex-col justify-between gap-4">
          <div className="space-y-3">
            {/* Arte destacada no topo com proporção generosa */}
            <div
              aria-hidden="true"
              className="shrink-0 flex items-center justify-start transition-transform duration-500 ease-out group-hover:scale-105"
              style={{ opacity }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={cleanUrl || card.illustration!.src}
                alt={card.illustration?.alt || ''}
                loading="lazy"
                style={framingStyle}
                className={`${stackedImageHeightClass} w-auto object-contain drop-shadow-sm select-none pointer-events-none`}
              />
            </div>

            {(card.showBadge ?? true) && card.badge && (
              <div className="inline-flex items-center gap-1.5 self-start rounded-full px-2.5 py-0.5 sm:px-3 sm:py-1 text-[11px] sm:text-xs font-semibold tracking-wider uppercase border border-[color:var(--surface-line)] bg-[color:var(--surface-ink)]/10 text-[color:var(--surface-ink)] backdrop-blur-xs">
                <span className="size-1.5 rounded-full bg-[color:var(--surface-ink)] opacity-70" />
                <span>{card.badge}</span>
              </div>
            )}

            <h3 className="font-display text-xl sm:text-2xl md:text-3xl font-bold tracking-tight text-[color:var(--surface-ink)] break-words">
              {card.title}
            </h3>

            {card.description && (
              <p className="text-sm leading-relaxed text-[color:var(--surface-ink-muted)] break-words">
                {card.description}
              </p>
            )}
          </div>

          {/* Botão */}
          {card.button?.href && (
            <div className="mt-auto pt-3">
              <Link
                href={card.button.href}
                target={card.button.external ? '_blank' : undefined}
                rel={card.button.external ? 'noreferrer' : undefined}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 transition-all duration-200 ${
                  isClickable ? 'after:absolute after:inset-0' : ''
                } ${buttonStyleClass}`}
              >
                <span>{card.button.label || 'Acessar'}</span>
                <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1">
                  →
                </span>
              </Link>
            </div>
          )}
        </div>
      ) : imageLayout === 'bottom' && hasIllustration ? (
        /* 2. Layout: NO RODAPÉ (Stacked Bottom) */
        <div className="relative z-10 flex flex-1 flex-col justify-between gap-4">
          <div className="space-y-3">
            {(card.showBadge ?? true) && card.badge && (
              <div className="inline-flex items-center gap-1.5 self-start rounded-full px-2.5 py-0.5 sm:px-3 sm:py-1 text-[11px] sm:text-xs font-semibold tracking-wider uppercase border border-[color:var(--surface-line)] bg-[color:var(--surface-ink)]/10 text-[color:var(--surface-ink)] backdrop-blur-xs">
                <span className="size-1.5 rounded-full bg-[color:var(--surface-ink)] opacity-70" />
                <span>{card.badge}</span>
              </div>
            )}

            <h3 className="font-display text-xl sm:text-2xl md:text-3xl font-bold tracking-tight text-[color:var(--surface-ink)] break-words">
              {card.title}
            </h3>

            {card.description && (
              <p className="text-sm leading-relaxed text-[color:var(--surface-ink-muted)] break-words">
                {card.description}
              </p>
            )}

            <div
              aria-hidden="true"
              className="shrink-0 flex items-center justify-start pt-2 transition-transform duration-500 ease-out group-hover:scale-105"
              style={{ opacity }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={cleanUrl || card.illustration!.src}
                alt={card.illustration?.alt || ''}
                loading="lazy"
                style={framingStyle}
                className={`${stackedImageHeightClass} w-auto object-contain drop-shadow-sm select-none pointer-events-none`}
              />
            </div>
          </div>

          {/* Botão */}
          {card.button?.href && (
            <div className="mt-auto pt-3">
              <Link
                href={card.button.href}
                target={card.button.external ? '_blank' : undefined}
                rel={card.button.external ? 'noreferrer' : undefined}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 transition-all duration-200 ${
                  isClickable ? 'after:absolute after:inset-0' : ''
                } ${buttonStyleClass}`}
              >
                <span>{card.button.label || 'Acessar'}</span>
                <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1">
                  →
                </span>
              </Link>
            </div>
          )}
        </div>
      ) : imageLayout === 'side' && hasIllustration ? (
        /* 3. Layout: AO LADO (com selo destacado no topo e proporção ajustada para celular e desktop) */
        <div className="relative z-10 flex flex-1 flex-col justify-between gap-2.5 sm:gap-4">
          {/* Selo no topo da superfície */}
          {(card.showBadge ?? true) && card.badge && (
            <div className="inline-flex items-center gap-1.5 self-start rounded-full px-2.5 py-0.5 sm:px-3 sm:py-1 text-[11px] sm:text-xs font-semibold tracking-wider uppercase border border-[color:var(--surface-line)] bg-[color:var(--surface-ink)]/10 text-[color:var(--surface-ink)] backdrop-blur-xs">
              <span className="size-1.5 rounded-full bg-[color:var(--surface-ink)] opacity-70" />
              <span>{card.badge}</span>
            </div>
          )}

          <div
            className={`flex gap-3 sm:gap-4 md:gap-5 ${
              mobileLayout === 'stack' ? 'flex-col' : ''
            } ${
              imageAlign === 'center' ? 'items-center' : 'items-start'
            } ${
              pos === 'left'
                ? mobileLayout === 'stack'
                  ? 'sm:flex-row-reverse'
                  : 'flex-row-reverse'
                : mobileLayout === 'stack'
                  ? 'sm:flex-row'
                  : 'flex-row'
            }`}
          >
            {/* Coluna textual */}
            <div className="flex-1 min-w-0 flex flex-col gap-1.5 sm:gap-2.5">
              <h3 className="font-display text-base sm:text-xl md:text-2xl font-bold tracking-tight text-[color:var(--surface-ink)] leading-snug break-words [overflow-wrap:anywhere] whitespace-pre-line">
                {card.title.includes('<br') ? (
                  <span dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(card.title) }} />
                ) : (
                  card.title
                )}
              </h3>

              {card.description && (
                <p className="text-xs sm:text-sm leading-relaxed text-[color:var(--surface-ink-muted)] break-words [overflow-wrap:anywhere]">
                  {card.description}
                </p>
              )}
            </div>

            {/* Imagem ao lado (alinhada ao topo com o título para máxima harmonia visual) */}
            <div
              aria-hidden="true"
              className={`shrink-0 ${
                mobileLayout === 'stack'
                  ? 'order-first sm:order-none max-h-[180px] sm:max-h-none flex items-center justify-start sm:justify-center'
                  : 'flex items-start justify-center pt-0.5'
              } ${sideWidthClass} transition-transform duration-500 ease-out group-hover:scale-105`}
              style={{ opacity }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={cleanUrl || card.illustration!.src}
                alt={card.illustration?.alt || ''}
                loading="lazy"
                style={framingStyle}
                className={`${sideImageHeightClass} h-auto object-contain drop-shadow-sm select-none pointer-events-none`}
              />
            </div>
          </div>

          {/* Botão */}
          {card.button?.href && (
            <div className="mt-auto pt-3 sm:pt-4">
              <Link
                href={card.button.href}
                target={card.button.external ? '_blank' : undefined}
                rel={card.button.external ? 'noreferrer' : undefined}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 transition-all duration-200 ${
                  isClickable ? 'after:absolute after:inset-0' : ''
                } ${buttonStyleClass}`}
              >
                <span>{card.button.label || 'Acessar'}</span>
                <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1">
                  →
                </span>
              </Link>
            </div>
          )}
        </div>
      ) : (
        /* Disposição sobreposta: marca d'água / fundo */
        <>
          {hasIllustration && (
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute select-none ${posClass} overflow-hidden transition-transform duration-500 ease-out group-hover:scale-105`}
              style={{ opacity }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={cleanUrl || card.illustration!.src}
                alt={card.illustration?.alt || ''}
                loading="lazy"
                style={framingStyle}
                className="h-full w-full object-contain"
              />
            </div>
          )}

          {/* Conteúdo textual */}
          <div className={`relative z-10 flex flex-1 flex-col gap-3 ${hasIllustration && pos !== 'left' ? 'max-w-full sm:max-w-[62%] md:max-w-[65%]' : ''}`}>
            {(card.showBadge ?? true) && card.badge && (
              <div className="inline-flex items-center gap-1.5 self-start rounded-full px-3 py-1 text-xs font-semibold tracking-wider uppercase border border-[color:var(--surface-line)] bg-[color:var(--surface-ink)]/10 text-[color:var(--surface-ink)] backdrop-blur-xs">
                <span className="size-1.5 rounded-full bg-[color:var(--surface-ink)] opacity-70" />
                <span>{card.badge}</span>
              </div>
            )}

            <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[color:var(--surface-ink)] break-words whitespace-pre-line">
              {card.title.includes('<br') ? (
                <span dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(card.title) }} />
              ) : (
                card.title
              )}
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
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 transition-all duration-200 ${
                    isClickable ? 'after:absolute after:inset-0' : ''
                  } ${buttonStyleClass}`}
                >
                  <span>{card.button.label || 'Acessar'}</span>
                  <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1">
                    →
                  </span>
                </Link>
              </div>
            )}
          </div>
        </>
      )}
    </article>
  );
}
