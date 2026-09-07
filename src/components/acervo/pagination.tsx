import Link from 'next/link';
import { HiChevronLeft as ChevronLeft, HiChevronRight as ChevronRight } from 'react-icons/hi2';

interface PaginationProps {
  page: number;
  pages: number;
  buildHref: (pageNumber: number) => string;
  ariaLabel?: string;
}

/**
 * Gera a lista de páginas visíveis com reticências inteligentes.
 * Exemplo para página 6 de 30: [1, '...', 4, 5, 6, 7, 8, '...', 30]
 */
function getPaginationItems(current: number, total: number): Array<number | '...'> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const items: Array<number | '...'> = [];
  const delta = 2; // páginas vizinhas ao redor da atual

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

export function Pagination({
  page,
  pages,
  buildHref,
  ariaLabel = 'Paginação',
}: PaginationProps) {
  if (pages <= 1) return null;

  const items = getPaginationItems(page, pages);
  const hasPrev = page > 1;
  const hasNext = page < pages;

  return (
    <nav
      aria-label={ariaLabel}
      className="mt-12 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2"
    >
      {/* Botão Anterior */}
      {hasPrev ? (
        <Link
          href={buildHref(page - 1)}
          aria-label="Página anterior"
          className="flex h-10 items-center gap-1 rounded-sm border border-line px-3 text-sm font-semibold text-ink-2 transition-colors hover:bg-surface-2-hover"
        >
          <ChevronLeft size={16} />
          <span className="hidden sm:inline">Anterior</span>
        </Link>
      ) : (
        <span
          aria-hidden="true"
          className="flex h-10 cursor-not-allowed items-center gap-1 rounded-sm border border-line-subtle px-3 text-sm font-semibold text-ink-muted opacity-40"
        >
          <ChevronLeft size={16} />
          <span className="hidden sm:inline">Anterior</span>
        </span>
      )}

      {/* Páginas Numéricas e Reticências */}
      {items.map((item, idx) => {
        if (item === '...') {
          return (
            <span
              key={`ellipsis-${idx}`}
              aria-hidden="true"
              className="grid size-10 place-items-center text-sm font-semibold text-ink-muted"
            >
              …
            </span>
          );
        }

        const isCurrent = item === page;

        return (
          <Link
            key={`page-${item}`}
            href={buildHref(item)}
            aria-current={isCurrent ? 'page' : undefined}
            aria-label={`Página ${item}`}
            className={`grid size-10 place-items-center rounded-sm text-sm font-semibold transition-colors ${
              isCurrent
                ? 'bg-action text-on-action shadow-sm'
                : 'border border-line text-ink-2 hover:bg-surface-2-hover'
            }`}
          >
            {item}
          </Link>
        );
      })}

      {/* Botão Próxima */}
      {hasNext ? (
        <Link
          href={buildHref(page + 1)}
          aria-label="Próxima página"
          className="flex h-10 items-center gap-1 rounded-sm border border-line px-3 text-sm font-semibold text-ink-2 transition-colors hover:bg-surface-2-hover"
        >
          <span className="hidden sm:inline">Próxima</span>
          <ChevronRight size={16} />
        </Link>
      ) : (
        <span
          aria-hidden="true"
          className="flex h-10 cursor-not-allowed items-center gap-1 rounded-sm border border-line-subtle px-3 text-sm font-semibold text-ink-muted opacity-40"
        >
          <span className="hidden sm:inline">Próxima</span>
          <ChevronRight size={16} />
        </span>
      )}
    </nav>
  );
}
