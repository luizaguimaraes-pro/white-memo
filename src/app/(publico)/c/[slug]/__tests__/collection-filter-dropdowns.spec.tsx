// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CollectionFilterDropdowns } from '../collection-filter-dropdowns';

describe('CollectionFilterDropdowns', () => {
  const mockTypeOptions = [
    { id: 'todos', label: 'Todos', count: 15, href: '/c/teste', active: true, icon: 'all' as const },
    { id: 'IMAGEM', label: 'Imagens', count: 10, href: '/c/teste?tipo=IMAGEM', active: false, icon: 'image' as const },
    { id: 'DOCUMENTO', label: 'Documentos', count: 5, href: '/c/teste?tipo=DOCUMENTO', active: false, icon: 'document' as const },
  ];

  const mockSortOptions = [
    { id: 'padrao', label: 'Ordem original', href: '/c/teste', active: true },
    { id: 'recentes', label: 'Mais recentes', href: '/c/teste?ordem=recentes', active: false },
    { id: 'titulo', label: 'Título (A–Z)', href: '/c/teste?ordem=titulo', active: false },
  ];

  it('renderiza os botões de tipo e ordem no estado padrão', () => {
    render(
      <CollectionFilterDropdowns
        typeLabel="Todos (15)"
        isTypeFiltered={false}
        typeOptions={mockTypeOptions}
        sortLabel="Ordem original"
        isSortFiltered={false}
        sortOptions={mockSortOptions}
      />
    );

    const typeButton = screen.getByRole('button', { name: /Filtrar tipo de mídia: Todos \(15\)/i });
    expect(typeButton).toBeDefined();

    const sortButton = screen.getByRole('button', { name: /Ordenar acervo: Ordem original/i });
    expect(sortButton).toBeDefined();

    expect(screen.queryByTitle(/Limpar todos os filtros/i)).toBeNull();
  });

  it('abre o dropdown de Tipo e exibe as opções', () => {
    render(
      <CollectionFilterDropdowns
        typeLabel="Todos (15)"
        isTypeFiltered={false}
        typeOptions={mockTypeOptions}
        sortLabel="Ordem original"
        isSortFiltered={false}
        sortOptions={mockSortOptions}
      />
    );

    const typeButton = screen.getByRole('button', { name: /Filtrar tipo de mídia/i });
    fireEvent.click(typeButton);

    expect(screen.getByText('Tipo de Mídia')).toBeDefined();
    expect(screen.getByRole('link', { name: /Imagens/i })).toBeDefined();
    expect(screen.getByRole('link', { name: /Documentos/i })).toBeDefined();
  });

  it('abre o dropdown de Ordem e exibe as opções de ordenação', () => {
    render(
      <CollectionFilterDropdowns
        typeLabel="Todos (15)"
        isTypeFiltered={false}
        typeOptions={mockTypeOptions}
        sortLabel="Ordem original"
        isSortFiltered={false}
        sortOptions={mockSortOptions}
      />
    );

    const sortButton = screen.getByRole('button', { name: /Ordenar acervo/i });
    fireEvent.click(sortButton);

    expect(screen.getByText('Ordenar Itens')).toBeDefined();
    expect(screen.getByRole('link', { name: /Mais recentes/i })).toBeDefined();
    expect(screen.getByRole('link', { name: /Título \(A–Z\)/i })).toBeDefined();
  });

  it('renderiza o botão limpar quando clearHref for fornecido', () => {
    render(
      <CollectionFilterDropdowns
        typeLabel="Imagens (10)"
        isTypeFiltered={true}
        typeOptions={mockTypeOptions}
        sortLabel="Mais recentes"
        isSortFiltered={true}
        sortOptions={mockSortOptions}
        clearHref="/c/teste"
      />
    );

    const clearBtn = screen.getByTitle(/Limpar todos os filtros da coleção/i);
    expect(clearBtn).toBeDefined();
    expect(clearBtn.getAttribute('href')).toBe('/c/teste');
  });
});
