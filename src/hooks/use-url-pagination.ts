'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';

export enum PaginationViewMode {
  GRID = 'grid',
  LIST = 'list',
}

export interface UseUrlPaginationOptions {
  readonly defaultPage?: number;
  readonly defaultPageSize?: number | 'all';
  readonly defaultViewMode?: PaginationViewMode | 'grid' | 'list';
  readonly pageSizeOptions?: readonly (number | 'all')[];
  /**
   * Prefixo opcional para os parâmetros de query na URL.
   * Exemplo: 'midia' gerará 'midiaPagina', 'midiaItens', 'midiaModo', 'midiaBusca'.
   * Se omitido ou vazio, utilizará os nomes semânticos canônicos 'pagina', 'itens', 'modo', 'busca'.
   */
  readonly paramPrefix?: string;
  readonly totalItems?: number;
}

export interface UseUrlPaginationReturn {
  readonly page: number;
  readonly pageSize: number | 'all';
  readonly viewMode: PaginationViewMode;
  readonly search: string;
  readonly setPage: (page: number) => void;
  readonly setPageSize: (size: number | 'all') => void;
  readonly setViewMode: (mode: PaginationViewMode | 'grid' | 'list') => void;
  readonly setSearch: (query: string) => void;
  readonly resetFilters: () => void;
}

function getParamKey(prefix: string | undefined, key: 'page' | 'size' | 'mode' | 'search'): string {
  if (!prefix) {
    switch (key) {
      case 'page':
        return 'pagina';
      case 'size':
        return 'itens';
      case 'mode':
        return 'modo';
      case 'search':
        return 'busca';
    }
  }

  switch (key) {
    case 'page':
      return `${prefix}Pagina`;
    case 'size':
      return `${prefix}Itens`;
    case 'mode':
      return `${prefix}Modo`;
    case 'search':
      return `${prefix}Busca`;
  }
}

function useOptionalRouter(): ReturnType<typeof useRouter> | null {
  try {
    return useRouter();
  } catch {
    return null;
  }
}

function useOptionalPathname(): string {
  try {
    return usePathname() ?? '';
  } catch {
    return '';
  }
}

function useOptionalSearchParams(): ReturnType<typeof useSearchParams> | null {
  try {
    return useSearchParams();
  } catch {
    return null;
  }
}

function useSafeNavigation() {
  const router = useOptionalRouter();
  const pathname = useOptionalPathname();
  const searchParams = useOptionalSearchParams();

  return { router, pathname, searchParams };
}

