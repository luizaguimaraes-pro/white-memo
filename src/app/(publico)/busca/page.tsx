import { Suspense } from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MediaType } from '@/generated/prisma';
import { searchItems, countByType, type SearchOptions } from '@/lib/queries';
import { SearchBar } from '@/components/search-bar';
import { EmptyState, ItemCard, Pagination } from '@/components/acervo';
import { formatItemDate } from '@/lib/acervo';
import { getTenantConfig } from '@/lib/brand/tenant';
import { cn } from '@/lib/utils';
import { HiOutlineSquares2X2, HiOutlineListBullet } from 'react-icons/hi2';
import {
  DEFAULT_INDEXABLE_ROBOTS,
  NOINDEX_FOLLOW_ROBOTS,
  resolvePublicBaseUrl,
} from '@/lib/seo/url';

export async function generateMetadata({ searchParams }: SearchPageProps): Promise<Metadata> {
  const [config, params] = await Promise.all([getTenantConfig(), searchParams]);
  const baseUrl = await resolvePublicBaseUrl(config.institution.url);
  const canonicalUrl = `${baseUrl}/busca`;
  const hasSearchOrFilters = Boolean(
    params.q?.trim() ||
      params.tipo?.trim() ||
      (params.ordem && params.ordem !== 'relevancia') ||
      (params.pagina && params.pagina !== '1') ||
      params.visualizacao,
  );

  return {
    title: params.q?.trim() ? `Busca: ${params.q.trim()}` : 'Busca no acervo',
    description:
      'Pesquisa integrada em títulos, metadados e no texto original de documentos e livros digitalizados.',
    alternates: {
      canonical: canonicalUrl,
    },
    robots: hasSearchOrFilters ? NOINDEX_FOLLOW_ROBOTS : DEFAULT_INDEXABLE_ROBOTS,
  };
}

const TYPES: readonly { readonly value: MediaType; readonly label: string }[] = [
  { value: MediaType.DOCUMENTO, label: 'Documentos' },
  { value: MediaType.IMAGEM, label: 'Imagens' },
  { value: MediaType.VIDEO, label: 'Vídeos' },
  { value: MediaType.AUDIO, label: 'Áudios' },
] as const;

const SORTS: readonly { readonly value: NonNullable<SearchOptions['sort']>; readonly label: string }[] = [
  { value: 'relevancia', label: 'Relevância' },
  { value: 'recentes', label: 'Mais recentes' },
  { value: 'antigos', label: 'Mais antigos' },
  { value: 'titulo', label: 'Título (A–Z)' },
] as const;

interface SearchPageProps {
  readonly searchParams: Promise<{
    readonly q?: string;
    readonly tipo?: string;
    readonly ordem?: string;
    readonly pagina?: string;
    readonly visualizacao?: 'grade' | 'lista';
  }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const config = await getTenantConfig();
  const params = await searchParams;
  const query = params.q ?? '';
  const type = TYPES.find((entry) => entry.value === params.tipo)?.value ?? null;
  const sort = SORTS.find((entry) => entry.value === params.ordem)?.value ?? 'relevancia';
  const page = Math.max(1, Number(params.pagina) || 1);
  const viewMode = params.visualizacao === 'lista' ? 'lista' : 'grade';
  const perPage = viewMode === 'lista' ? 16 : 24;

  const [{ results, total }, counts] = await Promise.all([
    searchItems({ query, type, sort, page, perPage }),
    countByType(),
  ]);

  const pages = Math.ceil(total / perPage);
  const buildHref = (next: Record<string, string | null>) => {
    const search = new URLSearchParams();
    const merged = {
      q: query,
      tipo: type,
      ordem: sort,
      pagina: String(page),
      visualizacao: viewMode !== 'grade' ? viewMode : null,
      ...next,
    };
    for (const [key, value] of Object.entries(merged)) {
      if (
        value &&
        !(key === 'ordem' && value === 'relevancia') &&
        !(key === 'pagina' && value === '1') &&
        !(key === 'visualizacao' && value === 'grade')
      ) {
        search.set(key, value);
      }
    }
    const queryString = search.toString();
    return queryString ? `/busca?${queryString}` : '/busca';
  };

  const hasPageMatchesInResults = results.some((r) => r.pageMatches && r.pageMatches.length > 0);

