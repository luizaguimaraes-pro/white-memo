import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPerson } from '@/lib/queries';
import { Breadcrumbs, CollectionCard, EmptyState, ItemCard, SectionHeading } from '@/components/acervo';
import { formatItemDate } from '@/lib/acervo';
import { getTenantVocabulary } from '@/lib/brand/tenant';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const person = await getPerson(slug);
  if (!person) return {};
  return {
    title: person.name,
    description: person.biography?.slice(0, 160) ?? person.role ?? undefined,
  };
}

/**
 * Verbete público da personalidade.
 *
 * É a página que faltava para `kind: PERSONALIDADE` fazer sentido: aquela
 * coleção sai de todas as listagens gerais de propósito, e sem um verbete
 * apontando para ela o visitante não teria como chegar — ficava alcançável só
 * por URL direta.
 */
export default async function PersonPage({ params }: Props) {
  const vocabulary = await getTenantVocabulary();
  const { slug } = await params;
  const person = await getPerson(slug);

  // Rascunho não é 404 por acaso: uma ficha em preparação não deve confirmar
  // ao visitante que a pessoa está no acervo.
  if (!person || person.status !== 'PUBLICADO') notFound();

  const lifespan = [
    person.birthDate?.getUTCFullYear(),
    person.deathDate?.getUTCFullYear(),
  ];
  const lifeLabel = lifespan[0] ? `${lifespan[0]} – ${lifespan[1] ?? ''}`.trim() : null;

  return (
    <div className="container-memo py-12">
      <Breadcrumbs
        trail={[{ label: 'Início', href: '/' }, { label: person.name }]}
      />

      <header className="mb-12 flex flex-col gap-6 sm:flex-row sm:items-start">
        {person.coverUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={person.coverUrl}
            alt=""
            className="size-40 shrink-0 rounded-card border border-line-subtle object-cover"
          />
        )}

        <div className="min-w-0">
          <h1 className="text-3xl font-bold tracking-tight">{person.name}</h1>
          {person.role && <p className="mt-1 text-lg text-ink-2">{person.role}</p>}
          {lifeLabel && (
            <p className="mt-1 text-sm font-medium text-ink-muted tabular-nums">{lifeLabel}</p>
          )}
          {person.biography && <p className="prose-memo mt-5 max-w-2xl">{person.biography}</p>}
        </div>
      </header>

      {person.albumImages.length > 0 && (
        <section className="mb-12">
          <SectionHeading title="Álbum" />
          <div className="grid gap-gutter sm:grid-cols-3 lg:grid-cols-4">
            {person.albumImages.map((image) => (
              <figure key={image.id} className="flex flex-col gap-1.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={image.url}
                  // Vazio quando há legenda: a `figcaption` já está associada
                  // pela `figure`, e repetir faz o leitor de tela ler duas vezes.
                  alt={image.caption ? '' : `Fotografia de ${person.name}`}
                  className="aspect-square w-full rounded-card border border-line-subtle object-cover"
                />
                {image.caption && (
                  <figcaption className="text-xs leading-snug text-ink-muted">
                    {image.caption}
                  </figcaption>
                )}
              </figure>
            ))}
          </div>
        </section>
      )}

      {person.collections.length > 0 && (
        <section className="mb-12">
          <SectionHeading
            title={
              person.collections.length === 1
                ? vocabulary.collection.one
                : vocabulary.collection.many
            }
          />
          <div className="grid gap-gutter sm:grid-cols-2 lg:grid-cols-3">
            {person.collections.map(({ collection }) => (
              <CollectionCard
                key={collection.id}
                slug={collection.slug}
                title={collection.title}
                description={collection.description}
                eyebrow={collection.eyebrow}
                coverUrl={collection.coverUrl}
                itemCount={collection._count.items}
              />
            ))}
          </div>
        </section>
      )}

      <section>
        <SectionHeading title={`${vocabulary.item.many} em que aparece`} />
        {person.items.length === 0 ? (
          <EmptyState title={`Nenhum ${vocabulary.item.one.toLowerCase()} publicado menciona esta ${vocabulary.person.one.toLowerCase()} ainda`} />
        ) : (
          <div className="grid gap-gutter sm:grid-cols-2 lg:grid-cols-4">
            {person.items.map(({ item }) => (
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
      </section>
    </div>
  );
}
