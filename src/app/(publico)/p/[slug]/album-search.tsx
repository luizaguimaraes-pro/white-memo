'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useState, useTransition, useEffect, useRef } from 'react';
import { HiMagnifyingGlass, HiXMark } from 'react-icons/hi2';

interface AlbumSearchInputProps {
  defaultValue?: string;
  placeholder?: string;
}

export function AlbumSearchInput({
  defaultValue = '',
  placeholder = 'Buscar nas legendas do álbum…',
}: AlbumSearchInputProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(defaultValue);
  const [prevDefaultValue, setPrevDefaultValue] = useState(defaultValue);
  const [isPending, startTransition] = useTransition();
  const isFirstRender = useRef(true);

  // Sincroniza com defaultValue caso a URL mude externamente (ex: botão voltar ou limpar)
  if (defaultValue !== prevDefaultValue) {
    setPrevDefaultValue(defaultValue);
    setQuery(defaultValue);
  }

  function executeSearch(searchTerm: string) {
    const nextParams = new URLSearchParams(searchParams.toString());
    const trimmed = searchTerm.trim();
    if (trimmed) {
      nextParams.set('buscaAlbum', trimmed);
    } else {
      nextParams.delete('buscaAlbum');
    }
    nextParams.delete('paginaAlbum');
    nextParams.delete('pagina');
    const qs = nextParams.toString();
    startTransition(() => {
      router.push(qs ? `${pathname}?${qs}#album` : `${pathname}#album`, { scroll: false });
    });
  }

  // Busca com debounce automático ao digitar
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const timer = setTimeout(() => {
      if (query !== defaultValue) {
        executeSearch(query);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [query]);

  function handleSubmit(e: React.SyntheticEvent) {
    e.preventDefault();
    executeSearch(query);
  }

  function handleClear() {
    setQuery('');
    executeSearch('');
  }

  return (
    <form onSubmit={handleSubmit} role="search" className="relative w-full min-w-0 max-w-full sm:max-w-md">
      <HiMagnifyingGlass
        size={18}
        aria-hidden="true"
        className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors ${
          isPending ? 'text-action animate-pulse' : 'text-ink-muted'
        }`}
      />
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-10 w-full rounded-pill border border-line bg-raised pl-10 pr-9 text-sm text-ink placeholder:text-ink-muted transition-all hover:border-link focus:border-link focus:bg-page focus:shadow-[0_0_0_3px_var(--color-brand-soft)] outline-none"
      />
      {query && (
        <button
          type="button"
          onClick={handleClear}
          title="Limpar busca"
          aria-label="Limpar busca"
          className="absolute right-2.5 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-pill text-ink-muted transition-colors hover:bg-sunken hover:text-ink cursor-pointer"
        >
          <HiXMark size={14} />
        </button>
      )}
    </form>
  );
}
