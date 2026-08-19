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
    sm: 'h-9 text-sm pl-9',
    md: 'h-11 text-base pl-11',
    lg: 'h-14 text-lg pl-14',
  }[size];

  const iconPosition = { sm: 'left-3 size-4', md: 'left-4 size-5', lg: 'left-5 size-6' }[size];

  const btnSize = {
    sm: 'px-3 py-1 text-xs',
    md: 'px-4 py-1.5 text-sm',
    lg: 'px-5 py-2 text-sm',
  }[size];

  const kbdSize = {
    sm: 'px-1.5 py-0.5 text-[10px]',
    md: 'px-2 py-0.5 text-[11px]',
    lg: 'px-2.5 py-1 text-xs',
  }[size];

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
        ref={inputRef}
        id={`busca-${size}`}
        name="q"
        type="search"
        autoFocus={autoFocus}
        value={term}
        onChange={(event) => setTerm(event.target.value)}
        placeholder={placeholder}
        className={`w-full rounded-pill border border-line bg-raised text-ink placeholder:text-ink-muted transition-all duration-300 hover:shadow-raised hover:border-link focus:border-link focus:bg-page focus:shadow-[0_0_0_4px_var(--color-brand-soft)] outline-none pr-[140px] sm:pr-[160px] ${dimensions}`}
        style={{ borderWidth: 'var(--t-border-width)' }}
      />
      {/* Atalho ⌘K e botão de submit */}
      <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
        <kbd className={`hidden sm:inline-flex items-center rounded-md bg-surface-2 border border-line-subtle font-mono font-semibold text-ink-muted select-none ${kbdSize}`}>
          ⌘K
        </kbd>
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

