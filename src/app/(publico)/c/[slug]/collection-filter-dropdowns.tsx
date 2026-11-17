'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  LuFilter,
  LuArrowUpDown,
  LuChevronDown,
  LuCheck,
  LuSlidersHorizontal,
  LuImage,
  LuFileText,
  LuVideo,
  LuVolume2,
  LuX,
} from 'react-icons/lu';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

export type FilterIconKind = 'all' | 'image' | 'document' | 'video' | 'audio';

export interface FilterDropdownOption {
  readonly id: string;
  readonly label: string;
  readonly count?: number;
  readonly href: string;
  readonly active: boolean;
  readonly icon?: FilterIconKind;
}

export interface CollectionFilterDropdownsProps {
  readonly typeLabel: string;
  readonly isTypeFiltered: boolean;
  readonly typeOptions: ReadonlyArray<FilterDropdownOption>;
  readonly sortLabel: string;
  readonly isSortFiltered: boolean;
  readonly sortOptions: ReadonlyArray<FilterDropdownOption>;
  readonly clearHref?: string | null;
  readonly className?: string;
}

function renderOptionIcon(kind?: FilterIconKind) {
  switch (kind) {
    case 'image':
      return <LuImage size={14} className="shrink-0 text-ink-muted" />;
    case 'document':
      return <LuFileText size={14} className="shrink-0 text-ink-muted" />;
    case 'video':
      return <LuVideo size={14} className="shrink-0 text-ink-muted" />;
    case 'audio':
      return <LuVolume2 size={14} className="shrink-0 text-ink-muted" />;
    case 'all':
    default:
      return <LuSlidersHorizontal size={14} className="shrink-0 text-ink-muted" />;
  }
}

