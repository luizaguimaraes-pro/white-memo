import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { MediaType, PublishStatus } from '@/generated/prisma';
import { Breadcrumbs, MediaBadge, SectionHeading } from '@/components/acervo';
import { ItemDetailLayout } from '@/components/acervo/item-detail-layout';
import { MediaViewer } from '@/components/acervo/media-viewer';
import { parseMediaFraming } from '@/lib/media/framing';
import { formatLocation } from '@/lib/acervo';
import { HiOutlinePhoto, HiArrowDownTray, HiArrowLeft } from 'react-icons/hi2';
import { getTenantConfig } from '@/lib/brand/tenant';
import { DEFAULT_INDEXABLE_ROBOTS, resolvePublicBaseUrl, toAbsoluteUrl } from '@/lib/seo/url';

interface AlbumImagePageProps {
  readonly params: Promise<{ readonly slug: string; readonly imageId: string }>;
}

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: AlbumImagePageProps): Promise<Metadata> {
  const { slug, imageId } = await params;
  const person = await prisma.person.findUnique({
    where: { slug },
    include: { albumImages: true },
  });
  if (!person || person.status !== PublishStatus.PUBLICADO) return {};

  const currentImage = person.albumImages.find((img) => img.id === imageId);
  if (!currentImage) return {};

  const config = await getTenantConfig();
  const baseUrl = await resolvePublicBaseUrl(config.institution.url);
  const canonicalUrl = `${baseUrl}/p/${encodeURIComponent(person.slug)}/album/${encodeURIComponent(currentImage.id)}`;

  const isCustomCover = !currentImage.caption || currentImage.caption === '$$custom_cover$$' || currentImage.caption.includes('custom_cover');
  const cleanCaption = isCustomCover ? null : currentImage.caption;
  const title = cleanCaption
    ? `${cleanCaption} | Álbum de ${person.name}`
    : `Fotografia | Álbum de ${person.name}`;
  const description = cleanCaption || `Fotografia do acervo e álbum pessoal de ${person.name}`;

  const imageAbsolute = toAbsoluteUrl(currentImage.url, baseUrl);

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: DEFAULT_INDEXABLE_ROBOTS,
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      images: [{ url: imageAbsolute, alt: title }],
      type: 'article',
      siteName: config.institution.name,
      locale: config.institution.locale ? config.institution.locale.replace('-', '_') : 'pt_BR',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [imageAbsolute],
    },
    other: {
      'DC.title': title,
      'DC.description': description,
      'DC.creator': person.name,
      'DC.identifier': canonicalUrl,
      'DC.type': 'Image',
      ...(currentImage.rights ? { 'DC.rights': currentImage.rights } : {}),
      ...(currentImage.dateText ? { 'DC.date': currentImage.dateText } : {}),
    },
  };
}

