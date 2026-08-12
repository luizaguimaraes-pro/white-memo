'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

/**
 * Busca do acervo. Um único componente serve o cabeçalho, a home e a página de
 * resultados — muda a escala, não a semântica.
 */
export function SearchBar({
  placeholder = 'Buscar no acervo…',
  size = 'md',
  autoFocus = false,
}: {
  placeholder?: string;
  size?: 'sm' | 'md' | 'lg';
  autoFocus?: boolean;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [term, setTerm] = useState(params.get('q') ?? '');

  const dimensions = {
    sm: 'h-9 text-sm pl-9 pr-3',
    md: 'h-11 text-base pl-11 pr-4',
    lg: 'h-14 text-lg pl-14 pr-5',
  }[size];

  const iconPosition = { sm: 'left-3 size-4', md: 'left-4 size-5', lg: 'left-5 size-6' }[size];

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const query = term.trim();
    router.push(query ? `/busca?q=${encodeURIComponent(query)}` : '/busca');
  }

  return (
    <form onSubmit={submit} role="search" className="relative w-full">
      <label htmlFor={`busca-${size}`} className="sr-only">
        Buscar no acervo
      </label>
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-ink-muted ${iconPosition}`}
      >
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" strokeLinecap="round" />
      </svg>
      <input
        id={`busca-${size}`}
        name="q"
        type="search"
        autoFocus={autoFocus}
        value={term}
        onChange={(event) => setTerm(event.target.value)}
        placeholder={placeholder}
        className={`w-full rounded-pill border border-line bg-raised text-ink placeholder:text-ink-muted transition-all duration-300 hover:shadow-raised hover:border-link focus:border-link focus:bg-page focus:shadow-[0_0_0_4px_var(--color-brand-soft)] outline-none ${dimensions}`}
        style={{ borderWidth: 'var(--t-border-width)' }}
      />
    </form>
  );
}