export function CollectionFilterDropdowns({
  typeLabel,
  isTypeFiltered,
  typeOptions,
  sortLabel,
  isSortFiltered,
  sortOptions,
  clearHref,
  className,
}: CollectionFilterDropdownsProps) {
  const [typeOpen, setTypeOpen] = React.useState(false);
  const [sortOpen, setSortOpen] = React.useState(false);

  return (
    <div className={cn('flex flex-wrap items-center gap-2 w-full sm:w-auto min-w-0 max-w-full', className)}>
      {/* Dropdown 1: Tipo de Mídia */}
      <Popover open={typeOpen} onOpenChange={setTypeOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className={cn(
              'h-10 inline-flex max-w-full min-w-0 items-center justify-between sm:justify-start gap-2 rounded-pill border px-3 sm:px-4 text-xs sm:text-sm font-medium transition-all duration-150 cursor-pointer select-none shadow-2xs',
              isTypeFiltered
                ? 'bg-action/10 border-action/40 text-action hover:bg-action/15'
                : 'bg-raised border-line text-ink hover:bg-surface-2 hover:border-line-strong'
            )}
            aria-label={`Filtrar tipo de mídia: ${typeLabel}`}
            title="Filtrar por tipo de mídia"
          >
            <LuFilter
              size={14}
              className={cn('shrink-0', isTypeFiltered ? 'text-action' : 'text-ink-muted')}
            />
            <span className="flex items-center gap-1 min-w-0">
              <span className="text-ink-muted font-normal shrink-0">Tipo:</span>
              <span className={cn('max-w-[140px] sm:max-w-[160px] truncate', isTypeFiltered ? 'font-bold text-action' : 'font-semibold text-ink')}>
                {typeLabel}
              </span>
            </span>
            <LuChevronDown
              size={13}
              className={cn(
                'shrink-0 transition-transform duration-200',
                typeOpen && 'rotate-180',
                isTypeFiltered ? 'text-action' : 'text-ink-muted'
              )}
            />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          sideOffset={6}
          className="w-[min(14rem,calc(100vw-2rem))] rounded-2xl border border-line bg-raised p-1.5 shadow-xl text-ink"
        >
          <div className="border-b border-line-subtle px-3 py-1.5 text-[11px] font-bold text-ink-muted uppercase tracking-wider">
            Tipo de Mídia
          </div>
          <div className="mt-1 space-y-0.5">
            {typeOptions.map((opt) => (
              <Link
                key={opt.id}
                href={opt.href}
                onClick={() => setTypeOpen(false)}
                className={cn(
                  'flex items-center justify-between rounded-xl px-2.5 py-2 text-xs sm:text-sm transition-colors group',
                  opt.active
                    ? 'bg-action/10 text-action font-semibold'
                    : 'text-ink hover:bg-surface-2'
                )}
              >
                <span className="flex items-center gap-2 min-w-0">
                  {renderOptionIcon(opt.icon)}
                  <span className="truncate">{opt.label}</span>
                </span>
                <span className="flex items-center gap-1.5 shrink-0 ml-2">
                  {typeof opt.count === 'number' && (
                    <span className={cn('text-xs', opt.active ? 'text-action/80' : 'text-ink-muted')}>
                      ({opt.count})
                    </span>
                  )}
                  {opt.active && <LuCheck size={14} className="text-action" />}
                </span>
              </Link>
            ))}
          </div>
        </PopoverContent>
      </Popover>

      {/* Dropdown 2: Ordenação */}
      <Popover open={sortOpen} onOpenChange={setSortOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className={cn(
              'h-10 inline-flex max-w-full min-w-0 items-center justify-between sm:justify-start gap-2 rounded-pill border px-3 sm:px-4 text-xs sm:text-sm font-medium transition-all duration-150 cursor-pointer select-none shadow-2xs',
              isSortFiltered
                ? 'bg-action/10 border-action/40 text-action hover:bg-action/15'
                : 'bg-raised border-line text-ink hover:bg-surface-2 hover:border-line-strong'
            )}
            aria-label={`Ordenar acervo: ${sortLabel}`}
            title="Ordenar acervo"
          >
            <LuArrowUpDown
              size={14}
              className={cn('shrink-0', isSortFiltered ? 'text-action' : 'text-ink-muted')}
            />
            <span className="flex items-center gap-1 min-w-0">
              <span className="text-ink-muted font-normal shrink-0">Ordem:</span>
              <span className={cn('max-w-[140px] sm:max-w-[160px] truncate', isSortFiltered ? 'font-bold text-action' : 'font-semibold text-ink')}>
                {sortLabel}
              </span>
            </span>
            <LuChevronDown
              size={13}
              className={cn(
                'shrink-0 transition-transform duration-200',
                sortOpen && 'rotate-180',
                isSortFiltered ? 'text-action' : 'text-ink-muted'
              )}
            />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          sideOffset={6}
          className="w-[min(13.5rem,calc(100vw-2rem))] rounded-2xl border border-line bg-raised p-1.5 shadow-xl text-ink"
        >
          <div className="border-b border-line-subtle px-3 py-1.5 text-[11px] font-bold text-ink-muted uppercase tracking-wider">
            Ordenar Itens
          </div>
          <div className="mt-1 space-y-0.5">
            {sortOptions.map((opt) => (
              <Link
                key={opt.id}
                href={opt.href}
                onClick={() => setSortOpen(false)}
                className={cn(
                  'flex items-center justify-between rounded-xl px-2.5 py-2 text-xs sm:text-sm transition-colors group',
                  opt.active
                    ? 'bg-action/10 text-action font-semibold'
                    : 'text-ink hover:bg-surface-2'
                )}
              >
                <span className="truncate">{opt.label}</span>
                {opt.active && <LuCheck size={14} className="text-action ml-2 shrink-0" />}
              </Link>
            ))}
          </div>
        </PopoverContent>
      </Popover>

      {/* Botão Limpar Filtros quando houver filtro ativo */}
      {clearHref && (
        <Link
          href={clearHref}
          className="h-10 inline-flex items-center gap-1 rounded-pill border border-dashed border-line bg-raised px-3 text-xs font-semibold text-ink-muted hover:text-ink hover:border-line-strong transition-colors shadow-2xs"
          title="Limpar todos os filtros da coleção"
        >
          <LuX size={13} className="shrink-0" />
          <span>Limpar</span>
        </Link>
      )}
    </div>
  );
}