  return (
    <div className="container-memo py-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink break-words [overflow-wrap:anywhere]">Busca no acervo</h1>
          <p className="mt-1 text-sm text-ink-muted break-words">
            Pesquisa integrada em títulos, metadados e no texto original de documentos e livros digitalizados.
          </p>
        </div>
        {config.features.semanticSearch && (
          <span className="inline-flex items-center gap-1.5 rounded-pill bg-action/10 px-3 py-1 text-xs font-semibold text-action border border-action/20">
            <span className="relative flex size-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-action opacity-75"></span>
              <span className="relative inline-flex size-2 rounded-full bg-action"></span>
            </span>
            Busca Semântica IA Ativa
          </span>
        )}
      </div>

      <div className="mt-6 max-w-3xl">
        <Suspense fallback={null}>
          <SearchBar size="lg" autoFocus={!query} />
        </Suspense>
      </div>

      <div className="mt-6 sm:mt-8 flex flex-col gap-3 sm:gap-4 border-b border-line-subtle pb-4 lg:flex-row lg:flex-wrap lg:items-center lg:gap-x-6 lg:gap-y-3">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs font-bold tracking-widest text-ink-muted uppercase mr-1">Tipo</span>
          <FilterChip href={buildHref({ tipo: null, pagina: '1' })} active={!type}>
            Todos
          </FilterChip>
          {TYPES.map((entry) => (
            <FilterChip
              key={entry.value}
              href={buildHref({ tipo: entry.value, pagina: '1' })}
              active={type === entry.value}
            >
              {entry.label}
              <span className="ml-1.5 opacity-60">{counts[entry.value] ?? 0}</span>
            </FilterChip>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs font-bold tracking-widest text-ink-muted uppercase mr-1">Ordem</span>
          {SORTS.map((entry) => (
            <FilterChip
              key={entry.value}
              href={buildHref({ ordem: entry.value, pagina: '1' })}
              active={sort === entry.value}
            >
              {entry.label}
            </FilterChip>
          ))}
        </div>
      </div>

      <div className="mt-6 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <p className="text-base font-semibold text-ink break-words [overflow-wrap:anywhere]">
            {total === 0
              ? 'Nenhum resultado'
              : `${total} ${total === 1 ? 'item encontrado' : 'itens encontrados'}${query ? ` para “${query}”` : ''}`}
          </p>
          {query && hasPageMatchesInResults && (
            <p className="text-xs text-ink-muted mt-0.5">
              Trechos encontrados no texto integral das páginas estão destacados abaixo.
            </p>
          )}
        </div>

        {total > 0 && (
          <div className="flex flex-wrap items-center gap-1 self-start sm:self-auto max-w-full rounded-xl bg-surface-2/80 p-1 border border-line-subtle shadow-2xs">
            <Link
              href={buildHref({ visualizacao: 'grade' })}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all',
                viewMode === 'grade'
                  ? 'bg-raised text-ink shadow-xs border border-line-subtle/60'
                  : 'text-ink-muted hover:text-ink'
              )}
              title="Visualização em Grade de Cartões"
            >
              <HiOutlineSquares2X2 className="size-4" />
              <span>Grade</span>
            </Link>
            <Link
              href={buildHref({ visualizacao: 'lista' })}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all',
                viewMode === 'lista'
                  ? 'bg-raised text-ink shadow-xs border border-line-subtle/60'
                  : 'text-ink-muted hover:text-ink'
              )}
              title="Visualização em Lista Documental com Citações"
            >
              <HiOutlineListBullet className="size-4" />
              <span>Lista Documental</span>
            </Link>
          </div>
        )}
      </div>

      <div className="mt-6">
        {results.length === 0 ? (
          <EmptyState
            title="Nada encontrado"
            description="Tente outros termos, remova filtros ou navegue pelas coleções. A busca ignora acentos e tolera erros de digitação."
          />
        ) : viewMode === 'lista' ? (
          <div className="flex flex-col gap-4">
            {results.map((item) => (
              <ItemCard
                key={item.id}
                slug={item.slug}
                title={item.title}
                description={item.description}
                type={item.type}
                files={item.files}
                dateLabel={formatItemDate(item.datePrecision, item.dateStart, item.dateEnd)}
                coverUrl={item.coverUrl}
                collectionTitle={item.collectionTitle}
                layout="list"
                pageMatches={item.pageMatches}
                searchQuery={query}
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((item) => (
              <ItemCard
                key={item.id}
                slug={item.slug}
                title={item.title}
                description={item.description}
                type={item.type}
                files={item.files}
                dateLabel={formatItemDate(item.datePrecision, item.dateStart, item.dateEnd)}
                coverUrl={item.coverUrl}
                collectionTitle={item.collectionTitle}
                layout="grid"
                pageMatches={item.pageMatches}
                searchQuery={query}
              />
            ))}
          </div>
        )}
      </div>

      {pages > 1 && (
        <Pagination
          page={page}
          pages={pages}
          buildHref={(number) => buildHref({ pagina: String(number) })}
        />
      )}
    </div>
  );
}

function FilterChip({
  href,
  active,
  children,
}: {
  readonly href: string;
  readonly active: boolean;
  readonly children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center rounded-pill px-3 py-1.5 text-sm font-medium transition-colors ${
        active
          ? 'bg-action text-on-action'
          : 'border border-line-subtle text-ink-2 hover:bg-surface-2-hover'
      }`}
    >
      {children}
    </Link>
  );
}
