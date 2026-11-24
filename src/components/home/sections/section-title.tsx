import { Band } from '@/components/home/band';
import type { SectionComponent } from '@/components/home/types';

/** Abertura de um bloco temático composto por várias seções. Só título. */
export const SectionTitle: SectionComponent<'section-title'> = ({ section }) => {
  const alignClass =
    section.align === 'center'
      ? 'text-center'
      : section.align === 'right'
        ? 'text-right'
        : 'text-left';

  const subtitleAlignClass =
    section.align === 'center'
      ? 'mx-auto max-w-5xl text-left'
      : section.align === 'right'
        ? 'ml-auto max-w-5xl text-right'
        : 'max-w-5xl text-left';

  return (
    <Band section={section} className="pt-8 pb-2 sm:pt-12 md:pt-14">
      <div className={`min-w-0 ${alignClass}`}>
        <h2 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl md:text-4xl break-words [overflow-wrap:anywhere]">
          {section.title}
        </h2>
        {section.subtitle && (
          <p
            className={`mt-2 sm:mt-3 text-[0.9375rem] sm:text-base md:text-lg leading-relaxed text-ink-2 break-words [overflow-wrap:anywhere] ${subtitleAlignClass}`}
          >
            {section.subtitle}
          </p>
        )}
      </div>
    </Band>
  );
};
