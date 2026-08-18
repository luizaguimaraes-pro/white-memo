// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Pagination } from '../pagination';

describe('Pagination Component', () => {
  const buildHref = (page: number) => `/c/teste?pagina=${page}`;

  it('não renderiza nada quando há apenas 1 página', () => {
    const { container } = render(
      <Pagination page={1} pages={1} buildHref={buildHref} />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renderiza todos os botões quando total de páginas é pequeno (<= 7)', () => {
    render(<Pagination page={3} pages={5} buildHref={buildHref} />);

    expect(screen.getByRole('link', { name: 'Página 1' })).toBeDefined();
    expect(screen.getByRole('link', { name: 'Página 2' })).toBeDefined();
    expect(screen.getByRole('link', { name: 'Página 3' })).toBeDefined();
    expect(screen.getByRole('link', { name: 'Página 4' })).toBeDefined();
    expect(screen.getByRole('link', { name: 'Página 5' })).toBeDefined();

    const currentPage = screen.getByRole('link', { name: 'Página 3' });
    expect(currentPage.getAttribute('aria-current')).toBe('page');
  });

  it('renderiza reticências inteligentes para muitas páginas', () => {
    render(<Pagination page={15} pages={30} buildHref={buildHref} />);

    expect(screen.getByRole('link', { name: 'Página 1' })).toBeDefined();
    expect(screen.getByRole('link', { name: 'Página 13' })).toBeDefined();
    expect(screen.getByRole('link', { name: 'Página 15' })).toBeDefined();
    expect(screen.getByRole('link', { name: 'Página 17' })).toBeDefined();
    expect(screen.getByRole('link', { name: 'Página 30' })).toBeDefined();

    const ellipses = screen.getAllByText('…');
    expect(ellipses.length).toBe(2);
  });

  it('habilita e desabilita navegação anterior/próxima nos extremos', () => {
    // Na primeira página
    const { rerender } = render(
      <Pagination page={1} pages={10} buildHref={buildHref} />
    );
    expect(screen.queryByRole('link', { name: 'Página anterior' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Próxima página' })).toBeDefined();

    // Na última página
    rerender(<Pagination page={10} pages={10} buildHref={buildHref} />);
    expect(screen.getByRole('link', { name: 'Página anterior' })).toBeDefined();
    expect(screen.queryByRole('link', { name: 'Próxima página' })).toBeNull();
  });
});
