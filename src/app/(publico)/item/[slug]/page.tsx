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
import { formatItemDate, formatLocation, toEmbedUrl, isImageMedia, getYoutubeThumbnail, detectVideoMimeType, isExternalVideoUrl, isDirectVideoUrl, getItemCoverUrl } from '@/lib/acervo';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { ContributionForm } from '@/components/public/contribution-form';
import { ItemStructuredData } from '@/components/seo';
import { isBookReadableAsset } from '@/lib/constants';
import { DEFAULT_INDEXABLE_ROBOTS, resolvePublicBaseUrl, toAbsoluteUrl } from '@/lib/seo/url';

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
  if (!item || (item.status && item.status !== PublishStatus.PUBLICADO)) return {};

  const config = await getTenantConfig();
  const baseUrl = await resolvePublicBaseUrl(config.institution.url);
  const canonicalUrl = `${baseUrl}/item/${encodeURIComponent(item.slug)}`;

  const firstFile = item.files[0];
  const isFirstImage = firstFile && isImageMedia(firstFile.mimeType, firstFile.fileName || fileNameFallback(firstFile));
  const coverUrl = firstFile?.thumbnailUrl || (isFirstImage ? firstFile?.url : undefined);

  // Mapeia todas as imagens anexadas para rich snippets e OpenGraph
  const ogImages: Array<{ url: string; alt?: string }> = [];
  for (const file of item.files) {
    if (isImageMedia(file.mimeType, file.fileName || file.url) || file.thumbnailUrl) {
      const imgUrl = file.thumbnailUrl || file.url;
      ogImages.push({
        url: toAbsoluteUrl(imgUrl, baseUrl),
        alt: file.caption || item.title,
      });
    }
  }
  if (ogImages.length === 0 && coverUrl) {
    ogImages.push({ url: toAbsoluteUrl(coverUrl, baseUrl), alt: item.title });
  }

  // Detecta se há vídeo anexado ou incorporado
  const videoFile = item.files.find((f) => f.mimeType?.startsWith('video/') || isExternalVideoUrl(f.url));
  const rawVideoUrl = item.embedUrl || videoFile?.url;
  const videoAbsoluteUrl = rawVideoUrl ? toAbsoluteUrl(rawVideoUrl, baseUrl) : undefined;

  if (ogImages.length === 0 && item.embedUrl) {
    const ytThumb = getYoutubeThumbnail(item.embedUrl);
    if (ytThumb) {
      ogImages.push({ url: ytThumb, alt: item.title });
    }
  }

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
    robots: DEFAULT_INDEXABLE_ROBOTS,
    openGraph: {
      title: item.title,
      description: item.description ?? undefined,
      url: canonicalUrl,
      images: ogImages.length > 0 ? ogImages.slice(0, 4) : undefined,
      videos: videoAbsoluteUrl ? [{ url: videoAbsoluteUrl }] : undefined,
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
  if (!item || (item.status && item.status !== PublishStatus.PUBLICADO)) notFound();

  const collectionIds = item.collections.map((link) => link.collection.id);
  const related = await getRelatedItems(item.id, collectionIds);
  const dateLabel = formatItemDate(item.datePrecision, item.dateStart, item.dateEnd);
  const location = formatLocation(item.locationState, item.locationCity);
  const embed = toEmbedUrl(item.embedUrl);
  const hasNativeEmbedVideo =
    Boolean(item.embedUrl) &&
    !embed &&
    (item.type === MediaType.VIDEO || isDirectVideoUrl(item.embedUrl));

  const allFiles = item.files.filter(
    (f) =>
      f.caption !== '$$custom_cover$$' &&
      f.fileName !== '$$custom_cover$$' &&
      f.originalName !== '$$custom_cover$$',
  );
  if (
    (embed || hasNativeEmbedVideo) &&
    !allFiles.some((f) => f.url === item.embedUrl || (embed && toEmbedUrl(f.url) === embed))
  ) {
    const siblingThumb = allFiles.find((f) => f.thumbnailUrl || isImageMedia(f.mimeType, f.fileName || f.url));
    const fallbackThumb =
      getYoutubeThumbnail(item.embedUrl) ||
      siblingThumb?.thumbnailUrl ||
      (siblingThumb ? siblingThumb.url : null);

    allFiles.unshift({
      id: 'legacy-embed',
      itemId: item.id,
      url: item.embedUrl!,
      thumbnailUrl: fallbackThumb,
      fileName: 'video-principal',
      originalName: hasNativeEmbedVideo ? 'Vídeo Principal' : 'Vídeo Externo',
      mimeType: hasNativeEmbedVideo ? 'video/mp4' : detectVideoMimeType(item.embedUrl),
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

  const baseUrl = await resolvePublicBaseUrl(config.institution.url);
  const session = await getServerSession(authOptions);
  const isBookReadable = isBookReadableAsset({ ...item, files: allFiles });

  return (
    <div className="container-memo py-3 sm:py-6 lg:py-8">
      <Breadcrumbs
        trail={resolvedBreadcrumbs.trail}
        alternateCollections={resolvedBreadcrumbs.alternateCollections}
        itemSlug={item.slug}
      />

      <ItemDetailLayout
        mediaType={item.type}
        isDocument={isBookReadable || item.type === MediaType.LIVRO || item.type === MediaType.DOCUMENTO}
        defaultMode={isBookReadable ? MediaViewMode.BOOK : MediaViewMode.STANDARD}
        headerSlot={
          <div className="w-full">
            <div className="flex flex-wrap items-center gap-2.5">
              <MediaBadge type={item.type} files={allFiles} />
              {dateLabel && <span className="text-xs sm:text-sm font-semibold text-ink-muted">{dateLabel}</span>}
            </div>

            <h1 className="mt-3 text-xl sm:text-3xl lg:text-4xl leading-tight font-extrabold tracking-tight text-gray-900 break-words [overflow-wrap:anywhere]">
              {item.title}
            </h1>
          </div>
        }
        mediaSlot={
          allFiles.length > 0 ? (
            <MediaViewer
              key={item.id}
              files={allFiles}
              itemTitle={item.title}
              rights={item.rights}
              mediaType={item.type}
              viewMode={isBookReadable ? MediaViewMode.BOOK : MediaViewMode.STANDARD}
              allowBookMode={isBookReadable}
              initialFileId={fileId}
              initialPage={initialPage}
            />
          ) : (
            <p className="rounded-card border border-dashed border-line bg-raised px-gutter py-6 text-sm text-ink-muted">
              Item catalogado. A digitalização deste material ainda não foi publicada.
            </p>
          )
        }
        downloadsSlot={
          config.features.downloads && allFiles.length > 0 ? (
            <DownloadManager files={allFiles} itemTitle={item.title} />
          ) : null
        }
        detailsSlot={
          <div className="w-full min-w-0 max-w-4xl">
            {item.description && (
              <p className="prose-memo mb-6 break-words [overflow-wrap:anywhere] whitespace-pre-wrap text-sm sm:text-base leading-relaxed text-gray-700">
                {item.description}
              </p>
            )}

            <dl className="divide-y divide-line-subtle border-t border-line-subtle">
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
                                title={`Ver perfil biográfico de ${name}`}
                                className="text-link underline-offset-4 hover:underline"
                              >
                                {name}
                              </Link>
                            ) : (
                              <Link
                                href={`/busca?q=${encodeURIComponent(name)}`}
                                title={`Ver acervos relacionados a ${name}`}
                                className="text-gray-700 underline-offset-4 hover:text-red-600 hover:underline"
                              >
                                {name}
                              </Link>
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
          </div>
        }
      />

      <ItemStructuredData item={item} config={config} baseUrl={baseUrl} />

      {related.length > 0 && (
        <section id="relacionado" className="mt-section scroll-mt-24">
          <SectionHeading title="Relacionados no acervo" />
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {related.map((other) => (
              <ItemCard
                key={other.id}
                compact
                slug={other.slug}
                title={other.title}
                description={other.description}
                type={other.type}
                files={other.files}
                dateLabel={formatItemDate(other.datePrecision, other.dateStart, other.dateEnd)}
                coverUrl={getItemCoverUrl(other)}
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

function fileNameFallback(file: { fileName?: string | null; url: string }): string {
  return file.fileName || file.url;
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,9rem)_minmax(0,1fr)] gap-1 sm:gap-4 py-row">
      <dt className="text-sm font-semibold text-ink-2 shrink-0">{label}</dt>
      <dd className="min-w-0 text-sm text-ink break-words [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}
