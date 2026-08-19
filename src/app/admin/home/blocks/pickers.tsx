'use client';

import { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { searchCollections, searchGroups } from '../actions';

/**
 * Escolha de coleção e de grupo por busca, em vez de slug digitado.
 *
 * O slug à mão é o caminho curto para uma seção vazia: um erro de digitação
 * não dá erro nenhum — a consulta simplesmente não acha nada, a faixa some da
 * home e ninguém sabe por quê. Buscando, o valor gravado sempre existe.
 */

interface Found {
  id: string;
  slug: string;
  label: string;
}

/**
 * Busca com atraso e resposta fora de ordem descartada.
 *
 * Sem o descarte, digitar rápido faz a resposta de "as" chegar depois da de
 * "assem" e sobrescrever a lista com o resultado errado.
 */
function useSearch(kind: 'collection' | 'group', term: string) {
  const [results, setResults] = useState<Found[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const query = term.trim();
    let live = true;

    const timer = setTimeout(async () => {
      if (!query) {
        setResults([]);
        return;
      }
      setLoading(true);
      try {
        const found =
          kind === 'collection'
            ? (await searchCollections(query)).map((c) => ({ id: c.id, slug: c.slug, label: c.title }))
            : (await searchGroups(query)).map((g) => ({ id: g.id, slug: g.slug, label: g.name }));
        if (live) setResults(found);
      } catch {
        if (live) setResults([]);
      } finally {
        if (live) setLoading(false);
      }
    }, 400);

    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [kind, term]);

  return { results, loading };
}

const BOX = 'rounded-md border border-line-subtle bg-surface p-3';
const SMALL_INPUT =
  'flex w-full rounded-lg border border-line bg-surface py-1.5 pr-3 pl-8 text-xs text-ink placeholder:text-ink-muted/60 transition-all focus:border-action focus:ring-2 focus:ring-action/20 focus:outline-none hover:border-line-strong';

function SearchBox({
  placeholder,
  value,
  onChange,
}: {
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative">
      <input
        type="text"
        placeholder={placeholder}
        className={SMALL_INPUT}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <Search size={14} className="absolute top-2 left-2.5 text-ink-muted" />
    </div>
  );
}

/** Lista de coleções fixadas numa seção. */
export function CollectionsPicker({
  slugs,
  onChange,
}: {
  slugs: string[];
  onChange: (slugs: string[] | undefined) => void;
}) {
  const [term, setTerm] = useState('');
  const { results, loading } = useSearch('collection', term);

  return (
    <div className={BOX}>
      <label className="mb-2 block text-xs font-semibold text-ink-2">Coleções fixadas</label>

      {slugs.length > 0 ? (
        <ul className="mb-2 flex flex-wrap gap-1.5">
          {slugs.map((slug) => (
            <li
              key={slug}
              className="flex items-center gap-1 rounded-pill bg-surface-2 py-0.5 pr-1 pl-2 text-[11px]"
            >
              <span className="max-w-[10rem] truncate">{slug}</span>
              <button
                type="button"
                onClick={() => onChange(slugs.filter((s) => s !== slug) || undefined)}
                className="rounded-full p-0.5 text-ink-muted hover:text-danger-ink"
                aria-label={`Remover ${slug}`}
              >
                <X size={11} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-2 text-[10px] text-ink-muted">
          Nenhuma fixada — a seção usa as coleções marcadas como destaque.
        </p>
      )}

      <SearchBox placeholder="Buscar coleção…" value={term} onChange={setTerm} />

      {loading && <p className="mt-2 text-[10px] text-ink-muted">Buscando…</p>}

      {!loading && results.length > 0 && (
        <ul className="mt-2 flex max-h-40 flex-col gap-1 overflow-y-auto">
          {results.map((found) => (
            <li
              key={found.id}
              className="flex items-center justify-between rounded-sm p-1.5 text-xs hover:bg-surface-2"
            >
              <span className="truncate pr-2">{found.label}</span>
              {slugs.includes(found.slug) ? (
                <span className="rounded bg-line-subtle px-1 text-[10px] text-ink-muted">Fixada</span>
              ) : (
                <button
                  type="button"
                  onClick={() => onChange([...slugs, found.slug])}
                  className="text-[10px] font-semibold text-action hover:underline"
                >
                  + Fixar
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Grupo único que alimenta a seção. */
export function GroupPicker({
  slug,
  onChange,
}: {
  slug: string;
  onChange: (slug: string) => void;
}) {
  const [term, setTerm] = useState('');
  const { results, loading } = useSearch('group', term);

  return (
    <div className={BOX}>
      <label className="mb-2 block text-xs font-semibold text-ink-2">Grupo de origem</label>

      <p className="mb-2 text-[11px]">
        {slug ? (
          <code className="rounded-sm bg-surface-2 px-1.5 py-0.5">/g/{slug}</code>
        ) : (
          <span className="text-danger-ink">Nenhum grupo escolhido — a seção não vai aparecer.</span>
        )}
      </p>

      <SearchBox placeholder="Buscar grupo…" value={term} onChange={setTerm} />

      {loading && <p className="mt-2 text-[10px] text-ink-muted">Buscando…</p>}

      {!loading && results.length > 0 && (
        <ul className="mt-2 flex max-h-40 flex-col gap-1 overflow-y-auto">
          {results.map((found) => (
            <li key={found.id}>
              <button
                type="button"
                onClick={() => onChange(found.slug)}
                className={`flex w-full items-center justify-between rounded-sm p-1.5 text-left text-xs hover:bg-surface-2 ${
                  found.slug === slug ? 'font-semibold text-action' : ''
                }`}
              >
                <span className="truncate pr-2">{found.label}</span>
                <code className="shrink-0 text-[10px] text-ink-muted">/g/{found.slug}</code>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
