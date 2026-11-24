import { Band } from '@/components/home/band';
import type { SectionComponent } from '@/components/home/types';
import { sanitizeRichHtml } from '@/lib/security/sanitize-html';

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
        className={`prose-memo prose prose-sm sm:prose-base prose-p:my-2 [overflow-wrap:anywhere] [&_a]:[overflow-wrap:anywhere] [&_img]:max-w-full [&_pre]:overflow-x-auto [&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto [&_p]:!text-left [&_h2]:!text-left [&_h3]:!text-left ${section.align === 'center' ? 'mx-auto w-full !max-w-5xl text-left' : '!max-w-none text-left'}`}
        dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(section.body) }}
      />
    </div>
  </Band>
);
