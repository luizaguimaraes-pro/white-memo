// @vitest-environment jsdom
import { useState } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MediaType } from '@/generated/prisma';
import { ItemDetailLayout } from '../item-detail-layout';

function MockMediaViewer({
  viewMode,
  onViewModeChange,
}: {
  viewMode?: 'standard' | 'book';
  onViewModeChange?: (mode: 'standard' | 'book') => void;
}) {
  const [counter, setCounter] = useState(0);

  return (
    <div data-testid="mock-media-viewer">
      <span data-testid="view-mode">{viewMode}</span>
      <span data-testid="counter">{counter}</span>
      <button type="button" onClick={() => setCounter((c) => c + 1)}>
        Increment
      </button>
      <button
        type="button"
        onClick={() => onViewModeChange?.('book')}
      >
        Mudar para Livro
      </button>
      <button
        type="button"
        onClick={() => onViewModeChange?.('standard')}
      >
        Mudar para Padrão
      </button>
    </div>
  );
}

describe('ItemDetailLayout', () => {
  it('inicia no modo padrão e alterna para modo livro sem desmontar ou perder estado do filho', () => {
    const onViewModeChange = vi.fn();

    render(
      <ItemDetailLayout
        onViewModeChange={onViewModeChange}
        mediaSlot={<MockMediaViewer />}
        infoSlot={<div data-testid="info-slot">Informações do Item</div>}
      />
    );

    // Deve iniciar com viewMode standard
    expect(screen.getByTestId('view-mode').textContent).toBe('standard');
    expect(screen.getByTestId('counter').textContent).toBe('0');

    // Modifica estado interno do componente de mídia
    fireEvent.click(screen.getByText('Increment'));
    expect(screen.getByTestId('counter').textContent).toBe('1');

    // Alterna para modo livro
    fireEvent.click(screen.getByText('Mudar para Livro'));

    // O layout deve mudar para modo livro
    expect(screen.getByTestId('view-mode').textContent).toBe('book');
    expect(onViewModeChange).toHaveBeenCalledWith('book');

    // CRÍTICO: O estado do contador DEVE ser mantido (prova que o componente NÃO foi desmontado!)
    expect(screen.getByTestId('counter').textContent).toBe('1');

    // Alterna de volta para padrão
    fireEvent.click(screen.getByText('Mudar para Padrão'));
    expect(screen.getByTestId('view-mode').textContent).toBe('standard');
    expect(screen.getByTestId('counter').textContent).toBe('1');
  });

  it('respeita defaultMode="book" se informado', () => {
    render(
      <ItemDetailLayout
        defaultMode="book"
        mediaSlot={<MockMediaViewer />}
        infoSlot={<div>Informações</div>}
      />
    );

    expect(screen.getByTestId('view-mode').textContent).toBe('book');
  });

  it('fixa modo livro automaticamente quando mediaType for LIVRO', () => {
    render(
      <ItemDetailLayout
        mediaType={MediaType.LIVRO}
        mediaSlot={<MockMediaViewer />}
        infoSlot={<div>Informações</div>}
      />
    );

    expect(screen.getByTestId('view-mode').textContent).toBe('book');
  });

  it('não injeta viewMode quando mediaSlot for um elemento HTML DOM simples', () => {
    render(
      <ItemDetailLayout
        mediaSlot={<p data-testid="empty-media-slot">Nenhum arquivo</p>}
        infoSlot={<div>Informações</div>}
      />
    );

    const el = screen.getByTestId('empty-media-slot');
    expect(el).toBeDefined();
    expect(el.getAttribute('viewMode')).toBeNull();
    expect(el.getAttribute('viewmode')).toBeNull();
  });

  it('renderiza headerSlot e detailsSlot preservando estado ao alternar modos', () => {
    const onViewModeChange = vi.fn();

    render(
      <ItemDetailLayout
        onViewModeChange={onViewModeChange}
        defaultMode="book"
        headerSlot={<div data-testid="header-slot">Título do Livro</div>}
        mediaSlot={<MockMediaViewer />}
        detailsSlot={<div data-testid="details-slot">Descrição e Metadados</div>}
      />
    );

    expect(screen.getByTestId('header-slot').textContent).toBe('Título do Livro');
    expect(screen.getByTestId('details-slot').textContent).toBe('Descrição e Metadados');
    expect(screen.getByTestId('view-mode').textContent).toBe('book');

    // Modifica contador no viewer
    fireEvent.click(screen.getByText('Increment'));
    expect(screen.getByTestId('counter').textContent).toBe('1');

    // Alterna para modo padrão e verifica preservação de estado
    fireEvent.click(screen.getByText('Mudar para Padrão'));
    expect(screen.getByTestId('view-mode').textContent).toBe('standard');
    expect(screen.getByTestId('counter').textContent).toBe('1');
    expect(screen.getByTestId('header-slot')).toBeDefined();
    expect(screen.getByTestId('details-slot')).toBeDefined();
  });

  it('posiciona os campos (detailsSlot) acima dos arquivos (downloadsSlot) no modo livro', () => {
    render(
      <ItemDetailLayout
        defaultMode="book"
        headerSlot={<div data-testid="header-slot">Título do Livro</div>}
        mediaSlot={<MockMediaViewer />}
        detailsSlot={<div data-testid="details-slot">Campos e Metadados</div>}
        downloadsSlot={<div data-testid="downloads-slot">Arquivos do Item</div>}
      />
    );

    const headerContainer = screen.getByTestId('header-slot').parentElement;
    const mediaContainer = screen.getByTestId('view-mode').closest('.order-2');
    const detailsContainer = screen.getByTestId('details-slot').parentElement;
    const downloadsContainer = screen.getByTestId('downloads-slot').parentElement;

    expect(headerContainer?.className).toContain('order-1');
    expect(mediaContainer?.className).toContain('order-2');
    expect(detailsContainer?.className).toContain('order-3');
    expect(downloadsContainer?.className).toContain('order-4');
  });

  it('mantém o documento centralizado em coluna única e título acima para documentos e livros mesmo no modo padrão', () => {
    render(
      <ItemDetailLayout
        mediaType={MediaType.DOCUMENTO}
        defaultMode="standard"
        headerSlot={<div data-testid="header-slot">Título do Documento</div>}
        mediaSlot={<MockMediaViewer />}
        detailsSlot={<div data-testid="details-slot">Campos e Metadados</div>}
        downloadsSlot={<div data-testid="downloads-slot">Arquivos do Item</div>}
      />
    );

    const headerContainer = screen.getByTestId('header-slot').parentElement;
    const mediaContainer = screen.getByTestId('view-mode').closest('.order-2');
    const detailsContainer = screen.getByTestId('details-slot').parentElement;
    const downloadsContainer = screen.getByTestId('downloads-slot').parentElement;

    // Em modo leitura (documento), não deve quebrar em grid de 2 colunas
    expect(headerContainer?.className).toContain('order-1');
    expect(headerContainer?.className).not.toContain('col-start-2');
    expect(mediaContainer?.className).toContain('order-2');
    expect(mediaContainer?.className).not.toContain('col-start-1');
    expect(detailsContainer?.className).toContain('order-3');
    expect(downloadsContainer?.className).toContain('order-4');
  });

  it('mantém o layout padrão de 2 colunas para itens que não são documentos (ex: IMAGEM)', () => {
    render(
      <ItemDetailLayout
        mediaType={MediaType.IMAGEM}
        defaultMode="standard"
        headerSlot={<div data-testid="header-slot">Título da Imagem</div>}
        mediaSlot={<MockMediaViewer />}
        detailsSlot={<div data-testid="details-slot">Campos e Metadados</div>}
      />
    );

    const headerContainer = screen.getByTestId('header-slot').parentElement;
    const mediaContainer = screen.getByTestId('mock-media-viewer').parentElement;

    expect(headerContainer?.className).toContain('lg:col-start-2');
    expect(mediaContainer?.className).toContain('lg:col-start-1');
  });
});
