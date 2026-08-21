import { CollectionCard } from '@/components/acervo';
import { Carousel, Slide } from '@/components/home/carousel';
import { GRID_COLUMNS } from '@/components/home/band';
import type { CollectionSummary } from '@/lib/home/repository';

/**
 * Conjunto de coleções em grade ou em carrossel.
 *
 * Grade e carrossel são a mesma informação em duas apresentações — por isso um
 * componente com `display`, e não dois componentes que se desencontram no
 * primeiro ajuste de cartão.
 */
export function CollectionDeck({
  collections,
  display = 'grid',
  columns,
  label,
}: {
  collections: CollectionSummary[];
  display?: 'grid' | 'carousel';
  columns?: 2 | 3 | 4;
  label: string;
}) {
  if (display === 'carousel') {
    const effectivePerView = (columns ?? 3) as 2 | 3 | 4;
    return (
      <Carousel label={label} perView={effectivePerView}>
        {collections.map((collection) => (
          <Slide key={collection.id} perView={effectivePerView}>
            <Card collection={collection} />
          </Slide>
        ))}
      </Carousel>
    );
  }

  return (
    <div className={`grid gap-gutter ${GRID_COLUMNS[columns ?? 3]}`}>
      {collections.map((collection) => (
        <Card key={collection.id} collection={collection} />
      ))}
    </div>
  );
}

function Card({ collection }: { collection: CollectionSummary }) {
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
