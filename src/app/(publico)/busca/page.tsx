import { Suspense } from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import type { MediaType } from '@/generated/prisma';
import { searchItems, countByType, type SearchOptions } from '@/lib/queries';
import { SearchBar } from '@/components/search-bar';
import { EmptyState, ItemCard } from '@/components/acervo';
import { formatItemDate } from '@/lib/acervo';

import { getTenantConfig } from '@/lib/brand/tenant';

export const metadata: Metadata = { title: 'Busca no acervo' };

const TYPES: Array<{ value: MediaType; label: string }> = [
  { value: 'DOCUMENTO', label: 'Documentos' },
  { value: 'IMAGEM', label: 'Imagens' },
  { value: 'VIDEO', label: 'Vídeos' },
  { value: 'AUDIO', label: 'Áudios' },
];

const SORTS: Array<{ value: NonNullable<SearchOptions['sort']>; label: string }> = [
  { value: 'relevancia', label: 'Relevância' },
  { value: 'recentes', label: 'Mais recentes' },
  { value: 'antigos', label: 'Mais antigos' },
  { value: 'titulo', label: 'Título (A–Z)' },
];

type Props = {
  searchParams: Promise<{ q?: string; tipo?: string; ordem?: string; pagina?: string }>;
};

export default async function SearchPage({ searchParams }: Props) {
  const config = await getTenantConfig();
  const params = await searchParams;
  const query = params.q ?? '';
  const type = TYPES.find((entry) => entry.value === params.tipo)?.value ?? null;
  const sort = SORTS.find((entry) => entry.value === params.ordem)?.value ?? 'relevancia';
  const page = Math.max(1, Number(params.pagina) || 1);
  const perPage = 24;

  const [{ results, total }, counts] = await Promise.all([
    searchItems({ query, type, sort, page, perPage }),
    countByType(),
  ]);

  const pages = Math.ceil(total / perPage);
  const buildHref = (next: Record<string, string | null>) => {
    const search = new URLSearchParams();
    const merged = { q: query, tipo: type, ordem: sort, pagina: String(page), ...next };
    for (const [key, value] of Object.entries(merged)) {
      if (value && !(key === 'ordem' && value === 'relevancia') && !(key === 'pagina' && value === '1')) {
        search.set(key, value);
      }
    }
    const queryString = search.toString();
    return queryString ? `/busca?${queryString}` : '/busca';
  };

  return (
    <div className="container-memo py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Busca no acervo</h1>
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

      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line-subtle pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold tracking-widest text-ink-muted uppercase">Tipo</span>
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

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold tracking-widest text-ink-muted uppercase">Ordem</span>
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

      <p className="mt-6 text-sm text-ink-muted">
        {total === 0
          ? 'Nenhum resultado'
          : `${total} ${total === 1 ? 'resultado' : 'resultados'}${query ? ` para “${query}”` : ''}`}
      </p>

      <div className="mt-6">
        {results.length === 0 ? (
          <EmptyState
            title="Nada encontrado"
            description="Tente outros termos, remova filtros ou navegue pelas coleções. A busca ignora acentos e tolera erros de digitação."
          />
        ) : (
          <div className="grid gap-gutter sm:grid-cols-2 lg:grid-cols-4">
            {results.map((item) => (
              <ItemCard
                key={item.id}
                slug={item.slug}
                title={item.title}
                description={item.description}
                type={item.type}
                dateLabel={formatItemDate(item.datePrecision, item.dateStart, item.dateEnd)}
                coverUrl={item.coverUrl}
              />
            ))}
          </div>
        )}
      </div>

      {pages > 1 && (
        <nav aria-label="Paginação" className="mt-10 flex items-center justify-center gap-2">
          {Array.from({ length: pages }, (_, index) => index + 1).map((number) => (
            <Link
              key={number}
              href={buildHref({ pagina: String(number) })}
              aria-current={number === page ? 'page' : undefined}
              className={`grid size-10 place-items-center rounded-sm text-sm font-semibold ${
                number === page
                  ? 'bg-action text-on-action'
                  : 'border border-line text-ink-2 hover:bg-surface-2-hover'
              }`}
            >
              {number}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}

function FilterChip({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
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
