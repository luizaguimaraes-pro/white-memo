'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useState, useTransition } from 'react';
import { HiMagnifyingGlass, HiXMark } from 'react-icons/hi2';

export function CollectionSearchInput({
  defaultValue = '',
  placeholder = 'Buscar nesta coleção…',
}: {
  defaultValue?: string;
  placeholder?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(defaultValue);
  const [, startTransition] = useTransition();

  function handleSubmit(e: React.SyntheticEvent) {
    e.preventDefault();
    const nextParams = new URLSearchParams(searchParams.toString());
    const trimmed = query.trim();
    if (trimmed) {
      nextParams.set('q', trimmed);
    } else {
      nextParams.delete('q');
    }
    nextParams.delete('pagina');
    const qs = nextParams.toString();
    startTransition(() => {
      router.push(qs ? `${pathname}?${qs}` : pathname);
    });
  }

  function handleClear() {
    setQuery('');
    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.delete('q');
    nextParams.delete('pagina');
    const qs = nextParams.toString();
    startTransition(() => {
      router.push(qs ? `${pathname}?${qs}` : pathname);
    });
  }

  return (
    <form onSubmit={handleSubmit} role="search" className="relative w-full max-w-md">
      <HiMagnifyingGlass
        size={18}
        aria-hidden="true"
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted"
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
