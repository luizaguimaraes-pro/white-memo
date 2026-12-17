'use client';

import * as React from 'react';
import { useState, useRef, useEffect, useId, useMemo } from 'react';
import {
  HiOutlineMapPin,
  HiChevronUpDown,
  HiCheck,
  HiXMark,
  HiMagnifyingGlass,
} from 'react-icons/hi2';
import { ESTADOS, type BrazilianUF } from '@/lib/acervo';
import { cn } from '@/lib/utils';

export interface StatePickerProps {
  readonly selected?: BrazilianUF | string | null;
  readonly onValueChange?: (uf: BrazilianUF | string) => void;
  readonly disabled?: boolean;
  readonly error?: string;
  readonly name?: string;
  readonly className?: string;
  readonly label?: string;
  readonly placeholder?: string;
  readonly help?: string;
}

/**
 * Seletor de Estado brasileiro profissional e acessível.
 *
 * Implementa um combobox pesquisável flutuante com filtro por nome e UF,
 * mantendo compatibilidade nativa com Server Actions via input oculto.
 */
export function StatePicker({
  selected,
  onValueChange,
  disabled = false,
  error,
  name = 'locationState',
  className,
  label = 'Estado',
  placeholder = 'Informe seu estado',
  help,
}: StatePickerProps): React.JSX.Element {
  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState('');
  const [value, setValue] = useState(selected ?? '');
  const [prevSelected, setPrevSelected] = useState(selected);
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);

  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxId = useId();

  // Sincroniza quando a prop selected muda
  if (selected !== prevSelected) {
    setPrevSelected(selected);
    if (selected !== undefined) {
      setValue(selected ?? '');
    }
  }

  // Limpa filtro ao fechar
  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (!isOpen) {
      setFilter('');
    }
  }

  // Foco automático no input de busca ao abrir
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Fecha ao clicar fora
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  // Fecha com tecla Escape
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && isOpen) {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    }

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen]);

  const normalizedFilter = filter
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  const filteredStates = useMemo(() => {
    if (!normalizedFilter) return ESTADOS;
    return ESTADOS.filter((estado) => {
      const nomeNormalized = estado.nome
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      return (
        nomeNormalized.includes(normalizedFilter) ||
        estado.uf.toLowerCase().includes(normalizedFilter)
      );
    });
  }, [normalizedFilter]);

  const chosen = useMemo(() => {
    return ESTADOS.find((estado) => estado.uf === value);
  }, [value]);

  const handleSelect = (uf: string) => {
    setValue(uf);
    onValueChange?.(uf);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    setValue('');
    onValueChange?.('');
    triggerRef.current?.focus();
  };

  return (
    <div ref={containerRef} className={cn('relative flex flex-col gap-1.5', className)}>
      <input type="hidden" name={name} value={value} />

      <label className="text-sm font-semibold text-ink-2">
        {label}
      </label>

      {/* Trigger Button */}
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        className={cn(
          'flex h-10 w-full cursor-pointer items-center justify-between rounded-sm border border-line bg-page px-3 py-2 text-sm transition-colors focus:outline-none focus:border-action focus:ring-1 focus:ring-action/20',
          disabled && 'cursor-not-allowed opacity-60 bg-surface-2',
          error && 'border-danger-ink focus:border-danger-ink focus:ring-danger-ink/20 bg-danger-bg/5',
          isOpen && 'border-action ring-1 ring-action/20'
        )}
        style={{ borderWidth: 'var(--t-border-width)' }}
      >
        <div className="flex items-center gap-2 overflow-hidden">
          <HiOutlineMapPin className="size-4 shrink-0 text-ink-muted" />
          {chosen ? (
            <span className="flex items-center gap-1.5 truncate">
              <span className="rounded bg-action/10 px-1.5 py-0.5 text-xs font-bold text-action">
                {chosen.uf}
              </span>
              <span className="font-medium text-ink truncate">{chosen.nome}</span>
            </span>
          ) : (
            <span className="text-ink-muted truncate">{placeholder}</span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {chosen && !disabled && (
            <span
              role="button"
              tabIndex={0}
              onClick={handleClear}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleClear(e as unknown as React.MouseEvent);
                }
              }}
              className="rounded-full p-0.5 text-ink-muted transition-colors hover:bg-danger-ink/10 hover:text-danger-ink cursor-pointer"
              title="Limpar seleção de estado"
              aria-label="Limpar seleção de estado"
            >
              <HiXMark className="size-3.5" />
            </span>
          )}
          <HiChevronUpDown className="size-4 text-ink-muted opacity-60" />
        </div>
      </button>

      {/* Floating Popover Listbox */}
      {isOpen && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute top-[calc(100%+4px)] left-0 z-50 w-full rounded-md border border-line bg-page shadow-lg overflow-hidden animate-in fade-in-50 zoom-in-95 duration-100"
        >
          {/* Search Header */}
          <div className="flex items-center gap-2 border-b border-line-subtle px-3 py-2 bg-surface-1">
            <HiMagnifyingGlass className="size-4 shrink-0 text-ink-muted" />
            <input
              ref={searchInputRef}
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Informe o estado ou a sigla da UF"
              className="w-full bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
            />
            {filter && (
              <button
                type="button"
                onClick={() => setFilter('')}
                className="text-ink-muted hover:text-ink p-0.5 cursor-pointer"
                title="Limpar filtro"
              >
                <HiXMark className="size-3.5" />
              </button>
            )}
          </div>

          {/* Options List */}
          <div className="max-h-56 overflow-y-auto divide-y divide-line-subtle/40 p-1">
            <button
              type="button"
              role="option"
              aria-label="Não informado"
              aria-selected={!value}
              onClick={() => handleSelect('')}
              className={cn(
                'flex w-full items-center justify-between rounded px-3 py-2 text-sm text-left transition-colors hover:bg-surface-2 cursor-pointer',
                !value && 'bg-action/5 font-semibold text-action'
              )}
            >
              <span className="text-ink-muted italic">Não informado</span>
              {!value && <HiCheck className="size-4 text-action shrink-0" />}
            </button>

            {filteredStates.map((estado) => {
              const isSelected = value === estado.uf;
              return (
                <button
                  key={estado.uf}
                  type="button"
                  role="option"
                  aria-label={`${estado.uf} - ${estado.nome}`}
                  aria-selected={isSelected}
                  onClick={() => handleSelect(estado.uf)}
                  className={cn(
                    'flex w-full items-center justify-between rounded px-3 py-2 text-sm text-left transition-colors hover:bg-surface-2 cursor-pointer',
                    isSelected && 'bg-action/5 font-semibold text-action'
                  )}
                >
                  <span className="flex items-center gap-2">
                    <span className="inline-block w-6 text-center text-xs font-bold text-ink-muted">
                      {estado.uf}
                    </span>
                    <span className="text-ink">{estado.nome}</span>
                  </span>
                  {isSelected && <HiCheck className="size-4 text-action shrink-0" />}
                </button>
              );
            })}

            {filteredStates.length === 0 && (
              <div className="px-3 py-4 text-center text-xs text-ink-muted">
                Nenhum estado encontrado para &ldquo;{filter}&rdquo;.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Helper text */}
      {error ? (
        <span role="alert" className="text-xs font-semibold text-danger-ink">
          {error}
        </span>
      ) : (
        <p className="text-xs text-ink-muted leading-relaxed">
          {help ??
            (chosen
              ? `Unidade Federativa selecionada: ${chosen.nome} (${chosen.uf}).`
              : 'Selecione a Unidade Federativa de origem do documento. Sem o estado, a cidade não é gravada no acervo.')}
        </p>
      )}
    </div>
  );
}
