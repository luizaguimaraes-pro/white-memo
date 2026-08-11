import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { skin } from '@config/index';
import { getCollection } from '@/lib/queries';
import { Breadcrumbs, EmptyState, Eyebrow, ItemCard } from '@/components/acervo';
import { formatItemDate } from '@/lib/acervo';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const collection = await getCollection(slug);
  if (!collection) return {};
  return {
    title: collection.title,
    description: collection.description ?? undefined,
  };
}

export default async function CollectionPage({ params }: Props) {
  const { slug } = await params;
  const collection = await getCollection(slug);
  if (!collection) notFound();

  // A skin decide se o acervo é vitrine (grade) ou instrumento de pesquisa
  // (lista densa). É a diferença entre um museu e um arquivo público.
  const layout = skin.layout.itemDisplay === 'list' ? 'list' : 'grid';

  return (
    <div className="container-memo py-12">
      <Breadcrumbs
        trail={[
          { label: 'Início', href: '/' },
          ...(collection.group ? [{ label: collection.group.name, href: `/g/${collection.group.slug}` }] : []),
          { label: collection.title },
        ]}
      />

      <header className="mb-10 max-w-3xl">
        {collection.eyebrow && <Eyebrow>{collection.eyebrow}</Eyebrow>}
        <h1 className="mt-3 text-3xl font-bold tracking-tight">{collection.title}</h1>
        {collection.description && <p className="prose-memo mt-4">{collection.description}</p>}
      </header>

      <div className="mb-6 flex items-center justify-between border-b border-line-subtle pb-3">
        <h2 className="text-xs font-bold tracking-widest text-ink-muted uppercase">
          {collection.items.length} {collection.items.length === 1 ? 'item disponível' : 'itens disponíveis'}
        </h2>
      </div>

      {collection.items.length === 0 ? (
        <EmptyState title="Esta coleção ainda não tem itens publicados" />
      ) : layout === 'list' ? (
        <div>
          {collection.items.map(({ item }) => (
            <ItemCard
              key={item.id}
              layout="list"
              slug={item.slug}
              title={item.title}
              description={item.description}
              type={item.type}
              dateLabel={formatItemDate(item.datePrecision, item.dateStart, item.dateEnd)}
              coverUrl={item.files[0]?.thumbnailUrl ?? item.files[0]?.url}
            />
          ))}
        </div>
      ) : (
        <div className="grid gap-gutter sm:grid-cols-2 lg:grid-cols-4">
          {collection.items.map(({ item }) => (
            <ItemCard
              key={item.id}
              slug={item.slug}
              title={item.title}
              description={item.description}
              type={item.type}
              dateLabel={formatItemDate(item.datePrecision, item.dateStart, item.dateEnd)}
              coverUrl={item.files[0]?.thumbnailUrl ?? item.files[0]?.url}
            />
          ))}
        </div>
      )}
    </div>
  );
}
