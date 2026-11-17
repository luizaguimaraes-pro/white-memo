import Link from 'next/link';
import type { HighlightCard } from '@/lib/brand/contract';
import { Band, SectionHeader, GRID_COLUMNS } from '@/components/home/band';
import { Carousel, Slide } from '@/components/home/carousel';
import type { SectionComponent } from '@/components/home/types';
import { parseMediaFraming } from '@/lib/media/framing';
import { stripHtml } from '@/lib/utils/strings';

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
    section.action ||
    (section.showBadge !== false && section.badge?.trim())
  );

  return (
    <Band section={section}>
      {hasHeader && (
        <SectionHeader
          title={section.title}
          description={section.description}
          align={section.align}
          action={section.action}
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
        <div className={`grid gap-4 sm:gap-5 lg:gap-6 ${GRID_COLUMNS[section.columns ?? 4]}`}>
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
        style={{ aspectRatio: '4 / 3' }}
        className="group relative flex aspect-[4/3] w-full items-center justify-center p-3 rounded-xl sm:rounded-2xl transition-all duration-300 hover:scale-105 hover:opacity-95 cursor-pointer"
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
    <article className="group relative flex h-full w-full min-w-0 group-hover:h-auto min-h-full transform cursor-pointer flex-col overflow-hidden rounded-xl sm:rounded-2xl border border-gray-200/80 bg-white shadow-xs transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-xl hover:border-red-200 hover:z-30">
      <Link
        href={card.href}
        target={card.external ? '_blank' : undefined}
        rel={card.external ? 'noreferrer' : undefined}
        tabIndex={-1}
        aria-hidden="true"
        className="absolute inset-0 z-10"
      />
      <div
        style={{ aspectRatio: '4 / 3' }}
        className="relative aspect-[4/3] w-full overflow-hidden bg-gray-100 transition-colors"
      >
        {card.image?.src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cleanUrl || card.image.src}
            alt={card.title}
            loading="lazy"
            style={framingStyle}
            className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : (
          <div className="flex size-full items-center justify-center bg-gray-50 text-gray-300">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">{card.title}</span>
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/50 via-transparent to-transparent opacity-40 transition-opacity duration-300 group-hover:opacity-20" />
      </div>

      <div className="relative flex flex-1 min-w-0 flex-col bg-white p-4 sm:p-5 lg:p-6">
        <div className="flex-1 min-w-0">
          <h3
            title={card.title}
            className="mb-2 sm:mb-3 line-clamp-2 group-hover:line-clamp-none text-base sm:text-lg lg:text-[1.125rem] font-bold leading-snug text-gray-900 transition-colors group-hover:text-[#E20F19] break-words [overflow-wrap:anywhere]"
          >
            <Link
              href={card.href}
              target={card.external ? '_blank' : undefined}
              rel={card.external ? 'noreferrer' : undefined}
              className="relative z-20"
            >
              {card.title}
            </Link>
          </h3>
          {card.description && stripHtml(card.description) && (
            <p className="mb-4 line-clamp-3 text-xs sm:text-sm leading-relaxed text-gray-500 break-words [overflow-wrap:anywhere]">
              {stripHtml(card.description)}
            </p>
          )}
        </div>
        <div className="mt-auto flex items-center justify-between border-t border-gray-100 pt-3 sm:pt-4">
          <span className="flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase text-[#E20F19] transition-all duration-300 group-hover:translate-x-1">
            Acessar →
          </span>
        </div>
      </div>
    </article>
  );
}
