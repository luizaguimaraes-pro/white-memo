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
import { formatItemDate, formatLocation, toEmbedUrl, isImageMedia, getYoutubeThumbnail, detectVideoMimeType, isExternalVideoUrl } from '@/lib/acervo';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { ContributionForm } from '@/components/public/contribution-form';
import { ItemStructuredData } from '@/components/seo';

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
  const rawInstitutionUrl = config.institution.url?.replace(/\/$/, '');
  const fallbackUrl =
    (process.env.APP_URL || process.env.NEXT_PUBLIC_SITE_URL)?.replace(/\/$/, '') || 'http://localhost:3000';
  const baseUrl = rawInstitutionUrl && rawInstitutionUrl.startsWith('http') ? rawInstitutionUrl : fallbackUrl;
  const canonicalUrl = `${baseUrl}/item/${encodeURIComponent(item.slug)}`;

  const firstFile = item.files[0];
  const isFirstImage = firstFile && isImageMedia(firstFile.mimeType, firstFile.fileName || firstFile.url);
  const coverUrl = firstFile?.thumbnailUrl || (isFirstImage ? firstFile?.url : undefined);

  // Mapeia todas as imagens anexadas para rich snippets e OpenGraph
  const ogImages: Array<{ url: string; alt?: string }> = [];
  for (const file of item.files) {
    if (isImageMedia(file.mimeType, file.fileName || file.url) || file.thumbnailUrl) {
      const imgUrl = file.thumbnailUrl || file.url;
      const fullUrl = imgUrl.startsWith('http') ? imgUrl : `${baseUrl}${imgUrl.startsWith('/') ? '' : '/'}${imgUrl}`;
      ogImages.push({
        url: fullUrl,
        alt: file.caption || item.title,
      });
    }
  }
  if (ogImages.length === 0 && coverUrl) {
    const fullCover = coverUrl.startsWith('http') ? coverUrl : `${baseUrl}${coverUrl.startsWith('/') ? '' : '/'}${coverUrl}`;
    ogImages.push({ url: fullCover, alt: item.title });
  }

  // Detecta se há vídeo anexado ou incorporado
  const videoFile = item.files.find((f) => f.mimeType?.startsWith('video/') || isExternalVideoUrl(f.url));
  const videoUrl = item.embedUrl || videoFile?.url;

  const creatorNames = (item.peopleText ?? item.people?.map((p) => p.person.name).join(', ') ?? '')
    .split(',')
    .map((n) => n.trim())
    .filter(Boolean);

  return {
    title: item.title,
    description: item.description ?? undefined,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-image-preview': 'large',
        'max-video-preview': -1,
        'max-snippet': -1,
      },
    },
    openGraph: {
      title: item.title,
      description: item.description ?? undefined,
      url: canonicalUrl,
      images: ogImages.length > 0 ? ogImages.slice(0, 4) : undefined,
      videos: videoUrl ? [{ url: videoUrl }] : undefined,
      type: item.type === MediaType.VIDEO ? 'video.other' : 'article',
      siteName: config.institution.name,
      locale: config.institution.locale ? config.institution.locale.replace('-', '_') : 'pt_BR',
    },
    twitter: {
      card: 'summary_large_image',
      title: item.title,
      description: item.description ?? undefined,
      images: ogImages.length > 0 ? [ogImages[0].url] : undefined,
    },
    other: {
      'DC.title': item.title,
      'DC.description': item.description ?? item.title,
      'DC.identifier': canonicalUrl,
      'DC.type': item.type,
      ...(creatorNames.length > 0 ? { 'DC.creator': creatorNames.join(', ') } : {}),
      ...(item.rights ? { 'DC.rights': item.rights } : {}),
      ...(item.dateStart ? { 'DC.date': item.dateStart.toISOString() } : {}),
    },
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

      <ItemStructuredData item={item} config={config} />

      {/* Galeria semântica de mídias e documentos para rastreabilidade e indexação pelo Googlebot */}
      {allFiles.length > 0 && (
        <section
          id="midias-anexadas"
          aria-label="Documentos e mídias digitalizadas do item"
          className="mt-8 rounded-2xl border border-line-subtle bg-surface-elevated p-6 shadow-xs scroll-mt-24"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-subtle pb-4">
            <div>
              <h2 className="text-base font-bold text-ink-1">
                Documentos e Mídias Digitais ({allFiles.length})
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Arquivos de imagem, vídeo, áudio e documentos históricos vinculados a este registro.
              </p>
            </div>
            {item.rights && (
              <span className="text-[11px] font-medium text-ink-muted">
                {item.rights}
              </span>
            )}
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {allFiles.map((file, idx) => {
              const isImg = isImageMedia(file.mimeType, file.fileName || file.url);
              const isVid = file.mimeType?.startsWith('video/') || isExternalVideoUrl(file.url);
              const isPdf = file.mimeType === 'application/pdf' || file.fileName?.endsWith('.pdf');
              const isAud = file.mimeType?.startsWith('audio/');
              const fileThumb = file.thumbnailUrl || (isImg ? file.url : undefined);
              const fileLabel = file.caption || file.originalName || file.fileName || `Arquivo ${idx + 1}`;

              return (
                <figure
                  key={file.id}
                  className="group relative flex flex-col overflow-hidden rounded-xl border border-line-subtle bg-surface-muted/30 p-2.5 text-xs transition-all hover:border-line hover:shadow-sm"
                >
                  <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-surface-muted">
                    {fileThumb ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={fileThumb}
                        alt={fileLabel}
                        loading="lazy"
                        className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex size-full flex-col items-center justify-center p-2 text-center text-ink-muted">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-ink-2">
                          {isPdf ? 'Documento PDF' : isVid ? 'Vídeo' : isAud ? 'Áudio' : 'Arquivo'}
                        </span>
                        {file.sizeBytes && (
                          <span className="mt-1 text-[10px] text-ink-muted">
                            {(file.sizeBytes / (1024 * 1024)).toFixed(1)} MB
                          </span>
                        )}
                      </div>
                    )}

                    <span className="absolute top-1.5 left-1.5 rounded-full bg-black/60 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white backdrop-blur-xs">
                      {isImg ? 'Foto' : isVid ? 'Vídeo' : isPdf ? 'PDF' : isAud ? 'Áudio' : 'Mídia'}
                    </span>
                  </div>

                  <figcaption className="mt-2.5 flex flex-1 flex-col justify-between">
                    <div>
                      <Link
                        href={`/item/${item.slug}?fileId=${file.id}`}
                        className="font-medium text-ink-1 line-clamp-2 hover:text-action hover:underline"
                        title={fileLabel}
                      >
                        {fileLabel}
                      </Link>
                      {file.caption && (
                        <p className="mt-0.5 text-[10px] text-ink-muted truncate" title={file.caption}>
                          {file.caption}
                        </p>
                      )}
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-2 pt-1 border-t border-line-subtle/40">
                      <Link
                        href={`/item/${item.slug}?fileId=${file.id}`}
                        className="text-[11px] font-semibold text-link hover:underline"
                      >
                        Visualizar
                      </Link>
                      {isPdf && (
                        <a
                          href={file.url}
                          target="_blank"
                          rel="noopener noreferrer alternate"
                          type="application/pdf"
                          className="text-[11px] font-semibold text-ink-muted hover:text-ink-1 hover:underline"
                        >
                          PDF ↗
                        </a>
                      )}
                    </div>
                  </figcaption>
                </figure>
              );
            })}
          </div>
        </section>
      )}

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
