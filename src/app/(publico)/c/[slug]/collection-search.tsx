'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useState, useEffect, useRef, useTransition, useCallback } from 'react';
import { HiMagnifyingGlass, HiXMark } from 'react-icons/hi2';
import { LuLoaderCircle } from 'react-icons/lu';
import { cn } from '@/lib/utils';

export interface CollectionSearchInputProps {
  readonly defaultValue?: string;
  readonly placeholder?: string;
  readonly className?: string;
}

export function CollectionSearchInput({
  defaultValue = '',
  placeholder = 'Buscar nesta coleção…',
  className,
}: CollectionSearchInputProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(defaultValue);
  const [isPending, startTransition] = useTransition();
  const isTypingRef = useRef(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!isTypingRef.current) {
      setQuery(defaultValue);
    }
  }, [defaultValue]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const applySearch = useCallback(
    (newQuery: string) => {
      const nextParams = new URLSearchParams(searchParams ? searchParams.toString() : '');
      const trimmed = newQuery.trim();
      if (trimmed) {
        nextParams.set('q', trimmed);
      } else {
        nextParams.delete('q');
      }
      nextParams.delete('pagina');
      const qs = nextParams.toString();
      const targetUrl = qs ? `${pathname}?${qs}` : pathname;
      startTransition(() => {
        router.replace(targetUrl, { scroll: false });
      });
    },
    [pathname, router, searchParams]
  );

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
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
  }

  function handleSubmit(e: React.SyntheticEvent) {
    e.preventDefault();
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    isTypingRef.current = false;
    applySearch(query);
  }

  function handleClear() {
    isTypingRef.current = false;
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    setQuery('');
    applySearch('');
  }

  return (
    <form onSubmit={handleSubmit} role="search" className={cn('relative w-full min-w-0 max-w-full sm:max-w-md', className)}>
      {isPending ? (
        <LuLoaderCircle
          size={18}
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 animate-spin text-action"
        />
      ) : (
        <HiMagnifyingGlass
          size={18}
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted"
        />
      )}
      <input
        type="search"
        value={query}
        onChange={handleChange}
        placeholder={placeholder}
        aria-label={placeholder}
        autoComplete="off"
        className="h-10 w-full rounded-pill border border-line bg-raised pl-10 pr-9 text-sm text-ink placeholder:text-ink-muted transition-all hover:border-link focus:border-link focus:bg-page focus:shadow-[0_0_0_3px_var(--color-brand-soft)] outline-none [&::-webkit-search-cancel-button]:hidden"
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
