'use client';

import { useState } from 'react';
import { ESTADOS } from '@/lib/acervo';

/**
 * Seleção de estado com filtro.
 *
 * Mesma interação do seletor de coleções, de propósito: quem cataloga aprende
 * um padrão só. Uma lista suspensa com 27 itens obriga a percorrer tudo com o
 * olho, enquanto digitar "per" resolve em uma tecla.
 *
 * O filtro casa por sigla e por nome, sem acento — "para" precisa encontrar
 * Pará, e quem digita "PA" também.
 */
export function StatePicker({ selected }: { selected: string | null }) {
  const [filter, setFilter] = useState('');
  const [value, setValue] = useState(selected ?? '');

  const normalized = filter
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

  const visible = normalized
    ? ESTADOS.filter((estado) => {
        const nome = estado.nome
          .toLowerCase()
          .normalize('NFD')
          .replace(/[̀-ͯ]/g, '');
        return nome.includes(normalized) || estado.uf.toLowerCase().includes(normalized);
      })
    : ESTADOS;

  const chosen = ESTADOS.find((estado) => estado.uf === value);

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-semibold text-ink-2">Estado</span>

      <input
        type="text"
        value={filter}
        onChange={(event) => setFilter(event.target.value)}
        placeholder={chosen ? `${chosen.uf} — ${chosen.nome}` : 'Filtrar estado…'}
        aria-label="Filtrar estado"
        className="w-full rounded-sm border border-line bg-page px-3 py-2 text-sm"
        style={{ borderWidth: 'var(--t-border-width)' }}
      />

      <ul className="max-h-52 overflow-y-auto rounded-sm border border-line-subtle">
        <li className="border-b border-line-subtle">
          <Option label="Não informado" uf="" checked={value === ''} onSelect={setValue} />
        </li>
        {visible.map((estado) => (
          <li key={estado.uf} className="border-b border-line-subtle last:border-b-0">
            <Option
              label={`${estado.uf} — ${estado.nome}`}
              uf={estado.uf}
              checked={value === estado.uf}
              onSelect={setValue}
            />
          </li>
        ))}
        {visible.length === 0 && (
          <li className="px-3 py-3 text-sm text-ink-muted">Nenhum estado com esse termo.</li>
        )}
      </ul>

      <p className="text-xs text-ink-muted">
        {chosen ? `Selecionado: ${chosen.nome}.` : 'Sem estado, a cidade também não é gravada.'}
      </p>
    </div>
  );
}

function Option({
  label,
  uf,
  checked,
  onSelect,
}: {
  label: string;
  uf: string;
  checked: boolean;
  onSelect: (value: string) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-surface-2-hover">
      <input
        type="radio"
        name="locationState"
        value={uf}
        checked={checked}
        onChange={() => onSelect(uf)}
        className="size-4 accent-[var(--t-action-primary-bg)]"
      />
      {label}
    </label>
  );
}
