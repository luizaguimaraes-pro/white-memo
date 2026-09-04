import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getTenantConfig } from '@/lib/brand/tenant';
import { prisma } from '@/lib/db';
import { getItem, getRelatedItems } from '@/lib/queries';
import { Breadcrumbs, ItemCard, MediaBadge, SectionHeading } from '@/components/acervo';
import { DownloadManager } from '@/components/acervo/download-manager';
import { MediaViewer } from '@/components/acervo/media-viewer';
import { formatItemDate, formatLocation, toEmbedUrl, isImageMedia } from '@/lib/acervo';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { ContributionForm } from '@/components/public/contribution-form';

type Props = { params: Promise<{ slug: string }> };

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const item = await getItem(slug);
  if (!item) return {};
  
  const config = await getTenantConfig();
  const firstFile = item.files[0];
  const isFirstImage = firstFile && isImageMedia(firstFile.mimeType, firstFile.fileName || firstFile.url);
  const coverUrl = firstFile?.thumbnailUrl || (isFirstImage ? firstFile?.url : undefined);

  return { 
    title: item.title, 
    description: item.description ?? undefined,
    openGraph: {
      title: item.title,
      description: item.description ?? undefined,
      images: coverUrl ? [{ url: coverUrl }] : undefined,
      type: 'article',
      siteName: config.institution.name,
    },
    twitter: {
      card: 'summary_large_image',
      title: item.title,
      description: item.description ?? undefined,
      images: coverUrl ? [coverUrl] : undefined,
    }
  };
}

export default async function ItemPage({ params }: Props) {
  const config = await getTenantConfig();
  const { slug } = await params;
  const item = await getItem(slug);
  if (!item) notFound();

  const collectionIds = item.collections.map((link) => link.collection.id);
  const related = await getRelatedItems(item.id, collectionIds);

  const dateLabel = formatItemDate(item.datePrecision, item.dateStart, item.dateEnd);
  const location = formatLocation(item.locationState, item.locationCity);
  const embed = toEmbedUrl(item.embedUrl);

  // A primeira coleção define a trilha de navegação; as demais aparecem como
  // vínculos na ficha. Um item pode estar em várias, mas a trilha precisa de
  // um caminho só para não confundir de onde o visitante veio.
  const primary = item.collections[0]?.collection;

  const publishedPersons = await prisma.person.findMany({
    where: { status: 'PUBLICADO' },
    select: { id: true, name: true, slug: true },
  });

  const session = await getServerSession(authOptions);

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
            <div className="relative w-full overflow-hidden rounded-card border border-line-subtle bg-black shadow-sm aspect-video">
              <iframe
                src={embed}
                title={item.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                allowFullScreen
                className="absolute inset-0 size-full border-0"
              />
            </div>
          ) : item.files.length > 0 ? (
            <MediaViewer
              files={item.files}
              itemTitle={item.title}
              rights={item.rights}
              mediaType={item.type}
            />
          ) : (
            <p className="rounded-card border border-dashed border-line bg-raised px-gutter py-6 text-sm text-ink-muted">
              Item catalogado. A digitalização deste material ainda não foi publicada.
            </p>
          )}
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-3">
            <MediaBadge type={item.type} />
            {dateLabel && <span className="text-sm font-medium text-ink-muted">{dateLabel}</span>}
          </div>

          <h1 className="mt-4 text-3xl leading-tight font-bold tracking-tight break-words">{item.title}</h1>

          {item.description && (
            <p className="prose-memo mt-5 break-words whitespace-pre-wrap">{item.description}</p>
          )}

          <dl className="mt-8 divide-y divide-line-subtle border-t border-line-subtle">
            {location && <Row label="Localização">{location}</Row>}

            {item.event && (
              <Row label="Evento">
                <span>{item.event.name}</span>
              </Row>
            )}

            {(() => {
              const names = (item.peopleText ?? item.people.map((l) => l.person.name).join(', '))
                .split(',')
                .map((n) => n.trim())
                .filter(Boolean);

              if (names.length === 0) return null;

              return (
                <Row label="Pessoas">
                  <span className="flex flex-wrap gap-x-2 gap-y-1">
                    {names.map((name, index) => {
                      const clean = name.trim().toLowerCase();
                      const person = publishedPersons.find(
                        (p) =>
                          p.name.trim().toLowerCase() === clean ||
                          p.slug.toLowerCase() === clean.replace(/\s+/g, '-'),
                      );

                      return (
                        <span key={name + index}>
                          {person ? (
                            <Link
                              href={`/p/${person.slug}`}
                              className="text-link underline-offset-4 hover:underline"
                            >
                              {name}
                            </Link>
                          ) : (
                            name
                          )}
                          {index < names.length - 1 && ','}
                        </span>
                      );
                    })}
                  </span>
                </Row>
              );
            })()}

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

          {config.features.downloads && item.files.length > 0 && (
            <DownloadManager files={item.files} itemTitle={item.title} />
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section id="relacionado" className="mt-section scroll-mt-24">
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

      <section id="contribuir" className="mt-section scroll-mt-24">
        <ContributionForm itemId={item.id} userId={(session?.user as { id?: string } | undefined)?.id} />
      </section>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)] gap-4 py-row">
      <dt className="text-sm font-semibold text-ink-2 shrink-0">{label}</dt>
      <dd className="min-w-0 text-sm text-ink break-words">{children}</dd>
    </div>
  );
}
