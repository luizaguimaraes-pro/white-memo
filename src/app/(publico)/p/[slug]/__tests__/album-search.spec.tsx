// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AlbumSearchInput } from '../album-search';

const mockPush = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: vi.fn(() => ({ push: mockPush, replace: vi.fn() })),
  usePathname: vi.fn(() => '/p/carlos-siqueira'),
  useSearchParams: vi.fn(() => new URLSearchParams()),
}));

describe('AlbumSearchInput', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renderiza o campo de busca com placeholder padrão', () => {
    render(<AlbumSearchInput />);
    const input = screen.getByRole('searchbox') as HTMLInputElement;
    expect(input).toBeDefined();
    expect(input.placeholder).toBe('Buscar nas legendas do álbum…');
    expect(input.value).toBe('');
  });

  it('renderiza com defaultValue quando fornecido', () => {
    render(<AlbumSearchInput defaultValue="congresso" />);
    const input = screen.getByRole('searchbox') as HTMLInputElement;
    expect(input.value).toBe('congresso');
    // Deve exibir o botão de limpar busca
    expect(screen.getByRole('button', { name: /Limpar busca/i })).toBeDefined();
  });

  it('submete o formulário e atualiza a URL com o termo de busca', () => {
    render(<AlbumSearchInput />);
    const input = screen.getByRole('searchbox') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'posse 2014' } });

    const form = screen.getByRole('search');
    fireEvent.submit(form);

    expect(mockPush).toHaveBeenCalledWith('/p/carlos-siqueira?buscaAlbum=posse+2014#album', { scroll: false });
  });

  it('limpa o campo e a URL ao clicar no botão limpar', () => {
    render(<AlbumSearchInput defaultValue="posse" />);
    const clearBtn = screen.getByRole('button', { name: /Limpar busca/i });
    fireEvent.click(clearBtn);

    const input = screen.getByRole('searchbox') as HTMLInputElement;
    expect(input.value).toBe('');
    expect(mockPush).toHaveBeenCalledWith('/p/carlos-siqueira#album', { scroll: false });
  });
});
