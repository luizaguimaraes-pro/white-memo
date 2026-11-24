import { Suspense } from 'react';
import Link from 'next/link';
import {
  HiArrowRight as ArrowRight,
  HiArrowTopRightOnSquare as ExternalLink,
  HiSparkles as Sparkles,
} from 'react-icons/hi2';
import { getTenantSkin } from '@/lib/brand/tenant';
import { SearchBar } from '@/components/search-bar';
import type { SectionComponent } from '@/components/home/types';
import { resolveSurface } from '@/lib/brand/surface';
import { sanitizeRichHtml } from '@/lib/security/sanitize-html';

const DEGRADE_AUTO = {
  background:
    'linear-gradient(180deg, color-mix(in oklab, var(--t-action-primary-bg) 10%, var(--t-surface-page)) 0%, color-mix(in oklab, var(--t-accent-500, var(--t-action-primary-bg)) 5%, var(--t-surface-page)) 75%, var(--t-surface-page) 100%)',
};

/**
 * Hero (Banner Principal do Acervo).
 *
 * Suporta imagens imersivas de fundo com overlay ajustável, enquadramento (cover / contain),
 * posicionamento focal (top / center / bottom), modo contido em caixa (boxed / full-width),
 * iluminação difusa de marca (Aurora Glow), badges dinâmicos, CTAs primário e secundário,
 * barra de pesquisa integrada e métricas de autoridade.
 */
