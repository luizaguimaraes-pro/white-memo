// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useUrlPagination } from '../use-url-pagination';

let mockSearchParams = new URLSearchParams();
const mockReplace = vi.fn((url: string) => {
  const query = url.includes('?') ? url.split('?')[1] : '';
  mockSearchParams = new URLSearchParams(query);
});

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: vi.fn(),
  }),
  usePathname: () => '/admin/itens/item-123',
  useSearchParams: () => mockSearchParams,
}));

describe('useUrlPagination Hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchParams = new URLSearchParams();
  });

  it('inicializa com valores padrão quando a URL não possui parâmetros', () => {
    const { result } = renderHook(() =>
      useUrlPagination({
        defaultPage: 1,
        defaultPageSize: 12,
        defaultViewMode: 'grid',
      })
    );

    expect(result.current.page).toBe(1);
    expect(result.current.pageSize).toBe(12);
    expect(result.current.viewMode).toBe('grid');
    expect(result.current.search).toBe('');
  });

  it('inicializa a partir dos parâmetros da URL (searchParams)', () => {
    mockSearchParams = new URLSearchParams('pagina=3&itens=24&modo=lista&busca=memorias');

    const { result } = renderHook(() =>
      useUrlPagination({
        defaultPage: 1,
        defaultPageSize: 12,
        defaultViewMode: 'grid',
      })
    );

    expect(result.current.page).toBe(3);
    expect(result.current.pageSize).toBe(24);
    expect(result.current.viewMode).toBe('list');
    expect(result.current.search).toBe('memorias');
  });

  it('aceita aliases comuns na URL como page, pageSize e view', () => {
    mockSearchParams = new URLSearchParams('page=2&pageSize=48&view=list&q=foto');

    const { result } = renderHook(() =>
      useUrlPagination({
        defaultPage: 1,
        defaultPageSize: 12,
        defaultViewMode: 'grid',
      })
    );

    expect(result.current.page).toBe(2);
    expect(result.current.pageSize).toBe(48);
    expect(result.current.viewMode).toBe('list');
    expect(result.current.search).toBe('foto');
  });

  it('atualiza a URL sem rolar a página (scroll: false) ao mudar de página', () => {
    const { result } = renderHook(() =>
      useUrlPagination({
        defaultPage: 1,
        defaultPageSize: 12,
      })
    );

    act(() => {
      result.current.setPage(4);
    });

    expect(result.current.page).toBe(4);
    expect(mockReplace).toHaveBeenCalledWith('/admin/itens/item-123?pagina=4', { scroll: false });
  });

  it('omite parâmetros padrão da URL para mantê-la limpa ao voltar à página 1', () => {
    mockSearchParams = new URLSearchParams('pagina=4');

    const { result } = renderHook(() =>
      useUrlPagination({
        defaultPage: 1,
        defaultPageSize: 12,
      })
    );

    act(() => {
      result.current.setPage(1);
    });

    expect(result.current.page).toBe(1);
    expect(mockReplace).toHaveBeenCalledWith('/admin/itens/item-123', { scroll: false });
  });

  it('reinicia para página 1 ao alterar o tamanho de página e atualiza a URL', () => {
    mockSearchParams = new URLSearchParams('pagina=3');

    const { result } = renderHook(() =>
      useUrlPagination({
        defaultPage: 1,
        defaultPageSize: 12,
      })
    );

    act(() => {
      result.current.setPageSize(24);
    });

    expect(result.current.page).toBe(1);
    expect(result.current.pageSize).toBe(24);
    expect(mockReplace).toHaveBeenCalledWith('/admin/itens/item-123?itens=24', { scroll: false });
  });

  it('suporta prefixo customizado de parâmetros na URL', () => {
    mockSearchParams = new URLSearchParams('midiaPagina=2&midiaItens=48&midiaModo=lista');

    const { result } = renderHook(() =>
      useUrlPagination({
        paramPrefix: 'midia',
        defaultPageSize: 12,
      })
    );

    expect(result.current.page).toBe(2);
    expect(result.current.pageSize).toBe(48);
    expect(result.current.viewMode).toBe('list');

    act(() => {
      result.current.setPage(5);
    });

    expect(mockReplace).toHaveBeenCalledWith(
      '/admin/itens/item-123?midiaPagina=5&midiaItens=48&midiaModo=lista',
      { scroll: false }
    );
  });

  it('sanitiza valores inválidos de página na URL para o default', () => {
    mockSearchParams = new URLSearchParams('pagina=-10');

    const { result } = renderHook(() =>
      useUrlPagination({
        defaultPage: 1,
      })
    );

    expect(result.current.page).toBe(1);
  });

  it('atualiza a busca imediatamente no estado e na URL com debounce', () => {
    vi.useFakeTimers();

    const { result } = renderHook(() =>
      useUrlPagination({
        defaultPage: 1,
        defaultPageSize: 12,
      })
    );

    act(() => {
      result.current.setSearch('palacio');
    });

    expect(result.current.search).toBe('palacio');
    expect(mockReplace).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(250);
    });

    expect(mockReplace).toHaveBeenCalledWith('/admin/itens/item-123?busca=palacio', { scroll: false });

    vi.useRealTimers();
  });

  it('faz clamp automático quando a página atual excede o totalPages', () => {
    mockSearchParams = new URLSearchParams('pagina=10');

    const { result } = renderHook(() =>
      useUrlPagination({
        defaultPage: 1,
        defaultPageSize: 12,
        totalItems: 40, // 40 / 12 = 4 páginas no máximo
      })
    );

    expect(result.current.page).toBe(4);
    expect(mockReplace).toHaveBeenCalledWith('/admin/itens/item-123?pagina=4', { scroll: false });
  });
});
