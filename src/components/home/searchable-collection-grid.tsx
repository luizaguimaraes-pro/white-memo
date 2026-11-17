'use client';

import { useState, useMemo, type ReactNode } from 'react';
import { HiMagnifyingGlass, HiXMark } from 'react-icons/hi2';

export interface SearchableCollectionEntry {
  id: string;
  title: string;
  description?: string | null;
  eyebrow?: string | null;
  node: ReactNode;
}

export function SearchableCollectionGrid({
  items,
  columnsClass,
}: {
  items: SearchableCollectionEntry[];
  columnsClass: string;
}) {
  const [query, setQuery] = useState('');

  const filteredItems = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return items;
    return items.filter(
      (c) =>
        c.title.toLowerCase().includes(trimmed) ||
        (c.description && c.description.toLowerCase().includes(trimmed)) ||
        (c.eyebrow && c.eyebrow.toLowerCase().includes(trimmed))
    );
  }, [items, query]);

  return (
    <div>
      <div className="mb-8 border-b border-line-subtle pb-6 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3 sm:gap-4">
        <div className="relative w-full sm:w-72 min-w-0 max-w-full">
          <HiMagnifyingGlass
            size={18}
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar neste agrupamento…"
            aria-label="Buscar neste agrupamento"
            autoComplete="off"
            className="h-10 w-full rounded-pill border border-line bg-raised pl-10 pr-9 text-sm text-ink placeholder:text-ink-muted transition-all hover:border-link focus:border-link focus:bg-page focus:shadow-[0_0_0_3px_var(--color-brand-soft)] outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              title="Limpar busca"
              aria-label="Limpar busca"
              className="absolute right-2.5 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-pill text-ink-muted transition-colors hover:bg-sunken hover:text-ink cursor-pointer"
            >
              <HiXMark size={14} />
            </button>
          )}
        </div>
        <span className="text-xs font-bold tracking-widest text-ink-muted uppercase">
          {filteredItems.length === 0
            ? '0 coleções'
            : filteredItems.length === 1
              ? '1 coleção'
              : `${filteredItems.length} coleções`}
        </span>
      </div>

      {filteredItems.length === 0 ? (
        <div className="rounded-card border border-dashed border-line bg-raised p-12 text-center">
          <p className="font-display text-lg font-semibold">Nenhuma coleção encontrada para esta busca</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
            Tente buscar por outro termo neste agrupamento.
          </p>
        </div>
      ) : (
        <div className={`grid gap-4 sm:gap-5 lg:gap-6 ${columnsClass}`}>
          {filteredItems.map((item) => (
            <div key={item.id} className="contents">
              {item.node}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

