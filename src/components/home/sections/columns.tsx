import Link from 'next/link';
import { Band } from '@/components/home/band';
import type { SectionComponent } from '@/components/home/types';
import type { ColumnSlot, ColumnsRatio } from '@/lib/brand/contract';
import { parseMediaFraming } from '@/lib/media/framing';
import { sanitizeRichHtml } from '@/lib/security/sanitize-html';

function getGridClasses(ratio: ColumnsRatio = '50-50', verticalAlign = 'stretch'): string {
  const alignClass =
    verticalAlign === 'center'
      ? 'items-center'
      : verticalAlign === 'start'
        ? 'items-start'
        : 'items-stretch';

  if (ratio === '33-33-33' || ratio === '33-67' || ratio === '67-33') {
    return `grid grid-cols-1 gap-6 lg:gap-8 md:grid-cols-3 ${alignClass}`;
  }
  return `grid grid-cols-1 gap-6 lg:gap-8 md:grid-cols-2 ${alignClass}`;
}

function getColumnSpanClass(ratio: ColumnsRatio = '50-50', index: number): string {
  if (ratio === '33-67') {
    return index === 0 ? 'md:col-span-1' : 'md:col-span-2';
  }
  if (ratio === '67-33') {
    return index === 0 ? 'md:col-span-2' : 'md:col-span-1';
  }
  return '';
}

function getAspectClass(aspect?: ColumnSlot['imageAspect']): string {
  switch (aspect) {
    case 'square':
      return 'aspect-square';
    case 'video':
      return 'aspect-video';
    case 'portrait':
      return 'aspect-[3/4]';
    default:
      return 'aspect-video';
  }
}

export const Columns: SectionComponent<'columns'> = ({ section }) => {
  const ratio = section.ratio ?? '50-50';
  const cardStyle = section.cardStyle ?? 'card';
  const verticalAlign = section.verticalAlign ?? 'stretch';
  const targetCount = ratio === '33-33-33' ? 3 : 2;
  const slots = (section.items || []).slice(0, targetCount);

  if (slots.length === 0) return null;

  const isHeaderCenter = section.align === 'center';

  return (
    <Band section={section}>
      {(section.title || section.subtitle) && (
        <div className={`mb-6 sm:mb-8 min-w-0 ${isHeaderCenter ? 'mx-auto max-w-3xl text-center' : 'max-w-3xl text-left'}`}>
          {section.title && (
            <h2 className="text-xl sm:text-2xl md:text-3xl font-display font-bold tracking-tight text-ink break-words [overflow-wrap:anywhere]">
              {section.title}
            </h2>
          )}
          {section.subtitle && (
            <p className="mt-2 text-left text-sm sm:text-base md:text-lg text-ink-muted leading-relaxed break-words [overflow-wrap:anywhere]">
              {section.subtitle}
            </p>
          )}
        </div>
      )}

      <div className={getGridClasses(ratio, verticalAlign)}>
        {slots.map((slot, index) => {
          const spanClass = getColumnSpanClass(ratio, index);
          const hasImage = Boolean(slot.image?.src);
          const framing = parseMediaFraming(slot.image?.src);

          return (
            <div
              key={index}
              className={`flex min-w-0 flex-col justify-between ${spanClass} ${
                cardStyle === 'card'
                  ? 'rounded-card border border-line-subtle bg-raised p-4 sm:p-6 md:p-8 shadow-2xs'
                  : ''
              }`}
            >
              <div className="min-w-0">
                {hasImage && (
                  <div
                    className={`mb-4 sm:mb-5 overflow-hidden rounded-xl border border-line-subtle bg-sunken ${getAspectClass(
                      slot.imageAspect,
                    )}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={framing.cleanUrl || slot.image!.src}
                      alt={slot.image!.alt || slot.title || ''}
                      style={framing.style}
                      className="size-full object-cover"
                    />
                  </div>
                )}

                {slot.title && (
                  <h3 className="mb-3 text-lg sm:text-xl font-bold tracking-tight text-ink break-words [overflow-wrap:anywhere]">
                    {slot.title}
                  </h3>
                )}

                {slot.body && (
                  <div
                    className="prose-memo prose prose-sm sm:prose-base max-w-none text-ink-2 prose-p:my-2 break-words [overflow-wrap:anywhere] [&_a]:[overflow-wrap:anywhere] [&_img]:max-w-full [&_pre]:overflow-x-auto [&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto"
                    dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(slot.body) }}
                  />
                )}
              </div>

              {slot.button?.label && slot.button?.href && (
                <div className="mt-6 pt-2">
                  <Link
                    href={slot.button.href}
                    target={slot.button.external ? '_blank' : undefined}
                    rel={slot.button.external ? 'noopener noreferrer' : undefined}
                    className="inline-flex items-center gap-2 rounded-pill bg-action px-5 py-2.5 text-xs sm:text-sm font-semibold text-on-action shadow-2xs transition-colors hover:bg-action-hover"
                  >
                    {slot.button.label}
                  </Link>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Band>
  );
};

