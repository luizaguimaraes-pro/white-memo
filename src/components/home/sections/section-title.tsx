import { Band } from '@/components/home/band';
import type { SectionComponent } from '@/components/home/types';

/** Abertura de um bloco temático composto por várias seções. Só título. */
export const SectionTitle: SectionComponent<'section-title'> = ({ section }) => (
  <Band section={section} className="pt-14 pb-2">
    <div className={section.align === 'center' ? 'text-center' : undefined}>
      <h2 className="font-display text-3xl font-extrabold tracking-tight md:text-4xl">
        {section.title}
      </h2>
      {section.subtitle && (
        <p
          className={`mt-3 text-lg text-ink-2 ${
            section.align === 'center' ? 'mx-auto max-w-2xl' : 'max-w-2xl'
          }`}
        >
          {section.subtitle}
        </p>
      )}
    </div>
  </Band>
);
