import Link from 'next/link';
import type { HighlightCard } from '@/lib/brand/contract';
import { Band, SectionHeader, GRID_COLUMNS } from '@/components/home/band';
import { Carousel, Slide } from '@/components/home/carousel';
import type { SectionComponent } from '@/components/home/types';
import { parseMediaFraming } from '@/lib/media/framing';

/**
 * Destaques de destino livre.
 *
 * Diferente de `featured-collections`, que só aponta para coleções: aqui um
 * cartão leva a um grupo, a uma busca filtrada ou a um site externo. É como a
 * home de um centro de memória costuma abrir — pelos eixos temáticos, não pela
 * estrutura do banco.
 */
export const Highlights: SectionComponent<'highlights'> = ({ section }) => {
  if (section.cards.length === 0) return null;

  const display = section.display ?? 'grid';
  const perView = (section.columns ?? 4) as 2 | 3 | 4 | 5 | 6;
  const isCoverOnly = section.cardStyle === 'cover-only';

  const hasHeader = Boolean(
    section.title ||
    section.description ||
    (section.showBadge !== false && section.badge?.trim())
  );

  return (
    <Band section={section}>
      {hasHeader && (
        <SectionHeader
          title={section.title}
          description={section.description}
          align={section.align}
          badge={section.badge}
          showBadge={section.showBadge}
          badgeIcon={section.badgeIcon}
          badgeVariant={section.badgeVariant}
          badgeHref={section.badgeHref}
        />
      )}
      {display === 'carousel' ? (
        <Carousel label={section.title || 'Destaques'} perView={perView}>
          {section.cards.map((card) => (
            <Slide key={card.href + card.title} perView={perView}>
              <Tile card={card} coverOnly={isCoverOnly} />
            </Slide>
          ))}
        </Carousel>
      ) : (
        <div className={`grid gap-gutter ${GRID_COLUMNS[section.columns ?? 4]}`}>
          {section.cards.map((card) => (
            <Tile key={card.href + card.title} card={card} coverOnly={isCoverOnly} />
          ))}
        </div>
      )}
    </Band>
  );
};

function Tile({ card, coverOnly }: { card: HighlightCard; coverOnly?: boolean }) {
  const { cleanUrl, style: framingStyle } = parseMediaFraming(card.image?.src);

  if (coverOnly) {
    return (
      <Link
        href={card.href}
        target={card.external ? '_blank' : undefined}
        rel={card.external ? 'noreferrer' : undefined}
        aria-label={card.title}
        title={card.title}
        className="group relative flex aspect-[16/10] sm:aspect-[4/3] w-full items-center justify-center p-3 rounded-2xl transition-all duration-300 hover:scale-105 hover:opacity-95 cursor-pointer"
      >
        {card.image?.src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cleanUrl || card.image.src}
            alt={card.title}
            loading="lazy"
            style={framingStyle}
            className="max-h-full max-w-full object-contain transition-transform duration-300 ease-out group-hover:scale-105"
          />
        ) : (
          <span className="text-center text-sm font-bold text-ink transition-colors group-hover:text-link">
            {card.title}
          </span>
        )}
      </Link>
    );
  }

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl bg-raised shadow-sm ring-1 ring-black/5 transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-lg hover:ring-black/10">
      {card.image?.src && (
        <div className="relative aspect-[4/3] overflow-hidden bg-sunken">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={cleanUrl || card.image.src}
            alt=""
            loading="lazy"
            style={framingStyle}
            className="size-full transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
        </div>
      )}
      <div className="flex flex-1 flex-col gap-3 p-gutter">
        <h3 className="text-lg leading-snug font-bold transition-colors group-hover:text-link break-words">
          <Link
            href={card.href}
            target={card.external ? '_blank' : undefined}
            rel={card.external ? 'noreferrer' : undefined}
            className="after:absolute after:inset-0"
          >
            {card.title}
          </Link>
        </h3>
        {card.description && (
          <p className="text-sm leading-relaxed text-ink-muted break-words">{card.description}</p>
        )}
        <span className="mt-auto pt-4 text-xs font-bold tracking-widest text-link uppercase">
          Acessar →
        </span>
      </div>
    </article>
  );
}
