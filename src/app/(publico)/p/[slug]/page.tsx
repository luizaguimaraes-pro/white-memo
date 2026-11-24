import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PublishStatus } from '@/generated/prisma';
import { getPerson } from '@/lib/queries';
import { Breadcrumbs, CollectionCard, ItemCard, SectionHeading, Pagination, getItemCoverUrl } from '@/components/acervo';
import { getTenantVocabulary, getTenantConfig } from '@/lib/brand/tenant';
import { parseMediaFraming } from '@/lib/media/framing';
import { sanitizeRichHtml } from '@/lib/security/sanitize-html';
import { HiOutlinePhoto, HiArrowTopRightOnSquare, HiOutlineMagnifyingGlass } from 'react-icons/hi2';
import { AlbumSearchInput } from './album-search';
import { PersonStructuredData } from '@/components/seo';
import {
  DEFAULT_INDEXABLE_ROBOTS,
  NOINDEX_FOLLOW_ROBOTS,
  resolvePublicBaseUrl,
  toAbsoluteUrl,
} from '@/lib/seo/url';

interface PersonPageProps {
  readonly params: Promise<{ readonly slug: string }>;
  readonly searchParams?: Promise<{ readonly [key: string]: string | string[] | undefined }>;
}

export async function generateMetadata({ params, searchParams }: PersonPageProps): Promise<Metadata> {
  const [{ slug }, resolvedSp] = await Promise.all([
    params,
    searchParams ?? Promise.resolve({} as { readonly [key: string]: string | string[] | undefined }),
  ]);
  const person = await getPerson(slug, { itemsPerPage: 0 });
  if (!person || person.status !== PublishStatus.PUBLICADO) return {};

  const config = await getTenantConfig();
  const baseUrl = await resolvePublicBaseUrl(config.institution.url);
  const canonicalUrl = `${baseUrl}/p/${encodeURIComponent(person.slug)}`;
  const hasAlbumSearch = Boolean(
    (typeof resolvedSp.buscaAlbum === 'string' && resolvedSp.buscaAlbum.trim()) ||
      (typeof resolvedSp.q === 'string' && resolvedSp.q.trim()),
  );

  const cleanBio = person.biography
    ? person.biography.replace(/<[^>]*>/g, '').trim()
    : undefined;
  const description = cleanBio?.slice(0, 160) ?? person.role ?? undefined;

  const coverUrl = person.coverUrl;
  const coverAbsolute = coverUrl ? toAbsoluteUrl(coverUrl, baseUrl) : undefined;

  return {
    title: person.name,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: hasAlbumSearch ? NOINDEX_FOLLOW_ROBOTS : DEFAULT_INDEXABLE_ROBOTS,
    openGraph: {
      title: `${person.name} — ${person.role || 'Personalidade do Acervo'}`,
      description,
      url: canonicalUrl,
      images: coverAbsolute ? [{ url: coverAbsolute, alt: person.name }] : undefined,
      type: 'profile',
      siteName: config.institution.name,
      locale: config.institution.locale ? config.institution.locale.replace('-', '_') : 'pt_BR',
    },
    twitter: {
      card: 'summary_large_image',
      title: person.name,
      description,
      images: coverAbsolute ? [coverAbsolute] : undefined,
    },
    other: {
      'DC.title': person.name,
      'DC.description': description || person.name,
      'DC.identifier': canonicalUrl,
      'DC.type': 'Person',
    },
  };
}

/**
 * Verbete público da personalidade.
 *
 * Apresenta o perfil da personalidade, seu álbum pessoal curado e as coleções
 * vinculadas.
 */
