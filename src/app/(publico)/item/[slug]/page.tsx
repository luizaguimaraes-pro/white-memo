import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getTenantConfig } from '@/lib/brand/tenant';
import { getItem, getRelatedItems } from '@/lib/queries';
import { Breadcrumbs, ItemCard, MediaBadge, SectionHeading } from '@/components/acervo';
import { formatItemDate, formatLocation, toEmbedUrl } from '@/lib/acervo';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const item = await getItem(slug);
  if (!item) return {};
  return { title: item.title, description: item.description ?? undefined };
}

export default async function ItemPage({ params }: Props) {
  const config = await getTenantConfig();
  const { slug } = await params;
  const item = await getItem(slug);
  if (!item) notFound();

  const collectionIds = item.collections.map((link) => link.collection.id);
  const related = await getRelatedItems(item.id, collectionIds);
  const cover = item.files[0];

  const dateLabel = formatItemDate(item.datePrecision, item.dateStart, item.dateEnd);
  const location = formatLocation(item.locationState, item.locationCity);
  const embed = toEmbedUrl(item.embedUrl);

  // A primeira coleção define a trilha de navegação; as demais aparecem como
  // vínculos na ficha. Um item pode estar em várias, mas a trilha precisa de
  // um caminho só para não confundir de onde o visitante veio.
  const primary = item.collections[0]?.collection;

  return (
    <div className="container-memo py-12">
      <Breadcrumbs
        trail={[
          { label: 'Início', href: '/' },
          ...(primary?.group ? [{ label: primary.group.name, href: `/g/${primary.group.slug}` }] : []),
          ...(primary ? [{ label: primary.title, href: `/c/${primary.slug}` }] : []),
          { label: item.title },
        ]}
      />

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div>
          {embed ? (
            <div className="overflow-hidden rounded-card border border-line-subtle bg-inverse">
              <iframe
                src={embed}
                title={item.title}
                allow="accelerometer; clipboard-write; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                className="aspect-video w-full"
              />
            </div>
          ) : cover ? (
            <figure className="overflow-hidden rounded-card border border-line-subtle bg-sunken">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={cover.url}
                /*
                  Com legenda visível, o `alt` fica vazio de propósito: a
                  `figcaption` já está associada à imagem pela `figure`, e
                  repetir o texto no `alt` faz o leitor de tela anunciar a
                  mesma frase duas vezes. Sem legenda, o título do item é a
                  melhor descrição disponível.
                */
                alt={cover.caption ? '' : item.title}
                className="w-full object-contain"
              />
              {(cover.caption || item.rights) && (
                <figcaption className="border-t border-line-subtle px-gutter py-3 text-xs text-ink-muted">
                  {cover.caption && <span className="block text-ink-2">{cover.caption}</span>}
                  {item.rights && <span className="block">{item.rights}</span>}
                </figcaption>
              )}
            </figure>
          ) : (
            /*
              Sem digitalização, a página fica só com o texto. A arte gerada
              serve ao cartão da listagem, onde precisa haver algo no lugar da
              imagem; repetida em tela cheia aqui, ela ocupa o espaço nobre sem
              informar nada.
            */
            <p className="rounded-card border border-dashed border-line bg-raised px-gutter py-6 text-sm text-ink-muted">
              Item catalogado. A digitalização deste material ainda não foi publicada.
            </p>
          )}

          {item.files.length > 1 && (
            <div className="mt-4 grid grid-cols-4 gap-3">
              {item.files.map((file) => (
                <figure key={file.id} className="flex flex-col gap-1.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={file.thumbnailUrl ?? file.url}
                    // Vazio pelo mesmo motivo da capa: quando há legenda, ela
                    // é lida pela `figcaption`; quando não há, a miniatura é
                    // outra vista do mesmo item já descrito acima.
                    alt=""
                    className="aspect-square w-full rounded-sm border border-line-subtle object-cover"
                  />
                  {file.caption && (
                    <figcaption className="text-[11px] leading-snug text-ink-muted">
                      {file.caption}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          )}
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-3">
            <MediaBadge type={item.type} />
            {dateLabel && <span className="text-sm font-medium text-ink-muted">{dateLabel}</span>}
          </div>

          <h1 className="mt-4 text-3xl leading-tight font-bold tracking-tight">{item.title}</h1>

          {item.description && <p className="prose-memo mt-5">{item.description}</p>}

          <dl className="mt-8 divide-y divide-line-subtle border-t border-line-subtle">
            {location && <Row label="Localização">{location}</Row>}

            {item.event && (
              <Row label="Evento">
                <span>{item.event.name}</span>
              </Row>
            )}

            {item.people.length > 0 && (
              <Row label="Pessoas">
                <span className="flex flex-wrap gap-x-2 gap-y-1">
                  {item.people.map((link, index) => (
                    <span key={link.person.id}>
                      {/*
                        Só quem tem verbete publicado vira link. Apontar para
                        uma ficha em rascunho levaria o visitante a um 404 e
                        confirmaria que a pessoa está no acervo antes de a
                        curadoria ter aprovado.
                      */}
                      {link.person.status === 'PUBLICADO' ? (
                        <Link
                          href={`/p/${link.person.slug}`}
                          className="text-link underline-offset-4 hover:underline"
                        >
                          {link.person.name}
                        </Link>
                      ) : (
                        link.person.name
                      )}
                      {index < item.people.length - 1 && ','}
                    </span>
                  ))}
                </span>
              </Row>
            )}

            {item.collections.length > 0 && (
              <Row label={item.collections.length === 1 ? 'Coleção' : 'Coleções'}>
                <span className="flex flex-wrap gap-x-2 gap-y-1">
                  {item.collections.map((link) => (
                    <Link
                      key={link.collection.id}
                      href={`/c/${link.collection.slug}`}
                      className="text-link underline-offset-4 hover:underline"
                    >
                      {link.collection.title}
                    </Link>
                  ))}
                </span>
              </Row>
            )}

            {item.rights && <Row label="Direitos autorais">{item.rights}</Row>}

            {/*
              Data em que o item entrou no acervo público — não se confunde com
              a datação histórica lá em cima, que é quando o documento foi
              produzido. Um pesquisador que volta ao acervo precisa saber o que
              é novidade desde a última visita.
            */}
            {item.publishedAt && (
              <Row label="Publicado em">
                <time dateTime={item.publishedAt.toISOString()}>
                  {item.publishedAt.toLocaleDateString('pt-BR', {
                    day: '2-digit',
                    month: 'long',
                    year: 'numeric',
                  })}
                </time>
              </Row>
            )}
          </dl>

          {config.features.downloads && cover && (
            <a
              href={cover.url}
              download
              className="mt-8 inline-flex items-center gap-2 rounded-pill bg-action px-5 py-2.5 text-sm font-semibold text-on-action transition-colors hover:bg-action-hover"
            >
              Baixar arquivo
            </a>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-section">
          <SectionHeading title="Relacionados no acervo" />
          <div className="grid gap-gutter sm:grid-cols-2 lg:grid-cols-4">
            {related.map((other) => (
              <ItemCard
                key={other.id}
                slug={other.slug}
                title={other.title}
                description={other.description}
                type={other.type}
                dateLabel={formatItemDate(other.datePrecision, other.dateStart, other.dateEnd)}
                coverUrl={other.files[0]?.thumbnailUrl ?? other.files[0]?.url}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,9rem)_1fr] gap-4 py-row">
      <dt className="text-sm font-semibold text-ink-2">{label}</dt>
      <dd className="text-sm text-ink">{children}</dd>
    </div>
  );
}
