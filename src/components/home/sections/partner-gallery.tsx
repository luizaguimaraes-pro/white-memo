import Link from 'next/link';
import { Band, SectionHeader, GRID_COLUMNS } from '@/components/home/band';
import { Carousel, Slide } from '@/components/home/carousel';
import type { SectionComponent } from '@/components/home/types';
import { parseMediaFraming } from '@/lib/media/framing';

/**
 * Bloco de Patrocinadores & Clientes na Home.
 *
 * Apresenta marcas associadas, patrocinadores ou empresas clientes
 * em grade ou carrossel com enquadramento dinâmico e link direto para o site.
 */
export const PartnerGallery: SectionComponent<'partner-gallery'> = ({ section }) => {
  const {
    logos = [],
    columns = 4,
    display = 'grid',
    itemStyle = 'clean',
    grayscale = false,
    title,
    description,
    align,
  } = section;

  if (logos.length === 0) return null;

  const perView = (columns ?? 4) as 2 | 3 | 4 | 5 | 6;
  const isClean = itemStyle === 'clean';

  const renderLogoItem = (item: (typeof logos)[number], idx: number) => {
    const { cleanUrl, style: framingStyle } = parseMediaFraming(item.image?.src);

    const containerClasses = isClean
      ? 'group relative flex aspect-[16/10] sm:aspect-[4/3] w-full items-center justify-center p-3 rounded-2xl transition-all duration-300 hover:scale-105'
      : 'group relative flex aspect-[16/10] sm:aspect-[4/3] w-full items-center justify-center rounded-2xl border border-line bg-raised/80 p-4 shadow-2xs backdrop-blur-xs transition-all duration-300 hover:-translate-y-1 hover:border-focus hover:bg-raised hover:shadow-md';

    const imageClasses = `max-h-full max-w-full object-contain transition-all duration-300 group-hover:scale-105 ${
      grayscale ? 'grayscale opacity-75 group-hover:grayscale-0 group-hover:opacity-100' : ''
    }`;

    const content = (
      <div className={containerClasses}>
        {item.image?.src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cleanUrl || item.image.src}
            alt={item.label || item.image.alt || `Logo parceiro ${idx + 1}`}
            loading="lazy"
            style={framingStyle}
            className={imageClasses}
          />
        ) : (
          <span className="text-center text-xs font-bold text-ink-muted transition-colors group-hover:text-ink">
            {item.label || `Empresa ${idx + 1}`}
          </span>
        )}
        {item.label && <span className="sr-only">{item.label}</span>}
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
          aria-label={item.label || `Acessar site de ${item.label || 'Parceiro'}`}
          title={item.label}
          className="block size-full"
        >
          {content}
        </Link>
      );
    }

    return <div key={idx} className="size-full">{content}</div>;
  };

  const hasHeader = Boolean(
    title ||
    description ||
    (section.showBadge !== false && section.badge?.trim())
  );

  return (
    <Band section={section} className="py-12 md:py-16">
      {hasHeader && (
        <SectionHeader
          title={title}
          description={description}
          align={align}
          badge={section.badge}
          showBadge={section.showBadge}
          badgeIcon={section.badgeIcon}
          badgeVariant={section.badgeVariant}
          badgeHref={section.badgeHref}
        />
      )}

      {display === 'carousel' ? (
        <Carousel label={title || 'Patrocinadores & Clientes'} perView={perView}>
          {logos.map((item, idx) => (
            <Slide key={idx} perView={perView}>
              {renderLogoItem(item, idx)}
            </Slide>
          ))}
        </Carousel>
      ) : (
        <div className={`grid gap-4 md:gap-6 ${GRID_COLUMNS[columns] || GRID_COLUMNS[4]}`}>
          {logos.map((item, idx) => renderLogoItem(item, idx))}
        </div>
      )}
    </Band>
  );
};