export function useUrlPagination({
  defaultPage = 1,
  defaultPageSize = 12,
  defaultViewMode = PaginationViewMode.GRID,
  pageSizeOptions = [12, 24, 48, 'all'],
  paramPrefix = '',
  totalItems,
}: UseUrlPaginationOptions = {}): UseUrlPaginationReturn {
  const { router, pathname, searchParams } = useSafeNavigation();

  const pageKey = getParamKey(paramPrefix, 'page');
  const sizeKey = getParamKey(paramPrefix, 'size');
  const modeKey = getParamKey(paramPrefix, 'mode');
  const searchKey = getParamKey(paramPrefix, 'search');

  // Parser seguro para a página
  const parsePage = useCallback(
    (raw: string | null | undefined): number => {
      if (!raw) return defaultPage;
      const parsed = parseInt(raw, 10);
      if (Number.isNaN(parsed) || parsed < 1) return defaultPage;
      return parsed;
    },
    [defaultPage]
  );

  // Parser seguro para a quantidade por página
  const parseSize = useCallback(
    (raw: string | null | undefined): number | 'all' => {
      if (!raw) return defaultPageSize;
      if (raw.toLowerCase() === 'all' || raw.toLowerCase() === 'todos') {
        return 'all';
      }
      const parsed = parseInt(raw, 10);
      if (Number.isNaN(parsed)) return defaultPageSize;
      const isValidOption = pageSizeOptions.includes(parsed);
      return isValidOption ? parsed : defaultPageSize;
    },
    [defaultPageSize, pageSizeOptions]
  );

  // Parser seguro para o modo de exibição
  const parseMode = useCallback(
    (raw: string | null | undefined): PaginationViewMode => {
      const fallback =
        defaultViewMode === PaginationViewMode.LIST
          ? PaginationViewMode.LIST
          : PaginationViewMode.GRID;
      if (!raw) return fallback;
      const normalized = raw.toLowerCase();
      if (normalized === 'list' || normalized === 'lista') return PaginationViewMode.LIST;
      if (normalized === 'grid' || normalized === 'grade') return PaginationViewMode.GRID;
      return fallback;
    },
    [defaultViewMode]
  );

  // Parser seguro para a busca
  const parseSearch = useCallback((raw: string | null | undefined): string => {
    return raw ? raw.trim() : '';
  }, []);

  // Leitura inicial a partir dos searchParams com aliases inclusos
  const initialPage = parsePage(
    searchParams?.get(pageKey) ??
      (paramPrefix ? searchParams?.get(`${paramPrefix}Page`) : null) ??
      searchParams?.get('page') ??
      searchParams?.get('p')
  );
  const initialSize = parseSize(
    searchParams?.get(sizeKey) ??
      (paramPrefix ? searchParams?.get(`${paramPrefix}PageSize`) : null) ??
      searchParams?.get('pageSize') ??
      searchParams?.get('limit')
  );
  const initialMode = parseMode(
    searchParams?.get(modeKey) ??
      (paramPrefix ? searchParams?.get(`${paramPrefix}View`) : null) ??
      searchParams?.get('view')
  );
  const initialSearch = parseSearch(
    searchParams?.get(searchKey) ??
      (paramPrefix ? searchParams?.get(`${paramPrefix}Q`) : null) ??
      searchParams?.get('q')
  );

  // Estados locais reativos
  const [page, setPageState] = useState<number>(initialPage);
  const [pageSize, setPageSizeState] = useState<number | 'all'>(initialSize);
  const [viewMode, setViewModeState] = useState<PaginationViewMode>(initialMode);
  const [search, setSearchState] = useState<string>(initialSearch);

  // Rastreia a última query de URL conhecida para evitar sobrescritas durante atualizações locais
  const lastKnownQueryRef = useRef<string>(searchParams?.toString() ?? '');

  // Timer para debounce na sincronização da busca com a URL
  const searchDebounceRef = useRef<NodeJS.Timeout | null>(null);

  // Helper central de atualização da URL (com omissão de padrões para URLs limpas)
  const updateUrl = useCallback(
    (updates: {
      readonly page?: number;
      readonly pageSize?: number | 'all';
      readonly viewMode?: PaginationViewMode | 'grid' | 'list';
      readonly search?: string;
    }) => {
      if (typeof window === 'undefined') return;

      const currentParams = searchParams ? new URLSearchParams(searchParams.toString()) : new URLSearchParams();

      // 1. Página
      const targetPage = updates.page !== undefined ? updates.page : page;
      if (targetPage > 1) {
        currentParams.set(pageKey, String(targetPage));
      } else {
        currentParams.delete(pageKey);
        currentParams.delete('page');
        currentParams.delete('p');
        if (paramPrefix) currentParams.delete(`${paramPrefix}Page`);
      }

      // 2. Tamanho de Página
      const targetSize = updates.pageSize !== undefined ? updates.pageSize : pageSize;
      if (targetSize !== defaultPageSize) {
        currentParams.set(sizeKey, String(targetSize));
      } else {
        currentParams.delete(sizeKey);
        currentParams.delete('pageSize');
        currentParams.delete('limit');
        if (paramPrefix) currentParams.delete(`${paramPrefix}PageSize`);
      }

      // 3. Modo de Visualização
      const targetMode = updates.viewMode !== undefined ? updates.viewMode : viewMode;
      const normalizedTarget =
        targetMode === PaginationViewMode.LIST
          ? PaginationViewMode.LIST
          : PaginationViewMode.GRID;
      const normalizedDefault =
        defaultViewMode === PaginationViewMode.LIST
          ? PaginationViewMode.LIST
          : PaginationViewMode.GRID;
      if (normalizedTarget !== normalizedDefault) {
        currentParams.set(modeKey, normalizedTarget === PaginationViewMode.LIST ? 'lista' : 'grade');
      } else {
        currentParams.delete(modeKey);
        currentParams.delete('view');
        if (paramPrefix) currentParams.delete(`${paramPrefix}View`);
      }

      // 4. Busca
      const targetSearch = updates.search !== undefined ? updates.search.trim() : search.trim();
      if (targetSearch.length > 0) {
        currentParams.set(searchKey, targetSearch);
      } else {
        currentParams.delete(searchKey);
        currentParams.delete('q');
        if (paramPrefix) currentParams.delete(`${paramPrefix}Q`);
      }

      const queryString = currentParams.toString();
      lastKnownQueryRef.current = queryString;

      const currentPath = pathname || window.location.pathname || '';
      const targetUrl = queryString ? `${currentPath}?${queryString}` : currentPath;

      if (router && typeof router.replace === 'function') {
        router.replace(targetUrl, { scroll: false });
      } else if (typeof window.history?.replaceState === 'function') {
        window.history.replaceState(null, '', targetUrl);
      }
    },
    [
      router,
      pathname,
      searchParams,
      page,
      pageSize,
      viewMode,
      search,
      pageKey,
      sizeKey,
      modeKey,
      searchKey,
      paramPrefix,
      defaultPageSize,
      defaultViewMode,
    ]
  );

  // Ações expostas
  const setPage = useCallback(
    (newPage: number) => {
      const sanitized = Math.max(1, newPage);
      setPageState(sanitized);
      updateUrl({ page: sanitized });
    },
    [updateUrl]
  );

  const setPageSize = useCallback(
    (newSize: number | 'all') => {
      setPageSizeState(newSize);
      // Ao mudar a quantidade por página, reinicia para a página 1 para evitar estados vazios
      setPageState(1);
      updateUrl({ pageSize: newSize, page: 1 });
    },
    [updateUrl]
  );

  const setViewMode = useCallback(
    (newMode: PaginationViewMode | 'grid' | 'list') => {
      const mode =
        newMode === PaginationViewMode.LIST
          ? PaginationViewMode.LIST
          : PaginationViewMode.GRID;
      setViewModeState(mode);
      updateUrl({ viewMode: mode });
    },
    [updateUrl]
  );

  const setSearch = useCallback(
    (newQuery: string) => {
      setSearchState(newQuery);
      setPageState(1);

      if (searchDebounceRef.current) {
        clearTimeout(searchDebounceRef.current);
      }

      searchDebounceRef.current = setTimeout(() => {
        updateUrl({ search: newQuery, page: 1 });
      }, 250);
    },
    [updateUrl]
  );

  const resetFilters = useCallback(() => {
    const fallbackMode =
      defaultViewMode === PaginationViewMode.LIST
        ? PaginationViewMode.LIST
        : PaginationViewMode.GRID;
    setPageState(defaultPage);
    setPageSizeState(defaultPageSize);
    setViewModeState(fallbackMode);
    setSearchState('');
    updateUrl({
      page: defaultPage,
      pageSize: defaultPageSize,
      viewMode: fallbackMode,
      search: '',
    });
  }, [defaultPage, defaultPageSize, defaultViewMode, updateUrl]);

  // Limpeza de timer de debounce no unmount
  useEffect(() => {
    return () => {
      if (searchDebounceRef.current) {
        clearTimeout(searchDebounceRef.current);
      }
    };
  }, []);

  // Sincronização Reversa: refletir alterações de URL causadas por Voltar/Avançar no histórico do navegador
  useEffect(() => {
    if (!searchParams) return;

    const currentQuery = searchParams.toString();
    // Se a query na URL for idêntica à que conhecemos, não sobrescreve o estado local
    if (currentQuery === lastKnownQueryRef.current) {
      return;
    }
    lastKnownQueryRef.current = currentQuery;

    const urlP = parsePage(
      searchParams.get(pageKey) ??
        (paramPrefix ? searchParams.get(`${paramPrefix}Page`) : null) ??
        searchParams.get('page') ??
        searchParams.get('p')
    );
    const urlS = parseSize(
      searchParams.get(sizeKey) ??
        (paramPrefix ? searchParams.get(`${paramPrefix}PageSize`) : null) ??
        searchParams.get('pageSize') ??
        searchParams.get('limit')
    );
    const urlM = parseMode(
      searchParams.get(modeKey) ??
        (paramPrefix ? searchParams.get(`${paramPrefix}View`) : null) ??
        searchParams.get('view')
    );
    const urlQ = parseSearch(
      searchParams.get(searchKey) ??
        (paramPrefix ? searchParams.get(`${paramPrefix}Q`) : null) ??
        searchParams.get('q')
    );

    setPageState(urlP);
    setPageSizeState(urlS);
    setViewModeState(urlM);
    setSearchState(urlQ);
  }, [
    searchParams,
    pageKey,
    sizeKey,
    modeKey,
    searchKey,
    paramPrefix,
    parsePage,
    parseSize,
    parseMode,
    parseSearch,
  ]);

  // Clamp automático se totalItems for conhecido e a página atual exceder o totalPages disponível
  const clampedMaxPages =
    totalItems !== undefined && totalItems > 0 && pageSize !== 'all'
      ? Math.max(1, Math.ceil(totalItems / pageSize))
      : null;

  if (clampedMaxPages !== null && page > clampedMaxPages) {
    setPageState(clampedMaxPages);
  }

  useEffect(() => {
    if (clampedMaxPages !== null && page > clampedMaxPages) {
      updateUrl({ page: clampedMaxPages });
    }
  }, [clampedMaxPages, page, updateUrl]);

  return {
    page,
    pageSize,
    viewMode,
    search,
    setPage,
    setPageSize,
    setViewMode,
    setSearch,
    resetFilters,
  };
}
