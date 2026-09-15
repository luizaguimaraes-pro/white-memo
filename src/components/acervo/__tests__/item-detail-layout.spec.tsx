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
});
