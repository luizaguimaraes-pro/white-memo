import { useEffect, useState } from 'react';
import {
  LuSearch as Search,
  LuX as X,
  LuLayers as Layers,
  LuArrowUp as ArrowUp,
  LuArrowDown as ArrowDown,
  LuTrash2 as Trash2,
  LuFolderArchive as FolderArchive,
  LuPlus as Plus,
  LuCheck as Check,
  LuFolderTree as FolderTree,
} from 'react-icons/lu';
import { getCollectionsBySlugs, searchCollections, searchGroups } from '../actions';

/**
 * Escolha de coleção e de grupo por busca com visualização estruturada.
 */

interface FoundCollection {
  id: string;
  slug: string;
  label: string;
  coverUrl?: string | null;
}

interface FoundGroup {
  id: string;
  slug: string;
  label: string;
}

function useSearchCollections(term: string) {
  const [results, setResults] = useState<FoundCollection[]>([]);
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
        const found = (await searchCollections(query)).map((c) => ({
          id: c.id,
          slug: c.slug,
          label: c.title,
          coverUrl: c.coverUrl,
        }));
        if (live) setResults(found);
      } catch {
        if (live) setResults([]);
      } finally {
        if (live) setLoading(false);
      }
    }, 300);

    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [term]);

  return { results, loading };
}

function useSearchGroups(term: string) {
  const [results, setResults] = useState<FoundGroup[]>([]);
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
        const found = (await searchGroups(query)).map((g) => ({
          id: g.id,
          slug: g.slug,
          label: g.name,
        }));
        if (live) setResults(found);
      } catch {
        if (live) setResults([]);
      } finally {
        if (live) setLoading(false);
      }
    }, 300);

    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [term]);

  return { results, loading };
}

const BOX = 'rounded-xl border border-line bg-surface p-4 shadow-xs space-y-3';
const SMALL_INPUT =
  'flex w-full rounded-lg border border-line bg-surface-2 py-2 pr-8 pl-8 text-xs text-ink placeholder:text-ink-muted/60 transition-all focus:border-action focus:bg-surface focus:ring-2 focus:ring-action/20 focus:outline-none hover:border-line-strong';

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
      <Search size={14} className="absolute top-2.5 left-2.5 text-ink-muted" />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          className="absolute top-2.5 right-2.5 text-ink-muted hover:text-ink"
        >
          <X size={13} />
        </button>
      )}
    </div>
  );
}

