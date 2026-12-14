'use client';

import { useState, useEffect } from 'react';

/**
 * Seleção de coleções.
 *
 * Um item pode pertencer a várias: a mesma fotografia serve à coleção do evento
 * e à galeria da pessoa retratada. Duplicar o registro para conseguir isso
 * destrói a contagem do acervo e obriga a corrigir a descrição em dois lugares.
 *
 * As coleções selecionadas aparecem fixadas no topo da lista.
 */
export function CollectionPicker({
  collections,
  selected,
}: {
  collections: Array<{ id: string; title: string; groupName: string | null }>;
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
    ? collections.filter(
        (collection) =>
          collection.title.toLowerCase().includes(normalized) ||
          (collection.groupName ?? '').toLowerCase().includes(normalized),
      )
    : collections;

  // Coleções selecionadas sempre no topo, seguidas pela ordem alfabética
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
    return a.title.localeCompare(b.title, 'pt-BR');
  });

  function toggle(id: string) {
    setChecked((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {collections.length > 4 && (
        <div className="relative">
          <input
            type="text"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            placeholder="Filtrar coleção por nome ou grupo..."
            className="w-full rounded-xl border border-line-subtle bg-surface px-3 py-2 text-xs sm:text-sm text-ink placeholder:text-ink-muted focus:border-action focus:outline-none focus:ring-1 focus:ring-action/20 transition-all shadow-2xs"
          />
        </div>
      )}

      {collections.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-surface-1/40 p-4 text-center">
          <p className="text-xs text-ink-muted leading-relaxed">
            Nenhuma coleção cadastrada ainda. O item pode ser criado assim mesmo e vinculado depois.
          </p>
        </div>
      ) : (
        <ul className="max-h-64 overflow-y-auto rounded-xl border border-line-subtle bg-surface-1/30 divide-y divide-line-subtle/50">
          {sorted.map((collection) => (
            <li key={collection.id}>
              <label className="flex cursor-pointer items-start gap-3 px-3.5 py-2.5 hover:bg-surface-2 transition-colors">
                <input
                  type="checkbox"
                  name="collectionIds"
                  value={collection.id}
                  checked={checked.includes(collection.id)}
                  onChange={() => toggle(collection.id)}
                  className="mt-0.5 size-4 rounded border-line text-action accent-action focus:ring-action cursor-pointer shrink-0"
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs sm:text-sm font-semibold text-ink break-words leading-snug">
                    {collection.title}
                  </span>
                  {collection.groupName && (
                    <span className="block text-[11px] text-ink-muted break-words mt-0.5">
                      {collection.groupName}
                    </span>
                  )}
                </span>
              </label>
            </li>
          ))}
          {sorted.length === 0 && (
            <li className="px-4 py-4 text-xs text-ink-muted text-center">
              Nenhuma coleção encontrada com o termo &ldquo;{filter}&rdquo;.
            </li>
          )}
        </ul>
      )}

      {checked.length > 0 && (
        <p className="text-xs text-ink-muted leading-relaxed">
          <span className="font-semibold text-action">{checked.length}</span> {checked.length === 1 ? 'coleção selecionada' : 'coleções selecionadas'}.
          A primeira define a trilha de navegação do item.
        </p>
      )}
    </div>
  );
}
