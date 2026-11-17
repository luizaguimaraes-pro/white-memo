'use client';

import { useSearchBarViewModel, type SearchBarSize } from './use-search-bar-view-model';

/**
 * Busca do acervo. Um único componente serve o cabeçalho, a home e a página de
 * resultados — muda a escala, não a semântica.
 *
 * Usa container flexível em pílula para que o botão de busca nunca sobreponha
 * o texto digitado nem o placeholder em telas estreitas ou escalas maiores.
 */
export function SearchBar({
  placeholder = 'Informe o termo para buscar no acervo',
  size = 'md',
  autoFocus = false,
}: {
  placeholder?: string;
  size?: SearchBarSize;
  autoFocus?: boolean;
}) {
  const { term, setTerm, inputRef, handleSubmit, tokens } = useSearchBarViewModel({ size });

  return (
    <form onSubmit={handleSubmit} role="search" className="w-full">
      <label htmlFor={`busca-${size}`} className="sr-only">
        Buscar no acervo
      </label>
      <div
        className={`flex w-full min-w-0 items-center gap-1.5 sm:gap-2 rounded-pill border border-line bg-raised transition-all duration-300 hover:shadow-raised hover:border-link focus-within:border-link focus-within:bg-page focus-within:shadow-[0_0_0_4px_var(--color-brand-soft)] ${tokens.containerHeightClass}`}
        style={{ borderWidth: 'var(--t-border-width)' }}
      >
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          className={`pointer-events-none shrink-0 text-ink-muted ${tokens.iconClass}`}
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
          className={`min-w-0 flex-1 truncate bg-transparent text-ink placeholder:text-ink-muted outline-none [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden ${tokens.inputClass}`}
        />
        <button
          type="submit"
          className={`shrink-0 rounded-pill bg-action text-on-action shadow-xs transition-all hover:bg-action-hover hover:shadow-sm active:scale-[0.97] cursor-pointer ${tokens.buttonClass}`}
        >
          Buscar
        </button>
      </div>
    </form>
  );
}