/** Lista de coleções fixadas numa seção com cards organizados, reordenação e capa. */
export function CollectionsPicker({
  slugs,
  onChange,
}: {
  slugs: string[];
  onChange: (slugs: string[] | undefined) => void;
}) {
  const [term, setTerm] = useState('');
  const { results, loading } = useSearchCollections(term);
  const [metaCache, setMetaCache] = useState<Record<string, { title: string; coverUrl?: string | null }>>({});

  // Resolve os metadados (título e capa) para os slugs selecionados
  useEffect(() => {
    if (!slugs || slugs.length === 0) return;
    const missingSlugs = slugs.filter((s) => !metaCache[s]);
    if (missingSlugs.length === 0) return;

    let active = true;
    getCollectionsBySlugs(missingSlugs)
      .then((items) => {
        if (!active) return;
        const newMap: Record<string, { title: string; coverUrl?: string | null }> = {};
        for (const item of items) {
          newMap[item.slug] = { title: item.title, coverUrl: item.coverUrl };
        }
        setMetaCache((prev) => ({ ...prev, ...newMap }));
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [slugs, metaCache]);

  const handleMove = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= slugs.length) return;
    const next = [...slugs];
    const temp = next[index];
    next[index] = next[targetIndex];
    next[targetIndex] = temp;
    onChange(next);
  };

  const handleRemove = (slugToRemove: string) => {
    const next = slugs.filter((s) => s !== slugToRemove);
    onChange(next.length ? next : undefined);
  };

  const handleAdd = (found: FoundCollection) => {
    if (slugs.includes(found.slug)) return;
    setMetaCache((prev) => ({
      ...prev,
      [found.slug]: { title: found.label, coverUrl: found.coverUrl },
    }));
    onChange([...slugs, found.slug]);
    setTerm('');
  };

  return (
    <div className={BOX}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Layers size={15} className="text-action" />
          <label className="text-xs font-bold text-ink">Coleções Fixadas</label>
        </div>
        <span className="rounded-pill bg-surface-2 px-2 py-0.5 text-[11px] font-semibold text-ink-2">
          {slugs.length > 0 ? `${slugs.length} selecionada(s)` : 'Destaques automáticos'}
        </span>
      </div>

      {/* Lista ordenada de coleções */}
      {slugs.length > 0 ? (
        <div className="space-y-2">
          <ul className="space-y-1.5">
            {slugs.map((slug, index) => {
              const meta = metaCache[slug];
              const title = meta?.title || slug;
              const cover = meta?.coverUrl;

              return (
                <li
                  key={slug}
                  className="group flex items-center justify-between gap-2.5 rounded-lg border border-line bg-surface-2/60 p-2 transition-all hover:border-line-strong hover:bg-surface"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-line-subtle text-[10px] font-bold text-ink-2">
                      {index + 1}
                    </span>

                    {/* Capa / Ícone */}
                    <div className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded bg-surface border border-line-subtle">
                      {cover ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={cover} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <FolderArchive size={14} className="text-ink-muted" />
                      )}
                    </div>

                    {/* Textos */}
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-ink">{title}</p>
                      <p className="truncate text-[10px] text-ink-muted">/c/{slug}</p>
                    </div>
                  </div>

                  {/* Ações de Reordenação e Remoção */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleMove(index, 'up')}
                      disabled={index === 0}
                      className="rounded p-1 text-ink-muted hover:bg-line-subtle hover:text-ink disabled:opacity-30 disabled:pointer-events-none transition-colors"
                      title="Mover para cima"
                      aria-label="Mover para cima"
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(index, 'down')}
                      disabled={index === slugs.length - 1}
                      className="rounded p-1 text-ink-muted hover:bg-line-subtle hover:text-ink disabled:opacity-30 disabled:pointer-events-none transition-colors"
                      title="Mover para baixo"
                      aria-label="Mover para baixo"
                    >
                      <ArrowDown size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(slug)}
                      className="rounded p-1 text-ink-muted hover:bg-danger-surface hover:text-danger-ink transition-colors"
                      title={`Remover ${title}`}
                      aria-label={`Remover ${title}`}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-line p-3 text-center">
          <p className="text-[11px] text-ink-2">Nenhuma coleção fixada manualmente.</p>
          <p className="text-[10px] text-ink-muted mt-0.5">
            A seção exibirá as coleções marcadas com o selo de Destaque.
          </p>
        </div>
      )}

      {/* Campo de Busca para Fixar */}
      <div className="space-y-1.5 pt-1">
        <label className="block text-[11px] font-medium text-ink-2">Adicionar coleção à lista</label>
        <SearchBox placeholder="Informe o nome da coleção para buscar" value={term} onChange={setTerm} />

        {loading && <p className="text-[11px] text-ink-muted animate-pulse">Buscando coleções…</p>}

        {!loading && results.length > 0 && (
          <ul className="mt-2 max-h-48 divide-y divide-line-subtle overflow-y-auto rounded-lg border border-line bg-surface shadow-md">
            {results.map((found) => {
              const isAdded = slugs.includes(found.slug);

              return (
                <li
                  key={found.id}
                  className="flex items-center justify-between gap-2 p-2 text-xs transition-colors hover:bg-surface-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="relative flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded bg-surface-2 border border-line-subtle">
                      {found.coverUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={found.coverUrl} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <FolderArchive size={13} className="text-ink-muted" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-ink">{found.label}</p>
                      <p className="truncate text-[10px] text-ink-muted">/c/{found.slug}</p>
                    </div>
                  </div>

                  {isAdded ? (
                    <span className="inline-flex items-center gap-1 rounded bg-line-subtle px-2 py-0.5 text-[10px] font-semibold text-ink-muted">
                      <Check size={11} /> Fixada
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleAdd(found)}
                      className="inline-flex items-center gap-1 rounded-md bg-action px-2 py-1 text-[11px] font-semibold text-action-contrast shadow-xs hover:bg-action-hover transition-colors"
                    >
                      <Plus size={12} /> Fixar
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

/** Grupo único que alimenta a seção com visualização aprimorada. */
export function GroupPicker({
  slug,
  onChange,
}: {
  slug: string;
  onChange: (slug: string) => void;
}) {
  const [term, setTerm] = useState('');
  const { results, loading } = useSearchGroups(term);

  return (
    <div className={BOX}>
      <div className="flex items-center gap-2">
        <FolderTree size={15} className="text-action" />
        <label className="text-xs font-bold text-ink">Grupo de Origem</label>
      </div>

      {slug ? (
        <div className="flex items-center justify-between rounded-lg border border-line bg-surface-2/60 p-2.5">
          <div>
            <p className="text-[10px] uppercase font-semibold text-ink-muted">Grupo Selecionado</p>
            <code className="text-xs font-bold text-action">/g/{slug}</code>
          </div>
          <button
            type="button"
            onClick={() => onChange('')}
            className="rounded p-1 text-ink-muted hover:bg-danger-surface hover:text-danger-ink transition-colors"
            title="Desvincular grupo"
            aria-label="Desvincular grupo"
          >
            <Trash2 size={13} />
          </button>
        </div>
      ) : (
        <p className="rounded-lg border border-danger-line bg-danger-surface/40 p-2 text-[11px] text-danger-ink">
          Nenhum grupo escolhido — a seção não será exibida publicamente.
        </p>
      )}

      <div className="space-y-1.5 pt-1">
        <label className="block text-[11px] font-medium text-ink-2">Buscar grupo</label>
        <SearchBox placeholder="Informe o nome do grupo para buscar" value={term} onChange={setTerm} />

        {loading && <p className="text-[11px] text-ink-muted animate-pulse">Buscando grupos…</p>}

        {!loading && results.length > 0 && (
          <ul className="mt-2 max-h-40 divide-y divide-line-subtle overflow-y-auto rounded-lg border border-line bg-surface shadow-md">
            {results.map((found) => {
              const isSelected = found.slug === slug;

              return (
                <li key={found.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(found.slug);
                      setTerm('');
                    }}
                    className={`flex w-full items-center justify-between p-2 text-left text-xs transition-colors hover:bg-surface-2 ${
                      isSelected ? 'bg-action-subtle font-semibold text-action' : 'text-ink'
                    }`}
                  >
                    <span className="truncate pr-2">{found.label}</span>
                    <code className="shrink-0 text-[10px] text-ink-muted">/g/{found.slug}</code>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
