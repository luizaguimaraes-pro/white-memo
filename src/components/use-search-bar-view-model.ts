'use client';

import { useEffect, useRef, useState, type SyntheticEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

export type SearchBarSize = 'sm' | 'md' | 'lg';

interface SearchBarSizeTokens {
  readonly containerHeightClass: string;
  readonly iconClass: string;
  readonly inputClass: string;
  readonly buttonClass: string;
}

const SEARCH_BAR_SIZE_TOKENS: Record<SearchBarSize, SearchBarSizeTokens> = {
  sm: {
    containerHeightClass: 'h-9',
    iconClass: 'ml-3 size-4',
    inputClass: 'h-9 pl-2 pr-2 text-xs sm:text-sm',
    buttonClass: 'mr-1 px-2.5 sm:px-3 py-1 text-xs font-bold',
  },
  md: {
    containerHeightClass: 'h-10 sm:h-11',
    iconClass: 'ml-3 sm:ml-3.5 size-4 sm:size-4.5',
    inputClass: 'h-10 sm:h-11 pl-2 sm:pl-2.5 pr-2 text-xs sm:text-base',
    buttonClass: 'mr-1.5 px-3 sm:px-4 py-1 sm:py-1.5 text-xs sm:text-sm font-bold',
  },
  lg: {
    containerHeightClass: 'h-11 sm:h-12',
    iconClass: 'ml-3.5 sm:ml-4 size-4.5 sm:size-5',
    inputClass: 'h-11 sm:h-12 pl-2 sm:pl-2.5 pr-2 text-xs sm:text-base',
    buttonClass: 'mr-1.5 sm:mr-2 px-3.5 sm:px-5 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold',
  },
};

export interface UseSearchBarViewModelProps {
  readonly size: SearchBarSize;
}

/**
 * ViewModel da barra de busca pública.
 *
 * Centraliza sincronização com a URL (`?q=`), atalho global `⌘K / Ctrl+K`,
 * submissão limpa via roteador e tokens responsivos por escala.
 */
export function useSearchBarViewModel({ size }: UseSearchBarViewModelProps) {
  const router = useRouter();
  const params = useSearchParams();
  const [term, setTerm] = useState(params.get('q') ?? '');
  const inputRef = useRef<HTMLInputElement>(null);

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

  function handleSubmit(event: SyntheticEvent) {
    event.preventDefault();
    const query = term.trim();
    router.push(query ? `/busca?q=${encodeURIComponent(query)}` : '/busca');
  }

  return {
    term,
    setTerm,
    inputRef,
    handleSubmit,
    tokens: SEARCH_BAR_SIZE_TOKENS[size],
  };
}
