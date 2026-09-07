// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ClientPagination } from '../client-pagination';

describe('ClientPagination', () => {
  it('não renderiza nada se totalItems for 0', () => {
    const { container } = render(
      <ClientPagination
        currentPage={1}
        totalPages={0}
        totalItems={0}
        pageSize={12}
        onPageChange={vi.fn()}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renderiza o resumo da faixa e páginas corretamente', () => {
    render(
      <ClientPagination
        currentPage={2}
        totalPages={4}
        totalItems={40}
        pageSize={12}
        onPageChange={vi.fn()}
        itemLabelSingular="foto"
        itemLabelPlural="fotos"
      />
    );

    // Deve exibir Exibindo 13–24 de 40 fotos
    expect(screen.getByText(/13–24/i)).toBeInTheDocument();
    expect(screen.getByText('40')).toBeInTheDocument();
    expect(screen.getByText(/pág\. 2 de 4/i)).toBeInTheDocument();

    // Botões de página presentes
    expect(screen.getByRole('button', { name: /ir para a página 1/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /ir para a página 2/i })).toBeInTheDocument();
  });

  it('chama onPageChange ao clicar na página anterior e próxima', () => {
    const onPageChange = vi.fn();
    render(
      <ClientPagination
        currentPage={2}
        totalPages={3}
        totalItems={30}
        pageSize={10}
        onPageChange={onPageChange}
      />
    );

    const prevBtn = screen.getByRole('button', { name: /página anterior/i });
    fireEvent.click(prevBtn);
    expect(onPageChange).toHaveBeenCalledWith(1);

    const nextBtn = screen.getByRole('button', { name: /próxima página/i });
    fireEvent.click(nextBtn);
    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it('chama onPageSizeChange ao alternar a quantidade de itens por página', () => {
    const onPageSizeChange = vi.fn();
    render(
      <ClientPagination
        currentPage={1}
        totalPages={4}
        totalItems={40}
        pageSize={12}
        onPageChange={vi.fn()}
        onPageSizeChange={onPageSizeChange}
      />
    );

    const btn24 = screen.getByRole('button', { name: '24' });
    fireEvent.click(btn24);
    expect(onPageSizeChange).toHaveBeenCalledWith(24);

    const btnAll = screen.getByRole('button', { name: 'Todos' });
    fireEvent.click(btnAll);
    expect(onPageSizeChange).toHaveBeenCalledWith('all');
  });

  it('aplica classes responsivas de grid e flex para adaptação em todas as telas', () => {
    const { container } = render(
      <ClientPagination
        currentPage={2}
        totalPages={4}
        totalItems={40}
        pageSize={12}
        onPageChange={vi.fn()}
        onPageSizeChange={vi.fn()}
      />
    );

    const nav = container.querySelector('div[role="navigation"]');
    expect(nav).toBeInTheDocument();
    expect(nav?.className).toContain('grid');
    expect(nav?.className).toContain('sm:grid-cols-2');
    expect(nav?.className).toContain('lg:flex');
  });

  it('renderiza reticências em paginação com muitas páginas', () => {
    render(
      <ClientPagination
        currentPage={5}
        totalPages={10}
        totalItems={100}
        pageSize={10}
        onPageChange={vi.fn()}
      />
    );

    const ellipses = screen.getAllByText('…');
    expect(ellipses.length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /ir para a página 10/i })).toBeInTheDocument();
  });
});
