import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getTenantSkin, getTenantVocabulary } from '@/lib/brand/tenant';
import { getCollection } from '@/lib/queries';
import { Breadcrumbs, EmptyState, Eyebrow, ItemCard } from '@/components/acervo';
import { formatItemDate } from '@/lib/acervo';

type Props = { params: Promise<{ slug: string }> };

/** Iniciais para quando a personalidade não tem retrato cadastrado. */
function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? '') : '';
  return (first + last).toUpperCase();
}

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
  const skin = await getTenantSkin();
  const vocabulary = await getTenantVocabulary();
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

      {collection.people.length > 0 && (
        <section aria-labelledby="personalidades" className="mb-10">
          <h2
            id="personalidades"
            className="mb-3 text-xs font-bold tracking-widest text-ink-muted uppercase"
          >
            {collection.people.length === 1 ? vocabulary.person.one : vocabulary.person.many}
          </h2>

          <ul className="flex flex-wrap gap-3">
            {collection.people.map(({ person }) => (
              <li key={person.slug}>
                <Link
                  href={`/p/${person.slug}`}
                  className="flex items-center gap-3 rounded-pill border border-line-subtle bg-raised py-1.5 pr-4 pl-1.5 transition-colors hover:border-line hover:bg-surface-2-hover"
                >
                {person.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={person.coverUrl}
                    alt=""
                    className="size-8 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <span
                    aria-hidden
                    className="grid size-8 shrink-0 place-items-center rounded-full bg-sunken text-[11px] font-bold text-ink-muted"
                  >
                    {initials(person.name)}
                  </span>
                )}
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-ink">{person.name}</span>
                  {person.role && (
                    <span className="block text-xs text-ink-muted">{person.role}</span>
                  )}
                </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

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
