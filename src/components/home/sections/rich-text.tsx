import { Band } from '@/components/home/band';
import type { SectionComponent } from '@/components/home/types';

/** Bloco de texto livre — nota de contexto entre duas seções de acervo. */
export const RichText: SectionComponent<'rich-text'> = ({ section }) => (
  <Band section={section}>
    <div className={section.align === 'center' ? 'text-center' : 'text-left'}>
      {section.title && <h2 className="mb-4 text-2xl font-bold">{section.title}</h2>}
      <div 
        className="prose-memo prose prose-sm sm:prose-base max-w-none prose-p:my-2" 
        dangerouslySetInnerHTML={{ __html: section.body || '' }} 
      />
    </div>
  </Band>
);
