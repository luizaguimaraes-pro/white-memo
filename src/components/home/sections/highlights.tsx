import Link from 'next/link';
import type { HighlightCard } from '@/lib/brand/contract';
import { Band, SectionHeader, GRID_COLUMNS } from '@/components/home/band';
import { Carousel, Slide } from '@/components/home/carousel';
import type { SectionComponent } from '@/components/home/types';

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
  const requestedPerView = (section.columns ?? 4) as 2 | 3 | 4 | 5;
  // Garante transbordo: se os cartões cabem todos na tela, cada slide fica
  // mais largo para forçar pelo menos 1 slide para fora da viewport.
  const perView = (display === 'carousel' && section.cards.length <= requestedPerView)
    ? Math.max(section.cards.length - 1, 2) as 2 | 3 | 4 | 5
    : requestedPerView;

  return (
    <Band section={section}>
      {section.title && (
        <SectionHeader title={section.title} description={section.description} align={section.align} />
      )}
      {display === 'carousel' ? (
        <Carousel label={section.title || 'Destaques'} perView={perView}>
          {section.cards.map((card) => (
            <Slide key={card.href + card.title} perView={perView}>
              <Tile card={card} />
            </Slide>
          ))}
        </Carousel>
      ) : (
        <div className={`grid gap-gutter ${GRID_COLUMNS[section.columns ?? 4]}`}>
          {section.cards.map((card) => (
            <Tile key={card.href + card.title} card={card} />
          ))}
        </div>
      )}
    </Band>
  );
};

function Tile({ card }: { card: HighlightCard }) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl bg-raised shadow-sm ring-1 ring-black/5 transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-lg hover:ring-black/10">
      {card.image?.src && (
        <div className="relative aspect-[4/3] overflow-hidden bg-sunken">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={card.image.src}
            alt=""
            loading="lazy"
            className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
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
