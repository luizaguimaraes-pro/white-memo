import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { MediaType, PublishStatus } from '@/generated/prisma';
import { getTenantSkin, getTenantVocabulary, getTenantConfig } from '@/lib/brand/tenant';
import { getPortalCustomConfig } from '@/lib/brand/portal-config';
import { getCollectionWithPaginatedItems } from '@/lib/queries';
import { Breadcrumbs, EmptyState, Eyebrow, ItemCard, Pagination } from '@/components/acervo';
import { BulkDownloadButton } from '@/components/acervo/bulk-download-button';
import { formatItemDate, isImageMedia, getItemCoverUrl } from '@/lib/acervo';
import { parseMediaFraming } from '@/lib/media/framing';
import { CollectionSearchInput } from './collection-search';
import {
  CollectionFilterDropdowns,
  type FilterDropdownOption,
  type FilterIconKind,
} from './collection-filter-dropdowns';
import { CollectionStructuredData } from '@/components/seo';
import { stripHtml } from '@/lib/utils/strings';
import {
  DEFAULT_INDEXABLE_ROBOTS,
  NOINDEX_FOLLOW_ROBOTS,
  resolvePublicBaseUrl,
  toAbsoluteUrl,
} from '@/lib/seo/url';

const TYPES: readonly { readonly value: MediaType; readonly label: string }[] = [
  { value: MediaType.IMAGEM, label: 'Imagens' },
  { value: MediaType.DOCUMENTO, label: 'Documentos' },
  { value: MediaType.VIDEO, label: 'Vídeos' },
  { value: MediaType.AUDIO, label: 'Áudios' },
] as const;

const SORTS: readonly { readonly value: 'padrao' | 'recentes' | 'antigos' | 'titulo'; readonly label: string }[] = [
  { value: 'padrao', label: 'Ordem original' },
  { value: 'recentes', label: 'Mais recentes' },
  { value: 'antigos', label: 'Mais antigos' },
  { value: 'titulo', label: 'Título (A–Z)' },
] as const;

interface CollectionPageProps {
  readonly params: Promise<{ readonly slug: string }>;
  readonly searchParams: Promise<{
    readonly q?: string;
    readonly tipo?: string;
    readonly ordem?: string;
    readonly pagina?: string;
    readonly g?: string;
  }>;
}

/** Iniciais para quando a personalidade não tem retrato cadastrado. */
function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? '') : '';
  return (first + last).toUpperCase();
}

export async function generateMetadata({ params, searchParams }: CollectionPageProps): Promise<Metadata> {
  const [{ slug }, sParams] = await Promise.all([params, searchParams]);
  const result = await getCollectionWithPaginatedItems(slug, { perPage: 1 });
  if (!result || (result.collection.status && result.collection.status !== PublishStatus.PUBLICADO)) return {};

  const config = await getTenantConfig();
  const baseUrl = await resolvePublicBaseUrl(config.institution.url);
  const canonicalUrl = `${baseUrl}/c/${encodeURIComponent(result.collection.slug)}`;
  const hasFilterParams = Boolean(
    sParams.q?.trim() || sParams.tipo?.trim() || (sParams.ordem && sParams.ordem !== 'padrao'),
  );

  const coverUrl = result.collection.coverUrl;
  const coverAbsolute = coverUrl ? toAbsoluteUrl(coverUrl, baseUrl) : undefined;

  const cleanDesc = stripHtml(result.collection.description);

  return {
    title: result.collection.title,
    description: cleanDesc || undefined,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: hasFilterParams ? NOINDEX_FOLLOW_ROBOTS : DEFAULT_INDEXABLE_ROBOTS,
    openGraph: {
      title: result.collection.title,
      description: cleanDesc || undefined,
      url: canonicalUrl,
      images: coverAbsolute ? [{ url: coverAbsolute, alt: result.collection.title }] : undefined,
      type: 'article',
      siteName: config.institution.name,
      locale: config.institution.locale ? config.institution.locale.replace('-', '_') : 'pt_BR',
    },
    twitter: {
      card: 'summary_large_image',
      title: result.collection.title,
      description: cleanDesc || undefined,
      images: coverAbsolute ? [coverAbsolute] : undefined,
    },
    other: {
      'DC.title': result.collection.title,
      'DC.description': cleanDesc || result.collection.title,
      'DC.identifier': canonicalUrl,
      'DC.type': 'Collection',
    },
  };
}