export default async function AlbumImagePage({ params }: AlbumImagePageProps) {
  const { slug, imageId } = await params;
  const config = await getTenantConfig();

  const person = await prisma.person.findUnique({
    where: { slug },
    include: {
      albumImages: { orderBy: { position: 'asc' } },
      roles: { orderBy: { position: 'asc' } },
    },
  });

  if (!person || person.status !== PublishStatus.PUBLICADO) notFound();

  const currentImage = person.albumImages.find((img) => img.id === imageId);
  if (!currentImage) notFound();

  const isCurrentCustomCover = !currentImage.caption || currentImage.caption === '$$custom_cover$$' || currentImage.caption.includes('custom_cover');
  const cleanCurrentCaption = isCurrentCustomCover ? null : currentImage.caption;

  const validAlbumImages = person.albumImages.filter(
    (img) => !img.caption?.includes('custom_cover') && !img.url?.toLowerCase().endsWith('.pdf')
  );

  const allAlbumFiles = validAlbumImages.map((img) => ({
    id: img.id,
    url: img.url,
    fileName: img.originalName || img.fileName || 'Fotografia',
    mimeType: img.mimeType || 'image/jpeg',
    caption: img.caption && !img.caption.includes('custom_cover') ? img.caption : null,
  }));

  const otherImages = validAlbumImages.filter((img) => img.id !== imageId);
  const currentIndex = validAlbumImages.findIndex((img) => img.id === imageId);

  const prevImage = currentIndex > 0 ? validAlbumImages[currentIndex - 1] : null;
  const nextImage = currentIndex < validAlbumImages.length - 1 ? validAlbumImages[currentIndex + 1] : null;

  const itemTitle = `Fotografia de ${person.name}`;

  const locationLabel =
    formatLocation(currentImage.locationState, currentImage.locationCity) ||
    currentImage.locationCity?.trim() ||
    null;

  const peopleNames = (currentImage.peopleText ?? '')
    .split(',')
    .map((n) => n.trim())
    .filter(Boolean);

  const publishedPersons =
    peopleNames.length > 0
      ? await prisma.person.findMany({
          where: { status: PublishStatus.PUBLICADO },
          select: { id: true, name: true, slug: true },
        })
      : [];

  const hasMetadataRows = Boolean(
    currentImage.event ||
      locationLabel ||
      currentImage.dateText ||
      peopleNames.length > 0 ||
      currentImage.rights,
  );

  const baseUrl = await resolvePublicBaseUrl(config.institution.url);
  const canonicalUrl = `${baseUrl}/p/${encodeURIComponent(person.slug)}/album/${encodeURIComponent(currentImage.id)}`;
  const imageAbsolute = toAbsoluteUrl(currentImage.url, baseUrl);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ImageObject',
        '@id': `${canonicalUrl}#image`,
        contentUrl: imageAbsolute,
        url: canonicalUrl,
        name: cleanCurrentCaption || `Fotografia de ${person.name}`,
        caption: cleanCurrentCaption || `Fotografia de ${person.name}`,
        ...(currentImage.dateText ? { dateCreated: currentImage.dateText } : {}),
        ...(currentImage.rights ? { copyrightNotice: currentImage.rights } : {}),
        ...(locationLabel ? { contentLocation: { '@type': 'Place', name: locationLabel } } : {}),
        author: {
          '@type': 'Person',
          name: person.name,
        },
        copyrightHolder: {
          '@type': 'Organization',
          name: config.institution.name,
          url: baseUrl,
        },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${canonicalUrl}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Início', item: baseUrl },
          { '@type': 'ListItem', position: 2, name: 'Personalidades', item: `${baseUrl}/p` },
          { '@type': 'ListItem', position: 3, name: person.name, item: `${baseUrl}/p/${encodeURIComponent(person.slug)}` },
          { '@type': 'ListItem', position: 4, name: 'Álbum', item: `${baseUrl}/p/${encodeURIComponent(person.slug)}#album` },
          { '@type': 'ListItem', position: 5, name: `Foto ${currentIndex + 1}`, item: canonicalUrl },
        ],
      },
    ],
  };

  return (
    <div className="container-memo py-6 sm:py-12">
      <script
        type="application/ld+json"
        id="album-image-structured-data"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Breadcrumbs
        trail={[
          { label: 'Início', href: '/' },
          { label: person.name, href: `/p/${person.slug}` },
          { label: 'Álbum', href: `/p/${person.slug}#album` },
          { label: `Foto ${currentIndex + 1}` },
        ]}
      />

      <ItemDetailLayout
        mediaType={MediaType.IMAGEM}
        mediaSlot={
          <MediaViewer
            files={allAlbumFiles}
            itemTitle={itemTitle}
            rights={currentImage.rights}
            mediaType={MediaType.IMAGEM}
            initialFileId={currentImage.id}
            allowBookMode={false}
          />
        }
        infoSlot={
          <div className="flex flex-col">
            <div className="flex flex-wrap items-center gap-3">
              <MediaBadge type={MediaType.IMAGEM} />
              {currentImage.dateText && (
                <span className="text-xs sm:text-sm font-semibold text-ink-muted">
                  {currentImage.dateText}
                </span>
              )}
              <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                Álbum Pessoal • Foto {currentIndex + 1} de {person.albumImages.length}
              </span>
            </div>

            <h1 className="mt-4 text-2xl sm:text-3xl leading-tight font-bold tracking-tight text-ink-1 break-words">
              {itemTitle}
            </h1>

            {cleanCurrentCaption && (
              <p className="prose-memo mt-4 break-words [overflow-wrap:anywhere] whitespace-pre-wrap text-sm sm:text-base leading-relaxed text-gray-700">
                {cleanCurrentCaption}
              </p>
            )}

            {/* Cartão de Vínculo com a Personalidade */}
            <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-3.5 rounded-2xl border border-line-subtle bg-surface-elevated p-3.5 shadow-sm">
              <div className="flex min-w-0 flex-1 items-center gap-3.5">
                {person.coverUrl && (
                  <div className="size-12 shrink-0 overflow-hidden rounded-full border border-line-subtle bg-surface-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={person.coverUrl} alt="" className="size-full object-cover" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Personalidade
                  </span>
                  <Link
                    href={`/p/${person.slug}`}
                    className="block truncate font-bold text-ink-1 hover:text-link transition-colors"
                  >
                    {person.name}
                  </Link>
                  {person.roles && person.roles.length > 0 ? (
                    <span className="block truncate text-xs text-ink-2">
                      {person.roles.map((r) => (r.period ? `${r.title} (${r.period})` : r.title)).join(' • ')}
                    </span>
                  ) : person.role ? (
                    <span className="block truncate text-xs text-ink-2">{person.role}</span>
                  ) : null}
                </div>
              </div>
              <Link
                href={`/p/${person.slug}`}
                className="inline-flex w-full sm:w-auto shrink-0 items-center justify-center rounded-full border border-line-subtle px-3 py-1.5 text-xs font-semibold text-ink-2 hover:bg-surface-muted transition-colors"
              >
                Ver biografia →
              </Link>
            </div>

            {/* Metadados / Ficha Técnica do Registro */}
            {hasMetadataRows && (
              <dl className="mt-8 divide-y divide-line-subtle border-t border-line-subtle">
                {currentImage.event && (
                  <Row label="Evento">
                    <span>{currentImage.event}</span>
                  </Row>
                )}

                {locationLabel && <Row label="Localização">{locationLabel}</Row>}

                {currentImage.dateText && <Row label="Data">{currentImage.dateText}</Row>}

                {peopleNames.length > 0 && (
                  <Row label="Pessoas">
                    <span className="flex flex-wrap gap-x-2 gap-y-1">
                      {peopleNames.map((name, index) => {
                        const clean = name.trim().toLowerCase();
                        const matched = publishedPersons.find(
                          (p) =>
                            p.name.trim().toLowerCase() === clean ||
                            p.slug.toLowerCase() === clean.replace(/\s+/g, '-'),
                        );

                        return (
                          <span key={name + index}>
                            {matched ? (
                              <Link
                                href={`/p/${matched.slug}`}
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
                            {index < peopleNames.length - 1 && ','}
                          </span>
                        );
                      })}
                    </span>
                  </Row>
                )}

                {currentImage.rights && <Row label="Direitos autorais">{currentImage.rights}</Row>}
              </dl>
            )}

            {/* Ações e Navegação entre fotos */}
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-line-subtle/60 pt-6">
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={currentImage.url}
                  download={currentImage.originalName || currentImage.fileName || 'fotografia.jpg'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-ink-1 px-4 py-2.5 text-sm font-semibold text-surface-elevated shadow-sm hover:bg-ink-2 transition-colors"
                >
                  <HiArrowDownTray className="size-4" />
                  Baixar imagem
                </a>

                <Link
                  href={`/p/${person.slug}#album`}
                  className="inline-flex items-center gap-2 rounded-xl border border-line-subtle bg-surface-elevated px-4 py-2.5 text-sm font-semibold text-ink-1 hover:bg-surface-muted transition-colors"
                >
                  <HiArrowLeft className="size-4" />
                  Voltar ao perfil
                </Link>
              </div>

              {/* Botões anterior / próximo */}
              <div className="flex items-center gap-2">
                {prevImage && (
                  <Link
                    href={`/p/${person.slug}/album/${prevImage.id}`}
                    className="rounded-xl border border-line-subtle bg-surface-elevated px-3 py-2 text-xs font-semibold text-ink-2 hover:bg-surface-muted transition-colors"
                    title="Foto anterior"
                  >
                    ← Anterior
                  </Link>
                )}
                {nextImage && (
                  <Link
                    href={`/p/${person.slug}/album/${nextImage.id}`}
                    className="rounded-xl border border-line-subtle bg-surface-elevated px-3 py-2 text-xs font-semibold text-ink-2 hover:bg-surface-muted transition-colors"
                    title="Próxima foto"
                  >
                    Próxima →
                  </Link>
                )}
              </div>
            </div>
          </div>
        }
      />

      {/* Outras fotos do álbum */}
      {otherImages.length > 0 && (
        <section className="mt-section scroll-mt-24 border-t border-line-subtle pt-12">
          <SectionHeading
            title="Outras fotografias do álbum"
            description={`Mais registros do acervo fotográfico de ${person.name}.`}
          />
          <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {otherImages.map((image) => {
              const { cleanUrl: imgCleanUrl, style: imgFramingStyle } = parseMediaFraming(image.url);
              return (
                <article
                  key={image.id}
                  className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line-subtle bg-surface-elevated shadow-sm transition-all duration-300 ease-out hover:-translate-y-1.5 hover:shadow-xl hover:border-line"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imgCleanUrl || image.url}
                      alt={image.caption ? image.caption : `Fotografia de ${person.name}`}
                      style={imgFramingStyle}
                      className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100 pointer-events-none" />

                    <span className="absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-black/65 px-2.5 py-1 text-[10px] font-bold tracking-wide text-white uppercase backdrop-blur-md shadow-xs">
                      <HiOutlinePhoto className="size-3" />
                      Fotografia
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4 bg-surface-elevated">
                    <div className="flex-1">
                      {image.caption ? (
                        <p className="text-sm font-semibold leading-snug text-ink-1 line-clamp-2 transition-colors group-hover:text-action">
                          {image.caption}
                        </p>
                      ) : (
                        <p className="text-xs font-medium italic leading-snug text-ink-muted">
                          Sem legenda informada
                        </p>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-end border-t border-line-subtle/50 pt-2.5 text-xs">
                      <span className="flex items-center gap-1 font-semibold text-link transition-colors group-hover:text-action">
                        Ver registro <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span>
                      </span>
                    </div>
                  </div>

                  <Link
                    href={`/p/${person.slug}/album/${image.id}`}
                    className="absolute inset-0 z-20"
                    aria-label={image.caption || `Ver fotografia de ${person.name}`}
                  />
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,9rem)_minmax(0,1fr)] gap-1 sm:gap-4 py-row">
      <dt className="text-sm font-semibold text-ink-2 shrink-0">{label}</dt>
      <dd className="min-w-0 text-sm text-ink break-words [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}
