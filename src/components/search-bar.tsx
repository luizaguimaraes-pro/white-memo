'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useEffect, useRef } from 'react';

/**
 * Busca do acervo. Um único componente serve o cabeçalho, a home e a página de
 * resultados — muda a escala, não a semântica.
 *
 * Inclui botão de submit visível e badge de atalho ⌘K (Ctrl+K no Windows/Linux).
 */
export function SearchBar({
  placeholder = 'Informe o termo para buscar no acervo',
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
  const inputRef = useRef<HTMLInputElement>(null);

  // ── Atalho global ⌘K / Ctrl+K para focar a busca ──────────────────
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const dimensions = {
    sm: 'h-9 text-xs sm:text-sm pl-8.5 pr-20',
    md: 'h-10 sm:h-11 text-sm sm:text-base pl-10 pr-24',
    lg: 'h-11 sm:h-12 text-sm sm:text-base pl-10.5 sm:pl-11 pr-24 sm:pr-28',
  }[size];

  const iconPosition = {
    sm: 'left-2.5 size-4',
    md: 'left-3.5 size-4.5',
    lg: 'left-3.5 sm:left-4 size-5',
  }[size];

  const btnSize = {
    sm: 'px-2.5 sm:px-3 py-1 text-xs',
    md: 'px-3.5 sm:px-4 py-1.5 text-xs sm:text-sm',
    lg: 'px-4 sm:px-5 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold',
  }[size];

  function submit(event: React.SyntheticEvent) {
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
        ref={inputRef}
        id={`busca-${size}`}
        name="q"
        type="search"
        autoFocus={autoFocus}
        value={term}
        onChange={(event) => setTerm(event.target.value)}
        placeholder={placeholder}
        className={`w-full rounded-pill border border-line bg-raised text-ink placeholder:text-ink-muted transition-all duration-300 hover:shadow-raised hover:border-link focus:border-link focus:bg-page focus:shadow-[0_0_0_4px_var(--color-brand-soft)] outline-none [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden ${dimensions}`}
        style={{ borderWidth: 'var(--t-border-width)' }}
      />
      {/* Botão de submit */}
      <div className="absolute right-1.5 sm:right-2 top-1/2 -translate-y-1/2 flex items-center">
        <button
          type="submit"
          className={`rounded-pill bg-action font-bold text-on-action shadow-xs transition-all hover:bg-action-hover hover:shadow-sm active:scale-[0.97] cursor-pointer ${btnSize}`}
        >
          Buscar
        </button>
      </div>
    </form>
  );
}

