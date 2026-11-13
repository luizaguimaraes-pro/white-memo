import Link from 'next/link';
import { CollectionCard } from '@/components/acervo';
import { Carousel, Slide } from '@/components/home/carousel';
import { GRID_COLUMNS } from '@/components/home/band';
import { SearchableCollectionGrid } from '@/components/home/searchable-collection-grid';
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
  groupSlug,
  searchable = false,
}: {
  collections: CollectionSummary[];
  display?: 'grid' | 'carousel';
  columns?: 2 | 3 | 4 | 5 | 6;
  cardStyle?: 'card' | 'cover-only';
  label: string;
  groupSlug?: string;
  searchable?: boolean;
}) {
  const isCoverOnly = cardStyle === 'cover-only';

  if (display === 'carousel') {
    const effectivePerView = (columns ?? 4) as 2 | 3 | 4 | 5 | 6;
    return (
      <Carousel label={label} perView={effectivePerView}>
        {collections.map((collection) => (
          <Slide key={collection.id} perView={effectivePerView}>
            <Card collection={collection} coverOnly={isCoverOnly} groupSlug={groupSlug} />
          </Slide>
        ))}
      </Carousel>
    );
  }

  const columnsClass = GRID_COLUMNS[columns ?? 4];

  if (searchable) {
    return (
      <SearchableCollectionGrid
        columnsClass={columnsClass}
        items={collections.map((collection) => ({
          id: collection.id,
          title: collection.title,
          description: collection.description,
          eyebrow: collection.eyebrow,
          node: <Card collection={collection} coverOnly={isCoverOnly} groupSlug={groupSlug} />,
        }))}
      />
    );
  }

  return (
    <div className={`grid gap-4 sm:gap-5 lg:gap-6 ${columnsClass}`}>
      {collections.map((collection) => (
        <Card key={collection.id} collection={collection} coverOnly={isCoverOnly} groupSlug={groupSlug} />
      ))}
    </div>
  );
}

function Card({
  collection,
  coverOnly,
  groupSlug,
}: {
  collection: CollectionSummary;
  coverOnly?: boolean;
  groupSlug?: string;
}) {
  const href = groupSlug ? `/c/${collection.slug}?g=${groupSlug}` : `/c/${collection.slug}`;

  if (coverOnly) {
    const { cleanUrl, style: framingStyle } = parseMediaFraming(collection.coverUrl);
    return (
      <Link
        href={href}
        aria-label={collection.title}
        title={collection.title}
        style={{ aspectRatio: '4 / 3' }}
        className="group relative flex aspect-[4/3] w-full items-center justify-center p-3 rounded-2xl transition-all duration-300 hover:scale-105 hover:opacity-95 cursor-pointer"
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
      href={href}
    />
  );
}