export default async function CollectionPage({ params, searchParams }: CollectionPageProps) {
  const config = await getTenantConfig();
  const skin = await getTenantSkin();
  const vocabulary = await getTenantVocabulary();
  const { slug } = await params;
  const sParams = await searchParams;

  const query = sParams.q ?? '';
  const type = TYPES.find((entry) => entry.value === sParams.tipo)?.value ?? null;
  const sort = SORTS.find((entry) => entry.value === sParams.ordem)?.value ?? 'padrao';
  const page = Math.max(1, Number(sParams.pagina) || 1);
  const perPage = 24;

  const result = await getCollectionWithPaginatedItems(slug, {
    query,
    type,
    sort,
    page,
    perPage,
  });

  if (!result || (result.collection.status && result.collection.status !== PublishStatus.PUBLICADO)) notFound();

  const { collection, items, total, pages, typeCounts } = result;
  const downloadableItems = items.map(({ item }) => ({
    id: item.id,
    title: item.title,
    type: item.type,
    coverUrl: getItemCoverUrl(item),
    files: (item.files || []).map((f, idx) => ({
      id: (f as { id?: string }).id || `${item.id}-${idx}`,
      url: f.url,
      fileName: (f as { fileName?: string }).fileName || `${item.title}-${idx + 1}`,
      originalName: (f as { originalName?: string | null }).originalName,
      thumbnailUrl: f.thumbnailUrl,
      caption: (f as { caption?: string | null }).caption,
      mimeType: (f as { mimeType?: string | null }).mimeType,
    })),
  }));

  const portalConfig = await getPortalCustomConfig();
  const statesGroupSlug = portalConfig.states?.groupSlug;
  const statesRouteBase = portalConfig.states?.routeBase || '/estados';

  if (statesGroupSlug && (collection.group?.slug === statesGroupSlug || sParams.g === statesGroupSlug)) {
    redirect(`${statesRouteBase}/${slug}`);
  }

  // A skin decide se o acervo é vitrine (grade) ou instrumento de pesquisa (lista densa).
  const layout = skin.layout.itemDisplay === 'list' ? 'list' : 'grid';

  const totalAllTypes = Object.values(typeCounts).reduce((acc, curr) => acc + curr, 0);

  const buildHref = (next: Record<string, string | null | number>) => {
    const search = new URLSearchParams();
    const merged: Record<string, string | null> = {
      q: query || null,
      tipo: type,
      ordem: sort === 'padrao' ? null : sort,
      pagina: page > 1 ? String(page) : null,
      g: sParams.g || null,
      ...Object.fromEntries(
        Object.entries(next).map(([k, v]) => [k, v === null || v === undefined ? null : String(v)])
      ),
    };

    for (const [key, value] of Object.entries(merged)) {
      if (value && !(key === 'ordem' && value === 'padrao') && !(key === 'pagina' && value === '1')) {
        search.set(key, value);
      }
    }
    const queryString = search.toString();
    return queryString ? `/c/${slug}?${queryString}` : `/c/${slug}`;
  };

  const hasFilters = Boolean(query || type || sort !== 'padrao');

  const typeIcons: Record<MediaType, FilterIconKind> = {
    [MediaType.IMAGEM]: 'image',
    [MediaType.DOCUMENTO]: 'document',
    [MediaType.VIDEO]: 'video',
    [MediaType.AUDIO]: 'audio',
    [MediaType.LIVRO]: 'document',
    [MediaType.MULTIMIDIA]: 'all',
  };

  const typeOptions: FilterDropdownOption[] = [
    {
      id: 'todos',
      label: 'Todos',
      count: totalAllTypes,
      href: buildHref({ tipo: null, pagina: '1' }),
      active: !type,
      icon: 'all',
    },
    ...TYPES.map((entry) => ({
      id: entry.value,
      label: entry.label,
      count: typeCounts[entry.value] ?? 0,
      href: buildHref({ tipo: entry.value, pagina: '1' }),
      active: type === entry.value,
      icon: typeIcons[entry.value] ?? 'all',
    })),
  ];

  const currentTypeEntry = TYPES.find((entry) => entry.value === type);
  const activeTypeCount = type ? (typeCounts[type] ?? 0) : totalAllTypes;
  const activeTypeLabel = currentTypeEntry
    ? `${currentTypeEntry.label} (${activeTypeCount})`
    : `Todos (${totalAllTypes})`;

  const sortOptions: FilterDropdownOption[] = SORTS.map((entry) => ({
    id: entry.value,
    label: entry.label,
    href: buildHref({ ordem: entry.value === 'padrao' ? null : entry.value, pagina: '1' }),
    active: sort === entry.value,
  }));

  const currentSortEntry = SORTS.find((entry) => entry.value === sort);
  const activeSortLabel = currentSortEntry?.label ?? 'Ordem original';

  const activeGroup =
    (sParams.g
      ? collection.groupLinks?.find((gl) => gl.group.slug === sParams.g)?.group
      : undefined) ?? collection.group;

  const baseUrl = await resolvePublicBaseUrl(config.institution.url);

  return (
    <div className="container-memo max-w-7xl py-8 sm:py-12">
      <Breadcrumbs
        trail={[
          { label: 'Início', href: '/', kind: 'home' },
          ...(activeGroup
            ? [
                {
                  label: activeGroup.name,
                  href: `/g/${activeGroup.slug}`,
                  kind: 'group' as const,
                },
              ]
            : []),
          { label: collection.title, kind: 'collection' },
        ]}
      />

      <CollectionStructuredData
        collection={collection}
        items={items.map(({ item }) => ({
          id: item.id,
          slug: item.slug,
          title: item.title,
          description: item.description,
          coverUrl: getItemCoverUrl(item),
        }))}
        config={config}
        baseUrl={baseUrl}
      />

      <header className="mb-8 sm:mb-12 max-w-4xl mx-auto flex flex-col items-center text-center min-w-0">
        {collection.eyebrow && <Eyebrow>{collection.eyebrow}</Eyebrow>}
        <h1 className="mt-3 mb-4 sm:mb-6 text-2xl sm:text-4xl md:text-5xl font-bold tracking-tight text-center text-balance break-words [overflow-wrap:anywhere]">
          {collection.title}
        </h1>
        {collection.description && stripHtml(collection.description) && (
          <div className="w-full min-w-0 text-left">
            <p className="w-full text-left text-sm sm:text-base md:text-lg leading-relaxed text-ink-muted whitespace-pre-line break-words [overflow-wrap:anywhere]">
              {stripHtml(collection.description)}
            </p>
          </div>
        )}
      </header>

      {collection.people.length > 0 && (
        <section id="personalidade" aria-labelledby="personalidades-title" className="mb-10 max-w-4xl mx-auto scroll-mt-24">
          <h2
            id="personalidades-title"
            className="mb-3 text-xs font-bold tracking-widest text-ink-muted uppercase"
          >
            {collection.people.length === 1 ? vocabulary.person.one : vocabulary.person.many}
          </h2>

          <ul className="flex flex-wrap gap-3">
            {collection.people.map(({ person }) => {
              const { cleanUrl, style: framingStyle } = parseMediaFraming(person.coverUrl);
              return (
                <li key={person.slug}>
                  <Link
                    href={`/p/${person.slug}`}
                    className="flex items-center gap-3 rounded-pill border border-line-subtle bg-raised py-1.5 pr-4 pl-1.5 transition-colors hover:border-line hover:bg-surface-2-hover"
                  >
                    {person.coverUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={cleanUrl || person.coverUrl}
                        alt=""
                        style={framingStyle}
                        className="size-8 shrink-0 rounded-full"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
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
              );
            })}
          </ul>
        </section>
      )}

      {/* Barra de Busca e Filtros da Coleção */}
      <section aria-label="Filtros e busca da coleção" className="mb-8 border-b border-line-subtle pb-6">
        <div className="flex flex-col lg:flex-row lg:flex-wrap lg:items-center lg:justify-between gap-3 sm:gap-4">
          {/* Lado esquerdo: Busca + Dropdowns de Tipo e Ordem */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 w-full lg:w-auto lg:flex-1 min-w-0">
            <Suspense fallback={null}>
              <CollectionSearchInput defaultValue={query} className="w-full sm:w-72 md:w-80" />
            </Suspense>

            <CollectionFilterDropdowns
              typeLabel={activeTypeLabel}
              isTypeFiltered={Boolean(type)}
              typeOptions={typeOptions}
              sortLabel={activeSortLabel}
              isSortFiltered={sort !== 'padrao'}
              sortOptions={sortOptions}
              clearHref={hasFilters ? `/c/${slug}${sParams.g ? `?g=${sParams.g}` : ''}` : null}
            />
          </div>

          {/* Lado direito: Download em Massa (.zip) + Contador de Itens */}
          <div className="flex w-full lg:w-auto flex-wrap items-center justify-between lg:justify-end gap-3">
            <BulkDownloadButton
              mode="collection"
              title={collection.title}
              collectionSlug={collection.slug}
              totalItemsCount={totalAllTypes || total}
              items={downloadableItems}
            />
            <span className="text-xs font-bold tracking-widest text-ink-muted uppercase">
              {total === 0
                ? '0 itens'
                : total === 1
                  ? '1 item'
                  : `Exibindo ${(page - 1) * perPage + 1}–${Math.min(page * perPage, total)} de ${total} itens`}
            </span>
          </div>
        </div>
      </section>

      {/* Listagem de Itens */}
      <section id="item" className="scroll-mt-24">
      {items.length === 0 ? (
        <div className="py-8">
          <EmptyState
            title={hasFilters ? 'Nenhum item encontrado com os filtros atuais' : 'Esta coleção ainda não tem itens publicados'}
            description={
              hasFilters
                ? 'Tente remover os filtros ou buscar por outro termo nesta coleção.'
                : 'Os itens aparecerão aqui após a aprovação da curadoria.'
            }
          />
          {hasFilters && (
            <div className="mt-4 flex justify-center">
              <Link
                href={`/c/${slug}`}
                className="inline-flex items-center rounded-pill border border-line bg-raised px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-surface-2-hover"
              >
                Limpar todos os filtros
              </Link>
            </div>
          )}
        </div>
      ) : layout === 'list' ? (
        <div className="divide-y divide-line-subtle">
          {items.map(({ item }) => {
            const coverUrl = getItemCoverUrl(item);

            return (
              <ItemCard
                key={item.id}
                layout="list"
                slug={item.slug}
                title={item.title}
                description={item.description}
                type={item.type}
                files={item.files}
                dateLabel={formatItemDate(item.datePrecision, item.dateStart, item.dateEnd)}
                coverUrl={coverUrl}
                href={`/item/${item.slug}?c=${slug}${collection.group ? `&g=${collection.group.slug}` : ''}`}
              />
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {items.map(({ item }) => {
            const coverUrl = getItemCoverUrl(item);

            return (
              <ItemCard
                key={item.id}
                slug={item.slug}
                title={item.title}
                description={item.description}
                type={item.type}
                files={item.files}
                dateLabel={formatItemDate(item.datePrecision, item.dateStart, item.dateEnd)}
                coverUrl={coverUrl}
                href={`/item/${item.slug}?c=${slug}${collection.group ? `&g=${collection.group.slug}` : ''}`}
              />
            );
          })}
        </div>
      )}
      </section>

      {/* Paginação Inteligente */}
      {pages > 1 && (
        <Pagination
          page={page}
          pages={pages}
          buildHref={(num) => buildHref({ pagina: String(num) })}
          ariaLabel={`Paginação da coleção ${collection.title}`}
        />
      )}
    </div>
  );
}