export default async function PersonPage({ params, searchParams }: PersonPageProps) {
  const config = await getTenantConfig();
  const vocabulary = await getTenantVocabulary();
  const { slug } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : {};

  const ALBUM_PER_PAGE = 12;
  const ITEMS_PER_PAGE = 12;

  const rawAlbumPage =
    resolvedSearchParams?.paginaAlbum ??
    (!resolvedSearchParams?.paginaItens ? resolvedSearchParams?.pagina : undefined);
  const albumPageNumber = typeof rawAlbumPage === 'string' ? parseInt(rawAlbumPage, 10) : 1;
  const currentAlbumPage = Number.isInteger(albumPageNumber) && albumPageNumber > 0 ? albumPageNumber : 1;

  const rawItemsPage =
    resolvedSearchParams?.paginaItens ??
    (!resolvedSearchParams?.paginaAlbum ? resolvedSearchParams?.pagina : undefined);
  const itemsPageNumber = typeof rawItemsPage === 'string' ? parseInt(rawItemsPage, 10) : 1;
  const currentItemsPage = Number.isInteger(itemsPageNumber) && itemsPageNumber > 0 ? itemsPageNumber : 1;

  const person = await getPerson(slug, {
    itemsPage: currentItemsPage,
    itemsPerPage: ITEMS_PER_PAGE,
  });

  // Rascunho não é 404 por acaso: uma ficha em preparação não deve confirmar
  // ao visitante que a pessoa está no acervo.
  if (!person || person.status !== PublishStatus.PUBLICADO) notFound();

  const lifespan = [
    person.birthDate?.getUTCFullYear(),
    person.deathDate?.getUTCFullYear(),
  ];
  const lifeLabel = lifespan[0] ? `${lifespan[0]} – ${lifespan[1] ?? ''}`.trim() : null;

  const { cleanUrl: coverCleanUrl, style: coverFramingStyle } = parseMediaFraming(person.coverUrl);

  const rawAlbumSearch = resolvedSearchParams?.buscaAlbum ?? resolvedSearchParams?.q;
  const albumSearchQuery = typeof rawAlbumSearch === 'string' ? rawAlbumSearch.trim() : '';
  const normalizedQuery = albumSearchQuery
    ? albumSearchQuery.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    : '';

  const validAlbumImages = (person.albumImages || []).filter(
    (img) =>
      img.caption !== '$$custom_cover$$' &&
      !img.caption?.includes('custom_cover') &&
      !img.url?.toLowerCase().endsWith('.pdf') &&
      !img.mimeType?.includes('pdf')
  );

  const totalOriginalAlbumImages = validAlbumImages.length;

  const filteredAlbumImages = normalizedQuery
    ? validAlbumImages.filter((image) => {
        const captionNorm = (image.caption ?? '')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase();
        const fileNameNorm = (image.fileName ?? '')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase();
        const origNameNorm = (image.originalName ?? '')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase();
        return (
          captionNorm.includes(normalizedQuery) ||
          fileNameNorm.includes(normalizedQuery) ||
          origNameNorm.includes(normalizedQuery)
        );
      })
    : validAlbumImages;

  const totalFilteredAlbumImages = filteredAlbumImages.length;
  const totalAlbumPages = Math.ceil(totalFilteredAlbumImages / ALBUM_PER_PAGE);
  const safeAlbumPage = Math.min(currentAlbumPage, Math.max(1, totalAlbumPages));
  const paginatedAlbumImages = filteredAlbumImages.slice(
    (safeAlbumPage - 1) * ALBUM_PER_PAGE,
    safeAlbumPage * ALBUM_PER_PAGE
  );

  const totalItems = person._count?.items ?? (person.items ? person.items.length : 0);
  const totalItemPages = Math.ceil(totalItems / ITEMS_PER_PAGE);
  const safeItemsPage = Math.min(currentItemsPage, Math.max(1, totalItemPages));
  const paginatedItems =
    person.items && person.items.length > ITEMS_PER_PAGE
      ? person.items.slice((safeItemsPage - 1) * ITEMS_PER_PAGE, safeItemsPage * ITEMS_PER_PAGE)
      : (person.items ?? []);

  const buildAlbumHref = (pageNum: number) => {
    const sp = new URLSearchParams();
    if (albumSearchQuery) {
      sp.set('buscaAlbum', albumSearchQuery);
    }
    if (pageNum > 1) {
      sp.set('paginaAlbum', String(pageNum));
    }
    if (person.showItems && safeItemsPage > 1) {
      sp.set('paginaItens', String(safeItemsPage));
    }
    const qs = sp.toString();
    return `/p/${person.slug}${qs ? `?${qs}` : ''}#album`;
  };

  const buildItemsHref = (pageNum: number) => {
    const sp = new URLSearchParams();
    if (albumSearchQuery) {
      sp.set('buscaAlbum', albumSearchQuery);
    }
    if (safeAlbumPage > 1) {
      sp.set('paginaAlbum', String(safeAlbumPage));
    }
    if (pageNum > 1) {
      sp.set('paginaItens', String(pageNum));
    }
    const qs = sp.toString();
    return `/p/${person.slug}${qs ? `?${qs}` : ''}#itens`;
  };

  const baseUrl = await resolvePublicBaseUrl(config.institution.url);

  return (
    <div className="container-memo py-8 sm:py-12">
      <Breadcrumbs
        trail={[
          { label: 'Início', href: '/', kind: 'home' },
          { label: vocabulary.person.many, href: '/personalidades', kind: 'person' },
          { label: person.name, kind: 'person' },
        ]}
      />

      <PersonStructuredData person={person} config={config} baseUrl={baseUrl} />

      <header className="mb-10 sm:mb-16 relative overflow-hidden rounded-2xl sm:rounded-3xl bg-surface-elevated border border-line-subtle shadow-sm">
        {/* Decorative background element */}
        <div className="pointer-events-none absolute top-0 right-0 h-64 w-64 rounded-bl-[100px] bg-gradient-to-bl from-surface-muted to-transparent opacity-50"></div>
        
        <div className="relative z-10 flex flex-col items-center gap-6 sm:gap-8 p-5 sm:p-8 md:flex-row md:items-start md:gap-12 md:p-12 lg:p-16">
          {person.coverUrl && (
            <div className="relative shrink-0">
              <div className="relative z-10 size-36 sm:size-48 rounded-full bg-surface-elevated p-2 shadow-xl md:size-64 border border-line-subtle">
                <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full border-2 border-surface-elevated bg-surface-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={coverCleanUrl || person.coverUrl}
                    alt=""
                    style={coverFramingStyle}
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="mt-2 w-full min-w-0 flex-1 text-center md:mt-4 md:text-left">
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-ink-1 md:text-5xl lg:text-6xl break-words [overflow-wrap:anywhere]">{person.name}</h1>
            
            <div className="mt-6 flex flex-col gap-4 items-center md:items-start">
              {person.roles && person.roles.length > 0 ? (
                <div className="flex flex-wrap gap-2.5 items-center justify-center md:justify-start">
                  {person.roles.map((r) => {
                    const hasColor = Boolean(r.color);
                    return (
                      <div
                        key={r.id}
                        className="inline-flex max-w-full flex-wrap items-center gap-1.5 sm:gap-2 rounded-lg border border-line-subtle bg-surface-elevated/80 backdrop-blur-xs px-3 sm:px-3.5 py-1.5 shadow-xs transition-all"
                        style={
                          hasColor
                            ? {
                                borderColor: `${r.color}40`,
                                backgroundColor: `${r.color}12`,
                              }
                            : undefined
                        }
                      >
                        {hasColor && (
                          <span
                            className="size-2 rounded-full shrink-0 shadow-xs"
                            style={{ backgroundColor: r.color! }}
                            aria-hidden="true"
                          />
                        )}
                        <span
                          className="text-sm font-bold uppercase tracking-wider text-ink-1"
                          style={hasColor ? { color: r.color! } : undefined}
                        >
                          {r.title}
                        </span>
                        {r.period && (
                          <>
                            <span
                              className="text-ink-muted/40 font-light"
                              style={hasColor ? { color: `${r.color}60` } : undefined}
                            >
                              •
                            </span>
                            <span
                              className="text-xs font-medium text-ink-2"
                              style={hasColor ? { color: `${r.color}dd` } : undefined}
                            >
                              {r.period}
                            </span>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : person.role ? (
                <div className="flex items-center justify-center md:justify-start gap-3">
                  <div className="flex flex-col text-center md:text-left">
                    <span className="text-base sm:text-lg font-bold uppercase tracking-widest text-ink-1 break-words [overflow-wrap:anywhere]">
                      {person.role}
                    </span>
                  </div>
                </div>
              ) : null}
              
              {lifeLabel && (
                <div className="inline-flex items-center gap-2 rounded-full border border-line-subtle bg-surface-muted px-4 py-2">
                   <span className="text-sm font-semibold tracking-wide text-ink-2">{lifeLabel}</span>
                </div>
              )}
            </div>
            
            {person.biography && (
              <>
                <div className="mx-auto md:mx-0 mt-8 mb-6 h-1 w-12 rounded-full bg-ink-muted/20"></div>
                {/<[a-z][\s\S]*>/i.test(person.biography) ? (
                  <div
                    className="prose-memo w-full text-left [&_p]:!text-left [&_h2]:!text-left [&_h3]:!text-left text-base sm:text-lg !max-w-none leading-relaxed text-ink-1 break-words [overflow-wrap:anywhere] [&_a]:[overflow-wrap:anywhere] [&_img]:max-w-full [&_table]:block [&_table]:overflow-x-auto [&_p]:mb-4 [&_h2]:text-xl sm:[&_h2]:text-2xl [&_h2]:font-bold [&_h2]:mt-6 [&_h2]:mb-3 [&_h3]:text-lg sm:[&_h3]:text-xl [&_h3]:font-semibold [&_h3]:mt-5 [&_h3]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-4 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-4 [&_blockquote]:border-l-4 [&_blockquote]:border-action/40 [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:my-4"
                    dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(person.biography) }}
                  />
                ) : (
                  <div className="prose-memo w-full text-left text-base sm:text-lg max-w-none leading-relaxed text-ink-1 break-words [overflow-wrap:anywhere] whitespace-pre-wrap">
                    {person.biography}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </header>

      {totalOriginalAlbumImages > 0 && (
        <section id="album" className="mb-16 scroll-mt-24">
          <SectionHeading
            title="Álbum"
            description={
              albumSearchQuery
                ? `Pesquisa por "${albumSearchQuery}" nas fotografias do álbum desta personalidade.`
                : "Registros fotográficos e acervo iconográfico que retratam a trajetória da personalidade."
            }
          />

          {/* Barra de Pesquisa e Contador de Fotografias do Álbum */}
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-line-subtle pb-6">
            <Suspense fallback={null}>
              <AlbumSearchInput defaultValue={albumSearchQuery} />
            </Suspense>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold tracking-widest text-ink-muted uppercase">
                {albumSearchQuery ? (
                  totalFilteredAlbumImages === 0 ? (
                    '0 fotos encontradas'
                  ) : totalFilteredAlbumImages === 1 ? (
                    `1 de ${totalOriginalAlbumImages} foto encontrada`
                  ) : (
                    `Exibindo ${(safeAlbumPage - 1) * ALBUM_PER_PAGE + 1}–${Math.min(safeAlbumPage * ALBUM_PER_PAGE, totalFilteredAlbumImages)} de ${totalFilteredAlbumImages} fotos`
                  )
                ) : totalOriginalAlbumImages === 1 ? (
                  '1 fotografia'
                ) : totalAlbumPages > 1 ? (
                  `Exibindo ${(safeAlbumPage - 1) * ALBUM_PER_PAGE + 1}–${Math.min(safeAlbumPage * ALBUM_PER_PAGE, totalOriginalAlbumImages)} de ${totalOriginalAlbumImages} fotografias`
                ) : (
                  `${totalOriginalAlbumImages} fotografias`
                )}
              </span>
            </div>
          </div>

          {filteredAlbumImages.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line p-6 sm:p-12 text-center bg-surface-muted/20">
              <div className="flex size-14 items-center justify-center rounded-full bg-surface-elevated text-ink-muted shadow-sm mb-4">
                <HiOutlineMagnifyingGlass className="size-7" />
              </div>
              <h3 className="text-base font-bold text-ink-1">Nenhuma fotografia encontrada</h3>
              <p className="mt-1 text-sm text-ink-muted max-w-md">
                Nenhuma foto do álbum corresponde aos termos pesquisados: <span className="font-semibold text-ink-1">&ldquo;{albumSearchQuery}&rdquo;</span>.
              </p>
              <Link
                href={`/p/${person.slug}#album`}
                className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-surface-elevated border border-line px-4 py-2 text-xs font-semibold text-ink-1 hover:border-link hover:text-action transition-colors shadow-xs cursor-pointer"
              >
                Limpar pesquisa
              </Link>
            </div>
          ) : (
            <div className="grid gap-4 sm:gap-5 lg:gap-6 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {paginatedAlbumImages.map((image) => {
                const { cleanUrl: imgCleanUrl, style: imgFramingStyle } = parseMediaFraming(image.url);
                const isCustomCover = !image.caption || image.caption === '$$custom_cover$$' || image.caption.includes('custom_cover');
                const captionText = isCustomCover ? null : image.caption;
                const labelText = captionText || `Fotografia de ${person.name}`;

                return (
                  <article
                    key={image.id}
                    className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-all duration-300 ease-out hover:-translate-y-2 hover:shadow-xl hover:border-red-100"
                  >
                    {/* Foto com Badge e Efeito Zoom */}
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-muted">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imgCleanUrl || image.url}
                        alt={labelText}
                        style={imgFramingStyle}
                        className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100 pointer-events-none" />

                      <span className="absolute top-3 left-3 z-10 inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-[10px] font-bold tracking-wide text-white uppercase backdrop-blur-md shadow-xs">
                        <HiOutlinePhoto className="size-3" />
                        Fotografia
                      </span>

                      <span className="absolute bottom-3 right-3 z-10 inline-flex size-7 items-center justify-center rounded-full bg-black/60 text-white opacity-100 sm:opacity-0 transition-all duration-300 sm:group-hover:opacity-100 sm:group-hover:scale-100 sm:scale-75 backdrop-blur-md">
                        <HiArrowTopRightOnSquare className="size-3.5" />
                      </span>
                    </div>

                    {/* Corpo do Card: Legenda bem destacada */}
                    <div className="flex flex-1 flex-col justify-between p-4 sm:p-5 bg-white">
                      <div className="flex-1">
                        {captionText ? (
                          <p className="text-sm font-semibold leading-snug text-gray-900 line-clamp-2 transition-colors group-hover:text-action">
                            {captionText}
                          </p>
                        ) : (
                          <p className="text-xs font-medium italic leading-snug text-gray-400">
                            Sem legenda informada
                          </p>
                        )}
                      </div>

                      {/* Rodapé do Card */}
                      <div className="mt-4 flex items-center justify-end border-t border-gray-50 pt-3 text-xs">
                        <span className="flex items-center gap-1 font-semibold text-link transition-colors group-hover:text-action">
                          Visualizar <span aria-hidden className="transition-transform group-hover:translate-x-0.5">›</span>
                        </span>
                      </div>
                    </div>

                    {/* Link que leva à página detalhada da fotografia no acervo */}
                    <Link
                      href={`/p/${person.slug}/album/${image.id}`}
                      className="absolute inset-0 z-20"
                      aria-label={`Ver fotografia: ${labelText}`}
                    />
                  </article>
                );
              })}
            </div>
          )}

          {totalAlbumPages > 1 && (
            <div className="mt-10 flex justify-center">
              <Pagination
                page={safeAlbumPage}
                pages={totalAlbumPages}
                buildHref={buildAlbumHref}
                ariaLabel="Paginação do álbum de fotografias"
              />
            </div>
          )}
        </section>
      )}

      {person.showItems && totalItems > 0 && (
        <section id="itens" className="mb-16 scroll-mt-24">
          <SectionHeading
            title="Itens no Acervo"
            description="Documentos, fotografias e registros catalogados no acervo em que esta personalidade é citada ou retratada."
          />

          <div className="mb-8 flex items-center justify-between border-b border-line-subtle pb-4">
            <span className="text-xs font-bold tracking-widest text-ink-muted uppercase">
              {totalItems === 1
                ? '1 item catalogado'
                : totalItemPages > 1
                  ? `Exibindo ${(safeItemsPage - 1) * ITEMS_PER_PAGE + 1}–${Math.min(safeItemsPage * ITEMS_PER_PAGE, totalItems)} de ${totalItems} itens`
                  : `${totalItems} itens catalogados`}
            </span>
          </div>

          <div className="grid gap-4 sm:gap-5 lg:gap-6 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {paginatedItems.map(({ item }) => (
              <ItemCard
                key={item.id}
                slug={item.slug}
                title={item.title}
                description={item.description}
                type={item.type}
                files={item.files}
                coverUrl={getItemCoverUrl(item)}
                href={`/item/${item.slug}?p=${person.slug}`}
              />
            ))}
          </div>

          {totalItemPages > 1 && (
            <div className="mt-10 flex justify-center">
              <Pagination
                page={safeItemsPage}
                pages={totalItemPages}
                buildHref={buildItemsHref}
                ariaLabel="Paginação de itens no acervo"
              />
            </div>
          )}
        </section>
      )}

      {person.showCollections && person.collections.length > 0 && (
        <section id="colecao" className="mb-12 scroll-mt-24">
          <SectionHeading
            title={
              person.collections.length === 1
                ? `${vocabulary.collection.one} Relacionada`
                : `${vocabulary.collection.many} Relacionadas`
            }
          />
          <div className="grid gap-4 sm:gap-5 lg:gap-6 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {person.collections.map(({ collection }) => {
              const fallbackCover = getItemCoverUrl((collection as any).items?.[0]?.item);
              return (
                <CollectionCard
                  key={collection.id}
                  slug={collection.slug}
                  title={collection.title}
                  description={collection.description}
                  eyebrow={collection.eyebrow}
                  coverUrl={collection.coverUrl || fallbackCover}
                  itemCount={collection._count.items}
                />
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
