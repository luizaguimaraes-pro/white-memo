import Image from 'next/image';
import Link from 'next/link';
import { Band, SectionHeader } from '@/components/home/band';
import type { SectionComponent } from '@/components/home/types';

/**
 * Galeria de Logos / Parceiros / Entidades Filiadas na Home.
 *
 * Apresenta marcas associadas, patrocinadores ou entidades mantenedoras
 * em uma grade harmonizada com micro-interações de hover.
 */
export const PartnerGallery: SectionComponent<'partner-gallery'> = ({ section }) => {
  const { logos = [], columns = 4, title, description, align } = section;

  if (logos.length === 0) return null;

  const colClasses = {
    3: 'grid-cols-2 sm:grid-cols-3',
    4: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4',
    5: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5',
    6: 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6',
  }[columns] || 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4';

  return (
    <Band section={section} className="py-14 md:py-18">
      {title && (
        <SectionHeader
          title={title}
          description={description}
          align={align}
        />
      )}

      <div className={`grid gap-4 md:gap-6 ${colClasses}`}>
        {logos.map((item, idx) => {
          const content = (
            <div className="group relative flex h-24 w-full items-center justify-center rounded-card border border-line bg-raised/80 p-4 shadow-2xs backdrop-blur-xs transition-all duration-300 hover:-translate-y-1 hover:border-focus hover:bg-raised hover:shadow-raised">
              <Image
                src={item.image.src}
                alt={item.label || item.image.alt || `Logo parceiro ${idx + 1}`}
                width={item.image.width || 180}
                height={item.image.height || 64}
                className="max-h-12 w-auto max-w-[80%] object-contain opacity-75 grayscale transition-all duration-300 group-hover:opacity-100 group-hover:grayscale-0"
              />
              {item.label && (
                <span className="sr-only">{item.label}</span>
              )}
            </div>
          );

          if (item.href) {
            const isExternal = item.href.startsWith('http://') || item.href.startsWith('https://');
            return (
              <Link
                key={item.href + idx}
                href={item.href}
                target={isExternal ? '_blank' : undefined}
                rel={isExternal ? 'noreferrer noopener' : undefined}
                className="block"
              >
                {content}
              </Link>
            );
          }

          return <div key={idx}>{content}</div>;
        })}
      </div>
    </Band>
  );
};
