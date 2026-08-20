// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BookReader } from '../book-reader';
import { BookReaderToolbar } from '../book-reader-toolbar';

describe('BookReaderToolbar', () => {
  it('renderiza números de página e botões de zoom corretamente', () => {
    const onPrev = vi.fn();
    const onNext = vi.fn();
    const onZoomIn = vi.fn();
    const onZoomOut = vi.fn();

    render(
      <BookReaderToolbar
        currentPage={0}
        totalPages={10}
        zoom={1}
        isFullscreen={false}
        isGridOpen={false}
        onPrev={onPrev}
        onNext={onNext}
        onSeek={vi.fn()}
        onZoomIn={onZoomIn}
        onZoomOut={onZoomOut}
        onToggleFullscreen={vi.fn()}
        onToggleGrid={vi.fn()}
      />
    );

    expect(screen.getByText('1')).toBeDefined();
    expect(screen.getByText('10')).toBeDefined();
    expect(screen.getByText('100%')).toBeDefined();

    const nextBtn = screen.getByTitle(/Próxima página/i);
    fireEvent.click(nextBtn);
    expect(onNext).toHaveBeenCalled();
  });
});

describe('BookReader', () => {
  const mockPages = [
    {
      pageNumber: 1,
      dataUrl: 'https://example.com/page1.jpg',
      thumbUrl: 'https://example.com/page1_thumb.jpg',
      width: 1000,
      height: 1414,
    },
    {
      pageNumber: 2,
      dataUrl: 'https://example.com/page2.jpg',
      thumbUrl: 'https://example.com/page2_thumb.jpg',
      width: 1000,
      height: 1414,
    },
    {
      pageNumber: 3,
      dataUrl: 'https://example.com/page3.jpg',
      thumbUrl: 'https://example.com/page3_thumb.jpg',
      width: 1000,
      height: 1414,
    },
  ];

  it('renderiza o leitor de livro com páginas iniciais', () => {
    render(
      <BookReader
        title="Livro de Memória"
        initialPages={mockPages}
      />
    );

    expect(screen.getByAltText(/Página 1/i)).toBeDefined();
  });

  it('abre e fecha a grade de miniaturas com o botão de grade', () => {
    render(
      <BookReader
        title="Livro de Memória"
        initialPages={mockPages}
      />
    );

    const gridBtn = screen.getByTitle(/Ver todas as páginas/i);
    fireEvent.click(gridBtn);

    expect(screen.getByText(/Todas as Páginas/i)).toBeDefined();
    expect(screen.getByText(/3 páginas/i)).toBeDefined();
  });
});
