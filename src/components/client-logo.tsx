import type { MemoriaConfig } from '@/lib/brand/contract';

type Tone = 'on-action' | 'on-page';

/**
 * Componente síncrono de logo para ser usado em Client Components (como o editor da home e prévias).
 * Renderiza a logo definida pelo cliente na aba de aparência, ou fallback com nome da instituição.
 */
export function ClientLogo({
  config,
  tone = 'on-page',
  compact = false,
  className = '',
}: {
  config?: MemoriaConfig | null;
  tone?: Tone;
  compact?: boolean;
  className?: string;
}) {
  const institution = config?.institution;
  const brand = config?.brand;

  const source =
    tone === 'on-action'
      ? (brand?.logo?.headerDark ?? brand?.logo?.header ?? brand?.logo?.mark)
      : (brand?.logo?.header ?? brand?.logo?.mark);

  if (source?.src) {
    const isDarkBackground = tone === 'on-action';
    const isDedicatedDarkLogo = Boolean(brand?.logo?.headerDark?.src);

    const imageElement = (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={source.src}
        alt={source.alt || institution?.name || 'Logo'}
        className={`w-auto object-contain transition-opacity duration-150 ${
          compact
            ? 'h-9 md:h-10 max-h-10 max-w-[220px]'
            : 'h-11 md:h-12 max-h-12 max-w-[280px] md:max-w-[360px]'
        } ${isDarkBackground && isDedicatedDarkLogo ? 'brightness-0 invert opacity-95' : ''} ${className}`}
      />
    );

    if (isDarkBackground && !isDedicatedDarkLogo) {
      return (
        <div className="inline-flex items-center rounded-lg bg-white/95 px-3 py-1 shadow-2xs">
          {imageElement}
        </div>
      );
    }

    return imageElement;
  }

  const name = institution?.name || 'Logo da Instituição';
  const org = institution?.organization || institution?.tagline || '';
  const inkClass = tone === 'on-action' ? 'text-on-action' : 'text-ink';
  const mutedClass = tone === 'on-action' ? 'text-on-action/75' : 'text-ink-muted';

  const initials = name
    .split(/\s+/)
    .filter((w) => w.length > 2 && !['de', 'da', 'do', 'dos', 'das'].includes(w.toLowerCase()))
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('') || 'LG';

  return (
    <span className={`flex min-w-0 items-center gap-3 ${className}`}>
      <span
        aria-hidden
        className="grid size-10 shrink-0 place-items-center rounded-[10px] text-sm font-bold tracking-tight text-on-action"
        style={
          tone === 'on-action'
            ? {
                background: 'color-mix(in oklab, var(--t-text-on-action, #ffffff) 18%, transparent)',
              }
            : {
                background: 'var(--t-action-primary-bg, #0047ba)',
                boxShadow: '0 1px 2px rgb(0 0 0 / 0.12)',
              }
        }
      >
        {initials}
      </span>
      <span className="flex min-w-0 flex-col leading-tight">
        <span className={`font-display truncate text-sm font-bold tracking-tight ${inkClass}`}>
          {compact ? institution?.shortName || name : name}
        </span>
        {!compact && org && (
          <span className={`hidden truncate text-[10px] font-medium tracking-wide uppercase sm:block ${mutedClass}`}>
            {org}
          </span>
        )}
      </span>
    </span>
  );
}
