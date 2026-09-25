'use client';

import { useState, useMemo } from 'react';
import { Checkbox as RadixCheckbox } from '@/components/ui/checkbox';
import { parseMediaFraming } from '@/lib/media/framing';
import { cn } from '@/lib/utils';
import {
  HiOutlineMagnifyingGlass,
  HiOutlineXMark,
  HiOutlineUsers,
  HiOutlineCheck,
  HiOutlineUser,
} from 'react-icons/hi2';

export interface PersonItem {
  id: string;
  name: string;
  role: string | null;
  coverUrl?: string | null;
}

export interface PersonPickerProps {
  readonly people: PersonItem[];
  readonly selected: string[];
  readonly className?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Avatar ou retrato oficial da personalidade com suporte a foto de capa e enquadramento focal,
 * com fallback automático para monograma institucional.
 */
function PersonAvatar({
  name,
  coverUrl,
  size = 'md',
  className,
}: {
  name: string;
  coverUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const cleanCoverUrl = coverUrl?.trim() ?? null;
  const framing = useMemo(() => parseMediaFraming(cleanCoverUrl), [cleanCoverUrl]);
  const imageUrl = framing.cleanUrl || cleanCoverUrl;
  const hasImage = Boolean(imageUrl && !failed);

  const sizeClasses = {
    sm: 'size-7 text-[10px]',
    md: 'size-13 sm:size-14 text-xs sm:text-sm',
    lg: 'size-16 text-base',
  }[size];

  if (hasImage && imageUrl) {
    return (
      <div
        className={cn(
          'relative shrink-0 overflow-hidden rounded-xl border border-line-subtle bg-surface-2 shadow-2xs',
          sizeClasses,
          className
        )}
      >
        <img
          src={imageUrl}
          alt={name}
          onError={() => setFailed(true)}
          className={cn(
            'size-full transition-transform duration-300 group-hover:scale-105',
            framing.fitMode === 'contain' ? 'object-contain' : 'object-cover'
          )}
          style={{
            objectPosition: `${framing.focalPoint.x}% ${framing.focalPoint.y}%`,
          }}
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-center rounded-xl font-bold bg-gradient-to-br from-action/15 to-action/5 text-action border border-action/20 shadow-2xs transition-colors',
        sizeClasses,
        className
      )}
    >
      {getInitials(name)}
    </div>
  );
}

/**
 * Seletor de personalidades enriquecido com retratos oficiais,
 * monogramas, filtros rápidos, chips de seleção e badges de cargo.
 */
export function PersonPicker({
  people,
  selected,
  className,
}: PersonPickerProps): React.JSX.Element {
  const [filter, setFilter] = useState('');
  const [checked, setChecked] = useState<string[]>(selected);

  const normalized = filter.trim().toLowerCase();
  const visible = useMemo(() => {
    if (!normalized) return people;
    return people.filter(
      (person) =>
        person.name.toLowerCase().includes(normalized) ||
        (person.role ?? '').toLowerCase().includes(normalized)
    );
  }, [people, normalized]);

  const selectedPeople = useMemo(
    () => people.filter((p) => checked.includes(p.id)),
    [people, checked]
  );

  function toggle(id: string) {
    setChecked((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id]
    );
  }

  function handleSelectAll() {
    setChecked(people.map((p) => p.id));
  }

  function handleDeselectAll() {
    setChecked([]);
  }

  return (
    <div className={cn('flex flex-col gap-4', className)}>
      {/* ── Barra de Controle e Busca ── */}
      {people.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {people.length > 1 ? (
            <div className="relative flex-1">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-ink-muted">
                <HiOutlineMagnifyingGlass className="size-4" />
              </div>
              <input
                type="text"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Buscar personalidade por nome ou cargo..."
                className="w-full h-9.5 pl-9 pr-8 rounded-lg border border-line bg-page text-xs sm:text-sm text-ink placeholder:text-ink-muted focus:border-action focus:outline-none focus:ring-2 focus:ring-action/20 transition-all"
              />
              {filter && (
                <button
                  type="button"
                  onClick={() => setFilter('')}
                  className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-ink-muted hover:text-ink"
                  title="Limpar busca"
                >
                  <HiOutlineXMark className="size-4" />
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-ink-muted">
              <HiOutlineUsers className="size-4 text-action" />
              <span className="font-medium">Personalidade do acervo disponível para vinculação</span>
            </div>
          )}

          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            {checked.length > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-pill bg-action/10 px-2.5 py-1 text-[11px] font-semibold text-action border border-action/20">
                <HiOutlineCheck className="size-3 stroke-2" />
                <span>
                  {checked.length} {checked.length === 1 ? 'selecionada' : 'selecionadas'}
                </span>
              </span>
            ) : (
              <span className="rounded-pill bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-ink-muted border border-line-subtle">
                Nenhuma selecionada
              </span>
            )}

            {people.length > 1 && (
              <div className="flex items-center gap-1.5 pl-2 border-l border-line-subtle text-xs">
                {checked.length === people.length ? (
                  <button
                    type="button"
                    onClick={handleDeselectAll}
                    className="font-semibold text-danger-ink hover:underline text-[11px]"
                  >
                    Desmarcar todas
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSelectAll}
                    className="font-semibold text-action hover:underline text-[11px]"
                  >
                    Marcar todas
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Chips das Personalidades Selecionadas ── */}
      {selectedPeople.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line-subtle bg-surface-1/50 p-3">
          <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted mr-1">
            Vinculadas a esta coleção:
          </span>
          {selectedPeople.map((person) => (
            <span
              key={person.id}
              className="inline-flex items-center gap-2 rounded-pill border border-action/30 bg-action/5 pl-1 pr-2.5 py-1 text-xs font-semibold text-ink transition-all hover:bg-action/10 shadow-2xs"
            >
              <PersonAvatar
                name={person.name}
                coverUrl={person.coverUrl}
                size="sm"
                className="!rounded-full border-0 shadow-none"
              />
              <span className="max-w-[160px] truncate">{person.name}</span>
              <button
                type="button"
                onClick={() => toggle(person.id)}
                className="text-ink-muted hover:text-danger-ink transition-colors ml-0.5"
                title={`Desvincular ${person.name}`}
              >
                <HiOutlineXMark className="size-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Inputs nativos para envio garantido de personIds no FormData do formulário pai */}
      {checked.map((id) => (
        <input key={id} type="hidden" name="personIds" value={id} />
      ))}

      {/* ── Lista de Cartões de Personalidades ── */}
      {people.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line bg-surface-1/40 p-8 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-surface-2 text-ink-muted mb-3 shadow-2xs">
            <HiOutlineUsers className="size-6 opacity-60" />
          </div>
          <p className="text-sm font-semibold text-ink">Nenhuma personalidade cadastrada</p>
          <p className="mt-1 text-xs text-ink-muted max-w-sm">
            Você pode criar ou vincular personalidades históricas a qualquer momento através do menu lateral do painel.
          </p>
        </div>
      ) : visible.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-line-subtle bg-surface-1/30 p-8 text-center">
          <div className="flex size-10 items-center justify-center rounded-full bg-surface-2 text-ink-muted mb-2">
            <HiOutlineMagnifyingGlass className="size-5 opacity-60" />
          </div>
          <p className="text-xs font-medium text-ink-muted">
            Nenhuma personalidade encontrada para o termo &ldquo;{filter}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => setFilter('')}
            className="mt-2 text-xs font-semibold text-action hover:underline"
          >
            Limpar termo de busca
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-96 overflow-y-auto pr-1">
          {visible.map((person) => {
            const isChecked = checked.includes(person.id);
            return (
              <label
                key={person.id}
                className={cn(
                  'group relative flex items-center justify-between gap-3.5 rounded-2xl border p-3.5 transition-all duration-150 cursor-pointer select-none',
                  isChecked
                    ? 'border-action bg-action/[0.04] shadow-xs ring-1 ring-action/20'
                    : 'border-line-subtle bg-surface-1/60 hover:border-line hover:bg-surface-1 hover:shadow-2xs'
                )}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <RadixCheckbox
                    checked={isChecked}
                    onCheckedChange={() => toggle(person.id)}
                    className="shrink-0 pointer-events-none"
                    aria-label={`Selecionar ${person.name}`}
                  />

                  {/* Retrato Oficial ou Monograma */}
                  <PersonAvatar
                    name={person.name}
                    coverUrl={person.coverUrl}
                    size="md"
                  />

                  <div className="min-w-0 flex-1">
                    <span
                      className={cn(
                        'block text-xs sm:text-sm font-bold break-words line-clamp-2 leading-snug transition-colors',
                        isChecked ? 'text-ink' : 'text-ink-2 group-hover:text-ink'
                      )}
                      title={person.name}
                    >
                      {person.name}
                    </span>
                    {person.role && (
                      <span className="inline-flex items-center rounded-md bg-surface-2/90 px-2 py-0.5 text-[11px] font-medium text-ink-muted border border-line-subtle mt-1 break-words line-clamp-1 max-w-full">
                        {person.role}
                      </span>
                    )}
                  </div>
                </div>

                {isChecked ? (
                  <span className="shrink-0 inline-flex items-center gap-1 rounded-pill bg-action/10 px-2 py-0.5 text-[11px] font-semibold text-action border border-action/20">
                    <HiOutlineCheck className="size-3 stroke-2" />
                    <span className="hidden sm:inline">Vinculada</span>
                  </span>
                ) : (
                  <span className="shrink-0 text-xs font-medium text-ink-muted opacity-0 group-hover:opacity-100 transition-opacity hidden sm:inline">
                    Vincular
                  </span>
                )}
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}
