'use client';

import { useState } from 'react';
import { Checkbox as RadixCheckbox } from '@/components/ui/checkbox';

/**
 * Seleção de personalidades de uma coleção.
 *
 * É lista, e não campo único, porque um acervo de correspondência pertence às
 * duas pontas da troca — a mesma razão que fez `CollectionOnPerson` ser tabela
 * de ligação em vez de coluna.
 *
 * Espelha `collection-picker.tsx` de propósito: são a mesma tarefa vista de
 * lados opostos da relação, e o curador que aprendeu uma não precisa aprender
 * a outra. O filtro por texto aparece a partir de sete registros — abaixo
 * disso a lista inteira já cabe na tela.
 */
export function PersonPicker({
  people,
  selected,
}: {
  people: Array<{ id: string; name: string; role: string | null }>;
  selected: string[];
}) {
  const [filter, setFilter] = useState('');
  const [checked, setChecked] = useState<string[]>(selected);

  const normalized = filter.trim().toLowerCase();
  const visible = normalized
    ? people.filter(
        (person) =>
          person.name.toLowerCase().includes(normalized) ||
          (person.role ?? '').toLowerCase().includes(normalized),
      )
    : people;

  function toggle(id: string) {
    setChecked((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {people.length > 6 && (
        <input
          type="text"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          placeholder="Filtrar personalidades…"
          className="w-full rounded-sm border border-line bg-page px-3 py-2 text-sm"
          style={{ borderWidth: 'var(--t-border-width)' }}
        />
      )}

      {people.length === 0 ? (
        <p className="text-sm text-ink-muted">
          Nenhuma personalidade cadastrada ainda. A coleção pode ser criada assim mesmo e vinculada
          depois.
        </p>
      ) : (
        <ul className="max-h-64 overflow-y-auto rounded-sm border border-line-subtle">
          {visible.map((person) => (
            <li key={person.id} className="border-b border-line-subtle last:border-b-0">
              <label className="flex cursor-pointer items-start gap-3 px-3 py-2.5 hover:bg-surface-2-hover">
                <RadixCheckbox
                  name="personIds"
                  value={person.id}
                  checked={checked.includes(person.id)}
                  onCheckedChange={() => toggle(person.id)}
                  className="mt-0.5"
                />
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{person.name}</span>
                  {person.role && (
                    <span className="block text-xs text-ink-muted">{person.role}</span>
                  )}
                </span>
              </label>
            </li>
          ))}
          {visible.length === 0 && (
            <li className="px-3 py-3 text-sm text-ink-muted">Nenhuma personalidade com esse termo.</li>
          )}
        </ul>
      )}
    </div>
  );
}
