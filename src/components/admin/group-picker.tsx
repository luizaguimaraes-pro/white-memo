'use client';

import { useState, useEffect } from 'react';
import { LuFolder } from 'react-icons/lu';

/**
 * Seleção de agrupamentos para um item de acervo.
 * Permite vincular um item diretamente a um ou mais agrupamentos
 * (ex: Eventos Institucionais), sem exigir uma coleção intermediária.
 *
 * Os agrupamentos selecionados aparecem fixados no topo da lista.
 */
export function GroupPicker({
  groups,
  selected,
}: {
  groups: Array<{ id: string; name: string }>;
  selected: string[];
}) {
  const [filter, setFilter] = useState('');
  const [checked, setChecked] = useState<string[]>(selected);
  const [prevSelected, setPrevSelected] = useState<string[]>(selected);

  if (selected !== prevSelected) {
    setPrevSelected(selected);
    setChecked(selected);
  }

  const normalized = filter.trim().toLowerCase();
  const visible = normalized
    ? groups.filter((group) => group.name.toLowerCase().includes(normalized))
    : groups;

  // Agrupamentos selecionados sempre no topo, seguidos pela ordem alfabética
  const sorted = [...visible].sort((a, b) => {
    const aSel = checked.includes(a.id);
    const bSel = checked.includes(b.id);
    if (aSel && !bSel) return -1;
    if (!aSel && bSel) return 1;
    if (aSel && bSel) {
      const idxA = checked.indexOf(a.id);
      const idxB = checked.indexOf(b.id);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    }
    return a.name.localeCompare(b.name, 'pt-BR');
  });

  function toggle(id: string) {
    setChecked((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {groups.length > 4 && (
        <div className="relative">
          <input
            type="text"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            placeholder="Buscar agrupamento..."
            className="w-full rounded-xl border border-line-subtle bg-surface px-3 py-2 text-xs sm:text-sm text-ink placeholder:text-ink-muted focus:border-action focus:outline-none focus:ring-1 focus:ring-action/20 transition-all shadow-2xs"
          />
        </div>
      )}

      {groups.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-surface-1/40 p-4 text-center">
          <p className="text-xs text-ink-muted leading-relaxed">
            Nenhum agrupamento cadastrado ainda. O item pode ser criado assim mesmo e vinculado depois.
          </p>
        </div>
      ) : (
        <ul className="max-h-64 overflow-y-auto rounded-xl border border-line-subtle bg-surface-1/30 divide-y divide-line-subtle/50">
          {sorted.map((group) => (
            <li key={group.id}>
              <label className="flex cursor-pointer items-center gap-3 px-3.5 py-2.5 hover:bg-surface-2 transition-colors">
                <input
                  type="checkbox"
                  name="groupIds"
                  value={group.id}
                  checked={checked.includes(group.id)}
                  onChange={() => toggle(group.id)}
                  className="size-4 rounded border-line text-action accent-action focus:ring-action cursor-pointer shrink-0"
                />
                <LuFolder size={16} className="text-action shrink-0" />
                <span className="min-w-0 flex-1 text-xs sm:text-sm font-semibold text-ink break-words leading-snug">
                  {group.name}
                </span>
              </label>
            </li>
          ))}
          {sorted.length === 0 && (
            <li className="px-4 py-4 text-xs text-ink-muted text-center">
              Nenhum agrupamento encontrado com o termo &ldquo;{filter}&rdquo;.
            </li>
          )}
        </ul>
      )}

      {checked.length > 0 && (
        <p className="text-xs text-ink-muted leading-relaxed">
          <span className="font-semibold text-action">{checked.length}</span>{' '}
          {checked.length === 1 ? 'agrupamento selecionado' : 'agrupamentos selecionados'}.
        </p>
      )}
    </div>
  );
}

