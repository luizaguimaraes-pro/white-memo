import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getTenantConfig, getTenantVocabulary } from '@/lib/brand/tenant';
import { prisma } from '@/lib/db';
import { MediaType, PublishStatus, OcrStatus } from '@/generated/prisma';
import { getItem, getRelatedItems } from '@/lib/queries';
import { Breadcrumbs, ItemCard, MediaBadge, SectionHeading } from '@/components/acervo';
import { resolveItemBreadcrumbs } from '@/lib/acervo/breadcrumbs';
import { DownloadManager } from '@/components/acervo/download-manager';
import { MediaViewer } from '@/components/acervo/media-viewer';
import { ItemDetailLayout } from '@/components/acervo/item-detail-layout';
import { MediaViewMode } from '@/components/book-reader/types';
import { formatItemDate, formatLocation, toEmbedUrl, isImageMedia, getYoutubeThumbnail, detectVideoMimeType } from '@/lib/acervo';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { ContributionForm } from '@/components/public/contribution-form';

interface ItemPageProps {
  readonly params: Promise<{ readonly slug: string }>;
  readonly searchParams?: Promise<{
    readonly fileId?: string;
    readonly pagina?: string;
    readonly q?: string;
    readonly c?: string;
    readonly g?: string;
    readonly p?: string;
  }>;
}

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: ItemPageProps): Promise<Metadata> {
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

export default async function ItemPage({ params, searchParams }: ItemPageProps) {
  const config = await getTenantConfig();
  const vocabulary = await getTenantVocabulary();
  const { slug } = await params;
  const sp = (await searchParams) ?? {};
  const { fileId, pagina } = sp;
  const parsedPage = pagina ? parseInt(pagina, 10) : undefined;
  const initialPage = parsedPage && !isNaN(parsedPage) && parsedPage >= 1 ? parsedPage : undefined;
  const item = await getItem(slug);
  if (!item) notFound();

  const collectionIds = item.collections.map((link) => link.collection.id);
  const related = await getRelatedItems(item.id, collectionIds);
  const dateLabel = formatItemDate(item.datePrecision, item.dateStart, item.dateEnd);
  const location = formatLocation(item.locationState, item.locationCity);
  const embed = toEmbedUrl(item.embedUrl);

  const allFiles = [...item.files];
  if (embed && !allFiles.some((f) => f.url === item.embedUrl || toEmbedUrl(f.url) === embed)) {
    allFiles.unshift({
      id: 'legacy-embed',
      itemId: item.id,
      url: item.embedUrl!,
      thumbnailUrl: getYoutubeThumbnail(item.embedUrl),
      fileName: 'video-principal',
      originalName: 'Vídeo Externo',
      mimeType: detectVideoMimeType(item.embedUrl),
      sizeBytes: null,
      checksum: null,
      position: -1,
      caption: null,
      ocrStatus: OcrStatus.NAO_APLICAVEL,
      createdAt: item.createdAt,
    });
  }

  const resolvedBreadcrumbs = resolveItemBreadcrumbs({
    item,
    searchParams: {
      c: sp.c,
      g: sp.g,
      p: sp.p,
      q: sp.q,
    },
    vocabulary,
  });

  const publishedPersons = await prisma.person.findMany({
    where: { status: PublishStatus.PUBLICADO },
    select: { id: true, name: true, slug: true },
  });

  const session = await getServerSession(authOptions);

  return (
    <div className="container-memo py-6 sm:py-12">
      <Breadcrumbs
        trail={resolvedBreadcrumbs.trail}
        alternateCollections={resolvedBreadcrumbs.alternateCollections}
        itemSlug={item.slug}
      />

      <ItemDetailLayout
        mediaType={item.type}
        defaultMode={item.type === MediaType.LIVRO ? MediaViewMode.BOOK : MediaViewMode.STANDARD}
        mediaSlot={
          allFiles.length > 0 ? (
            <MediaViewer
              files={allFiles}
              itemTitle={item.title}
              rights={item.rights}
              mediaType={item.type}
              initialFileId={fileId}
              initialPage={initialPage}
            />
          ) : (
            <p className="rounded-card border border-dashed border-line bg-raised px-gutter py-6 text-sm text-ink-muted">
              Item catalogado. A digitalização deste material ainda não foi publicada.
            </p>
          )
        }
        infoSlot={
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <MediaBadge type={item.type} />
              {dateLabel && <span className="text-sm font-medium text-ink-muted">{dateLabel}</span>}
            </div>

            <h1 className="mt-4 text-2xl sm:text-3xl leading-tight font-bold tracking-tight break-words">{item.title}</h1>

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
        }
      />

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
                href={
                  resolvedBreadcrumbs.activeCollection
                    ? `/item/${other.slug}?c=${resolvedBreadcrumbs.activeCollection.slug}${
                        resolvedBreadcrumbs.activeCollection.groupSlug
                          ? `&g=${resolvedBreadcrumbs.activeCollection.groupSlug}`
                          : ''
                      }`
                    : undefined
                }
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
