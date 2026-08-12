import { Band } from '@/components/home/band';
import type { SectionComponent } from '@/components/home/types';

/** Texto de abertura: quem é a instituição e o que o visitante encontra. */
export const Intro: SectionComponent<'intro'> = ({ section }) => (
  <Band section={section} className="py-16">
    <div className={`mx-auto max-w-4xl ${section.align === 'center' ? 'text-center' : 'text-left'}`}>
      {section.title && <h2 className="mb-6 text-2xl font-display font-bold text-ink">{section.title}</h2>}
      <div 
        className="text-lg leading-relaxed text-ink-2 prose prose-sm sm:prose-base max-w-none prose-p:my-2"
        dangerouslySetInnerHTML={{ __html: section.body || '' }} 
      />
    </div>
  </Band>
);
