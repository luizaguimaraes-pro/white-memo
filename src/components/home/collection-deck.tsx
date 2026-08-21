import Link from 'next/link';
import { CollectionCard } from '@/components/acervo';
import { Carousel, Slide } from '@/components/home/carousel';
import { GRID_COLUMNS } from '@/components/home/band';
import type { CollectionSummary } from '@/lib/home/repository';
import { parseMediaFraming } from '@/lib/media/framing';

/**
 * Conjunto de coleções em grade ou em carrossel.
 *
 * Suporta o modo tradicional (Cartão com moldura e textos) e o modo
 * Apenas Capa (ideal para grid de logos/marcas/itens personalizados).
 */
export function CollectionDeck({
  collections,
  display = 'grid',
  columns,
  cardStyle = 'card',
  label,
}: {
  collections: CollectionSummary[];
  display?: 'grid' | 'carousel';
  columns?: 2 | 3 | 4 | 5 | 6;
  cardStyle?: 'card' | 'cover-only';
  label: string;
}) {
  const isCoverOnly = cardStyle === 'cover-only';

  if (display === 'carousel') {
    const effectivePerView = (columns ?? 3) as 2 | 3 | 4 | 5 | 6;
    return (
      <Carousel label={label} perView={effectivePerView}>
        {collections.map((collection) => (
          <Slide key={collection.id} perView={effectivePerView}>
            <Card collection={collection} coverOnly={isCoverOnly} />
          </Slide>
        ))}
      </Carousel>
    );
  }

  return (
    <div className={`grid gap-gutter ${GRID_COLUMNS[columns ?? 3]}`}>
      {collections.map((collection) => (
        <Card key={collection.id} collection={collection} coverOnly={isCoverOnly} />
      ))}
    </div>
  );
}

function Card({ collection, coverOnly }: { collection: CollectionSummary; coverOnly?: boolean }) {
  if (coverOnly) {
    const { cleanUrl, style: framingStyle } = parseMediaFraming(collection.coverUrl);
    return (
      <Link
        href={`/c/${collection.slug}`}
        aria-label={collection.title}
        title={collection.title}
        className="group relative flex aspect-[16/10] sm:aspect-[4/3] w-full items-center justify-center p-3 rounded-2xl transition-all duration-300 hover:scale-105 hover:opacity-95 cursor-pointer"
      >
        {collection.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cleanUrl || collection.coverUrl}
            alt={collection.title}
            loading="lazy"
            style={framingStyle}
            className="max-h-full max-w-full object-contain transition-transform duration-300 ease-out group-hover:scale-105"
          />
        ) : (
          <div className="flex size-full items-center justify-center rounded-xl bg-sunken p-4 text-center text-xs font-bold text-ink-muted transition-colors group-hover:text-ink">
            {collection.title}
          </div>
        )}
      </Link>
    );
  }

  return (
    <CollectionCard
      slug={collection.slug}
      title={collection.title}
      description={collection.description}
      eyebrow={collection.eyebrow}
      coverUrl={collection.coverUrl}
      itemCount={collection.itemCount}
    />
  );
}
