import { Band } from '@/components/home/band';
import type { SectionComponent } from '@/components/home/types';

/** Bloco de texto livre — nota de contexto entre duas seções de acervo. */
export const RichText: SectionComponent<'rich-text'> = ({ section }) => (
  <Band section={section}>
    <div className={`min-w-0 ${section.align === 'center' ? 'text-center' : 'text-left'}`}>
      {section.title && (
        <h2 className="mb-4 text-xl sm:text-2xl font-bold break-words [overflow-wrap:anywhere]">
          {section.title}
        </h2>
      )}
      <div
        className={`prose-memo prose prose-sm sm:prose-base max-w-none prose-p:my-2 [overflow-wrap:anywhere] [&_a]:[overflow-wrap:anywhere] [&_img]:max-w-full [&_pre]:overflow-x-auto [&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto ${section.align === 'center' ? 'mx-auto max-w-3xl text-left' : 'text-left'}`}
        dangerouslySetInnerHTML={{ __html: section.body || '' }}
      />
    </div>
  </Band>
);
