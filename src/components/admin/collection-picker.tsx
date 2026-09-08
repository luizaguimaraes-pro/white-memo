'use client';

import { useState } from 'react';

/**
 * Seleção de coleções.
 *
 * Um item pode pertencer a várias: a mesma fotografia serve à coleção do evento
 * e à galeria da pessoa retratada. Duplicar o registro para conseguir isso
 * destrói a contagem do acervo e obriga a corrigir a descrição em dois lugares.
 *
 * Com muitas coleções a lista fica impraticável, então há filtro por texto — a
 * ordenação alfabética sozinha não resolve num acervo com dezenas de fundos.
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

  const normalized = filter.trim().toLowerCase();
  const visible = normalized
    ? collections.filter(
        (collection) =>
          collection.title.toLowerCase().includes(normalized) ||
          (collection.groupName ?? '').toLowerCase().includes(normalized),
      )
    : collections;

  function toggle(id: string) {
    setChecked((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {collections.length > 6 && (
        <input
          type="text"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          placeholder="Informe o nome da coleção para filtrar"
          className="w-full rounded-sm border border-line bg-page px-3 py-2 text-sm"
          style={{ borderWidth: 'var(--t-border-width)' }}
        />
      )}

      {collections.length === 0 ? (
        <p className="text-sm text-ink-muted">
          Nenhuma coleção cadastrada ainda. O item pode ser criado assim mesmo e vinculado depois.
        </p>
      ) : (
        <ul className="max-h-64 overflow-y-auto rounded-sm border border-line-subtle">
          {visible.map((collection) => (
            <li key={collection.id} className="border-b border-line-subtle last:border-b-0">
              <label className="flex cursor-pointer items-start gap-3 px-3 py-2.5 hover:bg-surface-2-hover">
                <input
                  type="checkbox"
                  name="collectionIds"
                  value={collection.id}
                  checked={checked.includes(collection.id)}
                  onChange={() => toggle(collection.id)}
                  className="mt-0.5 size-4 accent-[var(--t-action-primary-bg)]"
                />
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{collection.title}</span>
                  {collection.groupName && (
                    <span className="block text-xs text-ink-muted">{collection.groupName}</span>
                  )}
                </span>
              </label>
            </li>
          ))}
          {visible.length === 0 && (
            <li className="px-3 py-3 text-sm text-ink-muted">Nenhuma coleção com esse termo.</li>
          )}
        </ul>
      )}

      {checked.length > 0 && (
        <p className="text-xs text-ink-muted">
          {checked.length} {checked.length === 1 ? 'coleção selecionada' : 'coleções selecionadas'}.
          A primeira define a trilha de navegação do item.
        </p>
      )}
    </div>
  );
}
