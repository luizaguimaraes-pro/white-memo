import { Band } from '@/components/home/band';
import type { SectionComponent } from '@/components/home/types';

/** Abertura de um bloco temático composto por várias seções. Só título. */
export const SectionTitle: SectionComponent<'section-title'> = ({ section }) => (
  <Band section={section} className="pt-8 pb-2 sm:pt-12 md:pt-14">
    <div className={`min-w-0 ${section.align === 'center' ? 'text-center' : ''}`}>
      <h2 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl md:text-4xl break-words [overflow-wrap:anywhere]">
        {section.title}
      </h2>
      {section.subtitle && (
        <p
          className={`mt-2 sm:mt-3 text-base sm:text-lg text-ink-2 break-words [overflow-wrap:anywhere] ${
            section.align === 'center' ? 'mx-auto max-w-2xl' : 'max-w-2xl'
          }`}
        >
          {section.subtitle}
        </p>
      )}
    </div>
  </Band>
);