export const Hero: SectionComponent<'hero'> = async ({ section }) => {
  const skin = await getTenantSkin();

  const isCompact = section.height ? section.height === 'compact' : skin.layout.hero === 'compact';
  const isLarge = section.height === 'large';
  const isFullscreen = section.height ? section.height === 'fullscreen' : skin.layout.hero === 'full-bleed';
  const isBoxed = section.containerStyle === 'boxed';

  const hasImage = Boolean(section.image?.src);
  const imagePlacement = section.imagePlacement ?? 'background';
  const isSplit = hasImage && (imagePlacement === 'right' || imagePlacement === 'left');
  const isBackgroundImage = hasImage && imagePlacement === 'background';

  const alignCenter = !isSplit && (section.align === 'center' || (isFullscreen && section.align !== 'left'));
  const surface = resolveSurface(section.background, section.text, { hasImage: isBackgroundImage });

  const fitClass = section.imageFit === 'contain' ? 'object-contain' : 'object-cover';
  const focalX = section.focalPoint?.x ?? (section.imagePosition === 'top' ? 50 : section.imagePosition === 'bottom' ? 50 : 50);
  const focalY = section.focalPoint?.y ?? (section.imagePosition === 'top' ? 0 : section.imagePosition === 'bottom' ? 100 : 50);
  const objectPosition = `${focalX}% ${focalY}%`;
  const imageTransform = section.imageScale && section.imageScale !== 100 ? `scale(${section.imageScale / 100})` : undefined;

  const imageOpacity = typeof section.imageOpacity === 'number' ? Math.max(0, Math.min(100, section.imageOpacity)) : 100;
  const opacityStyle: React.CSSProperties = { opacity: imageOpacity / 100 };

  // Overlay de contraste dinâmico para imagens
  const overlayClass = (() => {
    switch (section.overlay) {
      case 'none':
        return 'bg-transparent';
      case 'subtle':
        return 'bg-black/40 backdrop-blur-[1px]';
      case 'medium':
        return 'bg-black/60 backdrop-blur-[2px]';
      case 'dark':
        return 'bg-black/80 backdrop-blur-[2px]';
      case 'gradient':
        return 'bg-gradient-to-t from-black/95 via-black/60 to-black/35 backdrop-blur-[1.5px]';
      default:
        return 'bg-ink/75 backdrop-blur-[2px]';
    }
  })();

  // Altura do container
  const paddingClass = isFullscreen
    ? 'min-h-[50vh] sm:min-h-[60vh] md:min-h-[80vh] py-12 sm:py-20 md:py-28 flex flex-col justify-center'
    : isLarge
    ? 'min-h-[380px] sm:min-h-[600px] py-12 sm:py-20 md:py-28'
    : isCompact
    ? 'min-h-[260px] sm:min-h-[380px] py-8 sm:py-12 md:py-16'
    : 'min-h-[320px] sm:min-h-[500px] py-10 sm:py-16 md:py-24';

  const radiusClasses = {
    none: 'rounded-none',
    sm: 'rounded-lg',
    md: 'rounded-xl',
    lg: 'rounded-2xl',
    xl: 'rounded-3xl',
    full: 'rounded-full aspect-square',
  }[section.imageRadius ?? 'lg'] ?? 'rounded-2xl';

  const aspectClasses = {
    auto: 'aspect-auto',
    square: 'aspect-square',
    video: 'aspect-video',
    portrait: 'aspect-[3/4]',
    wide: 'aspect-[21/9]',
  }[section.imageAspect ?? 'auto'] ?? 'aspect-auto';

  const gridCols = {
    sm: { text: 'md:col-span-8 lg:col-span-8', img: 'md:col-span-4 lg:col-span-4' },
    md: { text: 'md:col-span-7 lg:col-span-7', img: 'md:col-span-5 lg:col-span-5' },
    lg: { text: 'md:col-span-6 lg:col-span-6', img: 'md:col-span-6 lg:col-span-6' },
  }[section.imageWidth ?? 'md'] ?? { text: 'md:col-span-7 lg:col-span-7', img: 'md:col-span-5 lg:col-span-5' };

  const badgeText = section.showBadge === false ? null : (section.badge?.trim() || null);
  const titleText = section.title?.trim() || null;
  const subtitleText = section.subtitle?.trim() || null;

  const mainTextColumn = (
    <div className={`min-w-0 ${alignCenter ? 'flex flex-col items-center text-center' : 'text-left'}`}>
      {/* 1. Badge Dinâmico Superior */}
      {badgeText && (
        <span
          className={`mb-3 sm:mb-5 inline-flex items-center gap-2 rounded-full px-3 py-0.5 sm:px-3.5 sm:py-1 text-[11px] sm:text-xs font-semibold tracking-wide backdrop-blur transition-all border border-[color:var(--surface-line)] shadow-xs ${
            surface.onDark
              ? 'bg-black/40 text-[color:var(--surface-ink)]'
              : 'bg-raised/85 text-[color:var(--surface-ink-muted)] hover:border-focus hover:text-[color:var(--surface-ink)]'
          }`}
        >
          <span
            aria-hidden
            className={`size-1.5 rounded-full ${
              surface.onDark
                ? 'bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]'
                : 'bg-action shadow-[0_0_8px_var(--t-action-primary-bg)]'
            }`}
          />
          <span>{badgeText}</span>
        </span>
      )}

      {/* 2. Título Principal */}
      {titleText && (
        <h1
          className={`font-display font-black tracking-tight text-balance break-words [overflow-wrap:anywhere] text-[color:var(--surface-ink)] ${
            isFullscreen
              ? 'text-2xl sm:text-5xl md:text-7xl lg:max-w-4xl'
              : isCompact
              ? 'text-2xl sm:text-3xl md:text-5xl max-w-3xl'
              : 'text-2xl sm:text-4xl md:text-6xl lg:max-w-4xl'
          }`}
        >
          {titleText}
        </h1>
      )}

      {/* 3. Subtítulo / Apresentação */}
      {subtitleText && (
        <div
          className={`mt-3 sm:mt-5 w-full !max-w-5xl text-left [&_p]:!text-left text-[0.9375rem] sm:text-base md:text-lg leading-relaxed text-[color:var(--surface-ink-muted)] break-words [overflow-wrap:anywhere] [&_a]:[overflow-wrap:anywhere] [&_img]:max-w-full ${
            surface.onDark ? 'prose-invert' : ''
          } ${isFullscreen ? 'md:text-xl' : ''} prose prose-sm sm:prose-base prose-p:my-1`}
          dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(subtitleText) }}
        />
      )}

      {/* 4. Barra de Pesquisa Integrada (Opcional) */}
      {section.showSearch && (
        <div className={`mt-8 w-full ${alignCenter ? 'mx-auto max-w-2xl' : 'max-w-2xl'}`}>
          <div
            className={`rounded-2xl p-2 sm:p-2.5 backdrop-blur-md transition-all shadow-raised border ${
              surface.onDark
                ? 'bg-white/10 border-white/20 hover:border-white/40'
                : 'bg-raised/90 border-[color:var(--surface-line)] hover:border-focus'
            }`}
          >
            <Suspense fallback={<div className="h-12 w-full animate-pulse rounded-xl bg-surface" />}>
              <SearchBar
                size="lg"
                placeholder={section.searchPlaceholder || 'Pesquise por títulos, documentos, datas, locais…'}
              />
            </Suspense>
          </div>
        </div>
      )}

      {/* 5. CTAs Duplos (Ação Primária e Secundária) */}
      {(section.cta || section.secondaryCta) && (
        <div className={`mt-8 flex flex-wrap items-center gap-3.5 ${alignCenter ? 'justify-center' : 'justify-start'}`}>
          {section.cta && (
            section.cta.external ? (
              <a
                href={section.cta.href}
                target="_blank"
                rel="noreferrer"
                className={`inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold tracking-wide shadow-raised transition-all hover:scale-[1.03] cursor-pointer ${
                  surface.onDark
                    ? 'bg-white text-ink hover:bg-white/90'
                    : 'bg-action text-on-action hover:bg-action-hover'
                }`}
              >
                <span>{section.cta.label}</span>
                <ExternalLink size={15} />
              </a>
            ) : (
              <Link
                href={section.cta.href}
                className={`inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold tracking-wide shadow-raised transition-all hover:scale-[1.03] cursor-pointer ${
                  surface.onDark
                    ? 'bg-white text-ink hover:bg-white/90'
                    : 'bg-action text-on-action hover:bg-action-hover'
                }`}
              >
                <span>{section.cta.label}</span>
                <ArrowRight size={15} />
              </Link>
            )
          )}

          {section.secondaryCta && (
            section.secondaryCta.external ? (
              <a
                href={section.secondaryCta.href}
                target="_blank"
                rel="noreferrer"
                className={`inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold tracking-wide transition-all hover:scale-[1.02] cursor-pointer ${
                  surface.onDark
                    ? 'border border-[color:var(--surface-line)] bg-black/30 text-[color:var(--surface-ink)] hover:bg-white/15'
                    : 'border border-[color:var(--surface-line)] bg-surface/80 text-[color:var(--surface-ink)] hover:bg-surface-2-hover hover:border-focus'
                }`}
              >
                <span>{section.secondaryCta.label}</span>
                <ExternalLink size={14} />
              </a>
            ) : (
              <Link
                href={section.secondaryCta.href}
                className={`inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold tracking-wide transition-all hover:scale-[1.02] cursor-pointer ${
                  surface.onDark
                    ? 'border border-[color:var(--surface-line)] bg-black/30 text-[color:var(--surface-ink)] hover:bg-white/15'
                    : 'border border-[color:var(--surface-line)] bg-surface/80 text-[color:var(--surface-ink)] hover:bg-surface-2-hover hover:border-focus'
                }`}
              >
                <span>{section.secondaryCta.label}</span>
                <Sparkles size={14} className="text-action" />
              </Link>
            )
          )}
        </div>
      )}
    </div>
  );

  const isFramed = section.imageFrame !== 'none';
  const sideImageEl = isSplit && section.image?.src ? (
    <div className="relative group w-full hidden md:flex justify-center items-center">
      <div
        className={`relative w-full overflow-hidden transition-all duration-300 ${
          isFramed
            ? `border border-[color:var(--surface-line)] shadow-2xl ${radiusClasses} bg-surface-2/40 backdrop-blur-xs`
            : `${radiusClasses}`
        }`}
        style={opacityStyle}
      >
        {isFramed && section.imageFit === 'contain' && (
          <div
            aria-hidden
            className="absolute inset-0 -z-10 size-full bg-cover bg-center blur-2xl opacity-30 scale-110"
            style={{ backgroundImage: `url(${section.image.src})` }}
          />
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={section.image.src}
          alt={section.image.alt || ''}
          style={{ objectPosition, transform: imageTransform }}
          className={`w-full max-h-[520px] ${aspectClasses} ${fitClass} transition-transform duration-300 group-hover:scale-[1.01]`}
        />
      </div>
    </div>
  ) : null;

    const heroBgStyle =
      section.background?.style === 'solid' && section.background.color
        ? section.background.color
        : section.background?.style === 'gradient'
        ? `linear-gradient(${
            section.background.direction === 'to-r'
              ? 'to right'
              : section.background.direction === 'to-br'
              ? 'to bottom right'
              : section.background.direction === 'to-tr'
              ? 'to top right'
              : 'to bottom'
          }, ${section.background.color || '#ffffff'}, ${section.background.colorTo || '#000000'})`
        : surface.background;

    const content = (
      <section
        id={section.id}
        style={
          {
            background: heroBgStyle || (isBackgroundImage ? undefined : DEGRADE_AUTO.background),
            '--surface-ink': surface.ink,
            '--surface-ink-muted': surface.inkMuted,
            '--surface-line': surface.line,
          } as React.CSSProperties
        }
        className={`relative isolate overflow-hidden transition-all ${
          isBoxed
            ? `rounded-3xl border border-line-subtle shadow-raised ${paddingClass}`
            : `border-b border-line-subtle ${paddingClass}`
        }`}
      >
      {isBackgroundImage ? (
        <>
          {/* Fundo ambiente desfocado quando a imagem estiver em modo contain */}
          {section.imageFit === 'contain' && (
            <div
              aria-hidden
              className="absolute inset-0 -z-30 size-full bg-cover bg-center blur-2xl opacity-40 scale-110"
              style={{ backgroundImage: `url(${section.image!.src})` }}
            />
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={section.image!.src}
            alt={section.image!.alt || ''}
            style={{ objectPosition, transform: imageTransform, ...opacityStyle }}
            className={`absolute inset-0 -z-20 size-full ${fitClass}`}
            aria-hidden
          />
          <div aria-hidden className={`absolute inset-0 -z-10 ${overlayClass}`} />
        </>
      ) : (
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          {/* Luz difusa de marca (Aurora Glow) - ativa apenas quando explicitamente habilitada */}
          {Boolean(section.background?.glow) && (
            <div
              className="absolute -top-32 left-1/2 -translate-x-1/2 h-[550px] w-[950px] max-w-full rounded-full blur-3xl opacity-35"
              style={{
                background:
                  'radial-gradient(ellipse at center, var(--t-action-primary-bg) 0%, var(--t-accent-500, var(--t-action-primary-bg)) 45%, transparent 80%)',
              }}
            />
          )}
          {/* Textura sutil geométrica */}
          {(section.background?.texture ?? true) && (
            <div
              className="absolute inset-0 opacity-[0.035]"
              style={{
                backgroundImage: 'radial-gradient(var(--t-text-primary) 1.2px, transparent 1.2px)',
                backgroundSize: '24px 24px',
              }}
            />
          )}
        </div>
      )}

      <div className="container-memo relative z-10">
        {isSplit ? (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div
              className={`${gridCols.text} ${
                imagePlacement === 'left' ? 'order-1 md:order-2' : 'order-1 md:order-1'
              }`}
            >
              {mainTextColumn}
            </div>
            <div
              className={`hidden md:block ${gridCols.img} ${
                imagePlacement === 'left' ? 'order-2 md:order-1' : 'order-2 md:order-2'
              }`}
            >
              {sideImageEl}
            </div>
          </div>
        ) : (
          mainTextColumn
        )}

        {/* 6. Estatísticas / Métricas em Destaque (Opcional) */}
        {section.stats && section.stats.length > 0 && (
          <div
            className={`mt-8 sm:mt-12 pt-6 sm:pt-8 border-t flex flex-wrap gap-6 sm:gap-12 border-[color:var(--surface-line)] ${
              alignCenter ? 'justify-center' : 'justify-start'
            }`}
          >
            {section.stats.map((stat, idx) => (
              <div key={`stat-${idx}`} className={`flex flex-col ${alignCenter ? 'items-center text-center' : 'items-start'}`}>
                <span className="text-2xl sm:text-3xl font-black font-display tracking-tight text-[color:var(--surface-ink)]">
                  {stat.value}
                </span>
                <span className="text-xs uppercase tracking-wider font-semibold mt-0.5 text-[color:var(--surface-ink-muted)]">
                  {stat.label}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );

  if (isBoxed) {
    return <div className="container-memo my-6 md:my-8">{content}</div>;
  }

  return content;
};
