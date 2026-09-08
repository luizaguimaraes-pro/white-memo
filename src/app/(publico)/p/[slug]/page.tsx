import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PublishStatus } from '@/generated/prisma';
import { getPerson } from '@/lib/queries';
import { Breadcrumbs, CollectionCard, SectionHeading } from '@/components/acervo';
import { getTenantVocabulary } from '@/lib/brand/tenant';
import { parseMediaFraming } from '@/lib/media/framing';

interface PersonPageProps {
  readonly params: Promise<{ readonly slug: string }>;
}

export async function generateMetadata({ params }: PersonPageProps): Promise<Metadata> {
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
 * Apresenta o perfil da personalidade, seu álbum pessoal curado e as coleções
 * vinculadas.
 */
export default async function PersonPage({ params }: PersonPageProps) {
  const vocabulary = await getTenantVocabulary();
  const { slug } = await params;
  const person = await getPerson(slug);

  // Rascunho não é 404 por acaso: uma ficha em preparação não deve confirmar
  // ao visitante que a pessoa está no acervo.
  if (!person || person.status !== PublishStatus.PUBLICADO) notFound();

  const lifespan = [
    person.birthDate?.getUTCFullYear(),
    person.deathDate?.getUTCFullYear(),
  ];
  const lifeLabel = lifespan[0] ? `${lifespan[0]} – ${lifespan[1] ?? ''}`.trim() : null;

  const { cleanUrl: coverCleanUrl, style: coverFramingStyle } = parseMediaFraming(person.coverUrl);

  return (
    <div className="container-memo py-12">
      <Breadcrumbs
        trail={[{ label: 'Início', href: '/' }, { label: person.name }]}
      />

      <header className="mb-12 flex flex-col gap-6 sm:flex-row sm:items-start">
        {person.coverUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverCleanUrl || person.coverUrl}
            alt=""
            style={coverFramingStyle}
            className="size-40 shrink-0 rounded-card border border-line-subtle"
          />
        )}

        <div className="min-w-0">
          <h1 className="text-3xl font-bold tracking-tight break-words">{person.name}</h1>
          {person.role && <p className="mt-1 text-lg text-ink-2 break-words">{person.role}</p>}
          {lifeLabel && (
            <p className="mt-1 text-sm font-medium text-ink-muted tabular-nums">{lifeLabel}</p>
          )}
          {person.biography && <p className="prose-memo mt-5 max-w-2xl break-words whitespace-pre-wrap">{person.biography}</p>}
        </div>
      </header>

      {person.albumImages.length > 0 && (
        <section id="album" className="mb-12 scroll-mt-24">
          <SectionHeading title="Álbum" />
          <div className="grid gap-gutter sm:grid-cols-3 lg:grid-cols-4">
            {person.albumImages.map((image) => {
              const { cleanUrl: imgCleanUrl, style: imgFramingStyle } = parseMediaFraming(image.url);
              return (
                <figure key={image.id} className="flex flex-col gap-1.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imgCleanUrl || image.url}
                    // Vazio quando há legenda: a `figcaption` já está associada
                    // pela `figure`, e repetir faz o leitor de tela ler duas vezes.
                    alt={image.caption ? '' : `Fotografia de ${person.name}`}
                    style={imgFramingStyle}
                    className="aspect-square w-full rounded-card border border-line-subtle"
                  />
                  {image.caption && (
                    <figcaption className="text-xs leading-snug text-ink-muted break-words">
                      {image.caption}
                    </figcaption>
                  )}
                </figure>
              );
            })}
          </div>
        </section>
      )}

      {person.showCollections && person.collections.length > 0 && (
        <section id="colecao" className="mb-12 scroll-mt-24">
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
    </div>
  );
}
