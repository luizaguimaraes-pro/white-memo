'use client';

import { useState, useEffect, useRef, useTransition, useCallback } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { HiMagnifyingGlass, HiXMark } from 'react-icons/hi2';
import { LuLoaderCircle } from 'react-icons/lu';

/**
 * Filtro por texto das listagens da curadoria com busca dinâmica em tempo real (as-you-type).
 *
 * Atualiza os resultados conforme o usuário digita (com debounce de 200ms),
 * mantendo o termo na URL para sobrevivência ao recarregamento e compartilhamento,
 * sem perder o foco do campo e sem recarregar a tela inteira.
 *
 * `keep` preserva os outros parâmetros da URL.
 */
export function AdminSearch({
  placeholder,
  defaultValue = '',
  keep,
}: {
  placeholder: string;
  defaultValue: string;
  keep?: Record<string, string | undefined>;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [query, setQuery] = useState(defaultValue);
  const [isPending, startTransition] = useTransition();
  const isTypingRef = useRef(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Sincroniza se o valor default mudar externamente (ex: histórico / voltar / avançar)
  useEffect(() => {
    if (!isTypingRef.current) {
      setQuery(defaultValue);
    }
  }, [defaultValue]);

  const applySearch = useCallback(
    (newQuery: string) => {
      const params = new URLSearchParams(searchParams ? searchParams.toString() : '');

      // Preserva parâmetros adicionais
      if (keep) {
        Object.entries(keep).forEach(([key, val]) => {
          if (val) params.set(key, val);
          else params.delete(key);
        });
      }

      const trimmed = newQuery.trim();
      if (trimmed) {
        params.set('q', trimmed);
      } else {
        params.delete('q');
      }

      const qs = params.toString();
      const targetUrl = `${pathname}${qs ? `?${qs}` : ''}`;

      startTransition(() => {
        router.replace(targetUrl, { scroll: false });
      });
    },
    [pathname, router, searchParams, keep]
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    isTypingRef.current = true;
    setQuery(val);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      applySearch(val);
      isTypingRef.current = false;
    }, 200);
  };

  const handleClear = () => {
    isTypingRef.current = false;
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    setQuery('');
    applySearch('');
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    isTypingRef.current = false;
    applySearch(query);
  };

  return (
    <form onSubmit={handleSubmit} className="mt-8 flex flex-wrap items-center gap-3">
      {Object.entries(keep ?? {}).map(([name, value]) =>
        value ? <input key={name} type="hidden" name={name} value={value} /> : null
      )}

      <div className="relative w-full max-w-sm">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-ink-muted">
          {isPending ? (
            <LuLoaderCircle size={18} className="animate-spin text-action" />
          ) : (
            <HiMagnifyingGlass size={18} />
          )}
        </div>
        <input
          name="q"
          value={query}
          onChange={handleChange}
          onBlur={() => {
            isTypingRef.current = false;
          }}
          placeholder={placeholder}
          autoComplete="off"
          className="h-10 w-full rounded-pill border border-line bg-page py-2 pr-10 pl-10 text-sm transition-all focus:border-action focus:ring-2 focus:ring-action/20"
          style={{ borderWidth: 'var(--t-border-width)' }}
        />
        {query && (
          <button
            type="button"
            onClick={handleClear}
            title="Limpar pesquisa"
            className="absolute inset-y-0 right-0 flex items-center pr-3 text-ink-muted hover:text-ink transition-colors cursor-pointer"
          >
            <HiXMark size={18} />
          </button>
        )}
      </div>

      <button
        type="submit"
        className="h-10 rounded-pill border border-line bg-raised px-5 text-sm font-semibold text-ink-2 transition-all hover:bg-surface-2-hover hover:text-ink cursor-pointer"
      >
        Buscar
      </button>
    </form>
  );
}

/**
 * Legenda da contagem, avisando quando a lista foi cortada pelo limite.
 *
 * "12 coleções" e "as 100 mais recentes" são informações diferentes, e a
 * segunda é a que evita o curador concluir que um registro sumiu quando na
 * verdade ficou fora da página.
 */
export function ResultCount({
  shown,
  limit,
  term,
  singular,
  plural,
}: {
  shown: number;
  limit: number;
  term: string;
  singular: string;
  plural: string;
}) {
  if (shown === limit) {
    return (
      <p className="mt-1 text-sm font-medium text-ink-muted">
        Mostrando {limit} de muitos — use a busca para chegar ao que procura.
      </p>
    );
  }

  const noun = shown === 1 ? singular : plural;
  return (
    <p className="mt-1 text-sm font-medium text-ink-muted">
      {term ? `${shown} ${noun} para “${term}”` : `${shown} ${noun}`}
    </p>
  );
}
