'use client';

import React from 'react';
import { HiChevronLeft as ChevronLeft, HiChevronRight as ChevronRight } from 'react-icons/hi2';

export interface ClientPaginationProps {
  readonly currentPage: number;
  readonly totalPages: number;
  readonly totalItems: number;
  readonly pageSize: number | 'all';
  readonly onPageChange: (page: number) => void;
  readonly onPageSizeChange?: (size: number | 'all') => void;
  readonly pageSizeOptions?: readonly (number | 'all')[];
  readonly itemLabelSingular?: string;
  readonly itemLabelPlural?: string;
  readonly className?: string;
}

function getPaginationItems(current: number, total: number): Array<number | '...'> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const items: Array<number | '...'> = [];
  const delta = 1;

  const left = Math.max(2, current - delta);
  const right = Math.min(total - 1, current + delta);

  items.push(1);

  if (left > 2) {
    items.push('...');
  }

  for (let i = left; i <= right; i++) {
    items.push(i);
  }

  if (right < total - 1) {
    items.push('...');
  }

  items.push(total);

  return items;
}

export function ClientPagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [12, 24, 48, 'all'],
  itemLabelSingular = 'item',
  itemLabelPlural = 'itens',
  className = '',
}: ClientPaginationProps): React.JSX.Element | null {
  if (totalItems <= 0) return null;

  const effectivePageSize = pageSize === 'all' ? totalItems : pageSize;
  const startIndex = pageSize === 'all' ? 0 : (currentPage - 1) * effectivePageSize;
  const endIndex = pageSize === 'all' ? totalItems : Math.min(startIndex + effectivePageSize, totalItems);

  const paginationItems = getPaginationItems(currentPage, totalPages);
  const hasPrev = currentPage > 1;
  const hasNext = currentPage < totalPages;

  return (
    <div
      role="navigation"
      aria-label="Navegação da paginação"
      className={`grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center lg:justify-between gap-3 rounded-2xl border border-line-subtle bg-surface/90 p-3 sm:p-3.5 text-xs text-ink-muted backdrop-blur-xs shadow-2xs transition-all ${className}`}
    >
      {/* 1. Contagem / Resumo da Faixa de Itens (Mobile: topo; Tablet: top-left; Desktop: esquerda) */}
      <div className="order-1 flex items-center justify-between sm:justify-start gap-2.5 shrink-0">
        <span className="font-medium text-ink whitespace-nowrap">
          Exibindo{' '}
          <strong className="text-ink font-semibold">
            {totalItems === 0 ? 0 : startIndex + 1}–{endIndex}
          </strong>{' '}
          de <strong className="text-ink font-semibold">{totalItems}</strong>{' '}
          {totalItems === 1 ? itemLabelSingular : itemLabelPlural}
        </span>
        {totalPages > 1 && (
          <span className="rounded-full bg-sunken px-2.5 py-0.5 text-2xs font-bold text-ink-muted border border-line-subtle shrink-0 whitespace-nowrap">
            Pág. {currentPage} de {totalPages}
          </span>
        )}
      </div>

      {/* 2. Seletor de Tamanho de Página (Mobile: base com separador; Tablet: top-right; Desktop: direita) */}
      {onPageSizeChange && totalItems > 12 && (
        <div className="order-3 sm:order-2 lg:order-3 flex items-center justify-center sm:justify-end gap-1.5 shrink-0 pt-2 sm:pt-0 border-t border-line-subtle/50 sm:border-t-0">
          <span className="text-2xs text-ink-muted whitespace-nowrap">Itens:</span>
          <div className="inline-flex rounded-lg border border-line-subtle bg-sunken p-0.5">
            {pageSizeOptions.map((opt) => {
              const isSelected = pageSize === opt;
              const label = opt === 'all' ? 'Todos' : String(opt);
              return (
                <button
                  key={`pagesize-${opt}`}
                  type="button"
                  onClick={() => onPageSizeChange(opt)}
                  aria-pressed={isSelected}
                  className={`rounded-md px-2 py-0.5 text-2xs font-semibold transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-raised text-ink shadow-xs border border-line/60'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Controles Centrais de Navegação Numérica (Mobile: centro; Tablet: linha inferior centralizada span-2; Desktop: centro) */}
      {totalPages > 1 && (
        <div className="order-2 sm:order-3 lg:order-2 sm:col-span-2 lg:col-span-1 flex items-center justify-center gap-1 shrink-0 w-full lg:w-auto">
          {/* Botão Anterior */}
          <button
            type="button"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={!hasPrev}
            aria-label="Página anterior"
            className={`flex h-8.5 sm:h-8 items-center gap-1.5 rounded-lg border px-2.5 sm:px-3 text-xs font-medium transition-all ${
              hasPrev
                ? 'border-line bg-raised text-ink hover:bg-surface-2-hover cursor-pointer shadow-xs active:scale-95'
                : 'border-line-subtle text-ink-muted opacity-40 cursor-not-allowed'
            }`}
          >
            <ChevronLeft size={14} className="shrink-0" />
            <span className="hidden sm:inline">Anterior</span>
          </button>

          {/* Páginas Numéricas e Reticências */}
          {paginationItems.map((item, idx) => {
            if (item === '...') {
              return (
                <span
                  key={`ellipsis-${idx}`}
                  aria-hidden="true"
                  className="grid size-8.5 sm:size-8 place-items-center font-bold text-ink-muted"
                >
                  …
                </span>
              );
            }

            const isCurrent = item === currentPage;

            return (
              <button
                key={`page-${item}`}
                type="button"
                onClick={() => onPageChange(item)}
                aria-current={isCurrent ? 'page' : undefined}
                aria-label={`Ir para a página ${item}`}
                className={`grid size-8.5 sm:size-8 place-items-center rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  isCurrent
                    ? 'bg-action text-on-action shadow-xs scale-105 ring-1.5 ring-action/40'
                    : 'border border-line bg-raised text-ink hover:bg-surface-2-hover hover:border-line-subtle'
                }`}
              >
                {item}
              </button>
            );
          })}

          {/* Botão Próximo */}
          <button
            type="button"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={!hasNext}
            aria-label="Próxima página"
            className={`flex h-8.5 sm:h-8 items-center gap-1.5 rounded-lg border px-2.5 sm:px-3 text-xs font-medium transition-all ${
              hasNext
                ? 'border-line bg-raised text-ink hover:bg-surface-2-hover cursor-pointer shadow-xs active:scale-95'
                : 'border-line-subtle text-ink-muted opacity-40 cursor-not-allowed'
            }`}
          >
            <span className="hidden sm:inline">Próxima</span>
            <ChevronRight size={14} className="shrink-0" />
          </button>
        </div>
      )}
    </div>
  );
}
