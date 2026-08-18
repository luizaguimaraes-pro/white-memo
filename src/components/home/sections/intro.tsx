import { Band } from '@/components/home/band';
import type { SectionComponent } from '@/components/home/types';

/** Texto de abertura: quem é a instituição e o que o visitante encontra. */
export const Intro: SectionComponent<'intro'> = ({ section }) => (
  <Band section={section} className="py-12 md:py-16">
    <div className={`mx-auto max-w-4xl rounded-card border border-line bg-raised/60 backdrop-blur-sm p-6 sm:p-10 md:p-12 shadow-xs ${section.align === 'center' ? 'text-center' : 'text-left'}`}>
      {section.title && (
        <div className={section.align === 'center' ? 'flex flex-col items-center' : ''}>
          <span aria-hidden className="mb-3 block h-1 w-10 rounded-pill bg-action shadow-xs" />
          <h2 className="mb-6 text-2xl md:text-3xl font-display font-bold text-ink">{section.title}</h2>
        </div>
      )}
      <div 
        className="text-base md:text-lg leading-relaxed text-ink-2 font-normal prose prose-sm sm:prose-base max-w-none prose-p:my-2"
        dangerouslySetInnerHTML={{ __html: section.body || '' }} 
      />
    </div>
  </Band>
);
