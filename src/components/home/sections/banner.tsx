import Link from 'next/link';
import type { SectionComponent } from '@/components/home/types';

/**
 * Banner institucional.
 *
 * Largura total e altura ditada pela própria arte: recortar a peça que a
 * comunicação do cliente aprovou é a forma mais rápida de perder a aprovação do
 * material. Por isso `h-auto` e nenhuma proporção fixa.
 */
export const Banner: SectionComponent<'banner'> = ({ section }) => {
  if (!section.image?.src) {
    return null;
  }

  const image = (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={section.image.src}
      alt={section.image.alt || ''}
      width={section.image.width}
      height={section.image.height}
      className="h-auto max-h-[360px] md:max-h-[400px] w-full object-cover"
    />
  );

  return (
    <section id={section.id} className={`container-memo my-6 ${section.id ? 'scroll-mt-24' : ''}`}>
      <div className="overflow-hidden rounded-2xl border border-line-subtle shadow-sm">
        {section.href ? (
          <Link
            href={section.href}
            target={section.external ? '_blank' : undefined}
            rel={section.external ? 'noreferrer' : undefined}
            className="block"
          >
            {image}
          </Link>
        ) : (
          image
        )}
      </div>
    </section>
  );
};
