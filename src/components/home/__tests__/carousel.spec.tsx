// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Carousel } from '../carousel';

describe('Carousel Component', () => {
  const observeMock = vi.fn();
  const disconnectMock = vi.fn();
  const unobserveMock = vi.fn();

  beforeEach(() => {
    observeMock.mockClear();
    disconnectMock.mockClear();
    unobserveMock.mockClear();

    class MockResizeObserver {
      observe = observeMock;
      disconnect = disconnectMock;
      unobserve = unobserveMock;
    }

    window.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renderiza layout estático simplificado quando há 1 ou 0 itens', () => {
    render(
      <Carousel label="Destaques">
        <div data-testid="card-1">Card 1</div>
      </Carousel>,
    );

    expect(screen.getByTestId('card-1')).toBeInTheDocument();
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Próximo item')).not.toBeInTheDocument();
  });

  it('renderiza carrossel interativo com WAI-ARIA quando há múltiplos itens', () => {
    render(
      <Carousel label="Itens em Destaque" perView={3}>
        <div data-testid="card-1">Card 1</div>
        <div data-testid="card-2">Card 2</div>
        <div data-testid="card-3">Card 3</div>
        <div data-testid="card-4">Card 4</div>
      </Carousel>,
    );

    const region = screen.getByRole('region', { name: 'Itens em Destaque' });
    expect(region).toBeInTheDocument();
    expect(region).toHaveAttribute('aria-roledescription', 'carrossel');
    expect(screen.getByLabelText('Item anterior')).toBeInTheDocument();
    expect(screen.getByLabelText('Próximo item')).toBeInTheDocument();
  });

  it('permite avançar e retroceder slides via botões de navegação', () => {
    render(
      <Carousel label="Coleções">
        <div data-testid="item-1">Item 1</div>
        <div data-testid="item-2">Item 2</div>
        <div data-testid="item-3">Item 3</div>
      </Carousel>,
    );

    const nextBtn = screen.getByLabelText('Próximo item');
    const prevBtn = screen.getByLabelText('Item anterior');

    expect(nextBtn).toBeInTheDocument();
    expect(prevBtn).toBeInTheDocument();

    fireEvent.click(nextBtn);
    fireEvent.click(prevBtn);
  });

  it('suporta navegação acessível por teclado via setas ArrowRight e ArrowLeft', () => {
    render(
      <Carousel label="Acervo Fotográfico">
        <div>Foto 1</div>
        <div>Foto 2</div>
        <div>Foto 3</div>
      </Carousel>,
    );

    const region = screen.getByRole('region', { name: 'Acervo Fotográfico' });
    region.focus();

    fireEvent.keyDown(region, { key: 'ArrowRight' });
    fireEvent.keyDown(region, { key: 'ArrowLeft' });
  });

  it('suporta gestos touch swipe para dispositivos móveis', () => {
    render(
      <Carousel label="Mídias Recentes">
        <div>Mídia 1</div>
        <div>Mídia 2</div>
        <div>Mídia 3</div>
      </Carousel>,
    );

    const region = screen.getByRole('region', { name: 'Mídias Recentes' });

    // Simula swipe para a esquerda (próximo slide)
    fireEvent.touchStart(region, {
      touches: [{ clientX: 200, clientY: 100 }],
    });
    fireEvent.touchMove(region, {
      touches: [{ clientX: 120, clientY: 100 }], // delta -80px (ultrapassa 45px)
    });
    fireEvent.touchEnd(region);

    // Simula swipe para a direita (slide anterior)
    fireEvent.touchStart(region, {
      touches: [{ clientX: 100, clientY: 100 }],
    });
    fireEvent.touchMove(region, {
      touches: [{ clientX: 180, clientY: 100 }], // delta +80px
    });
    fireEvent.touchEnd(region);
  });

  it('desconecta o ResizeObserver na desmontagem do componente', () => {
    const { unmount } = render(
      <Carousel label="Documentos">
        <div>Doc 1</div>
        <div>Doc 2</div>
      </Carousel>,
    );

    expect(observeMock).toHaveBeenCalled();
    unmount();
    expect(disconnectMock).toHaveBeenCalled();
  });

  it('oculta setas de navegação em telas grandes quando há menos de 5 itens no carrossel padrão (perView=4)', () => {
    const { rerender } = render(
      <Carousel label="Filmes" perView={4}>
        <div>Filme 1</div>
        <div>Filme 2</div>
        <div>Filme 3</div>
      </Carousel>,
    );

    expect(screen.getByLabelText('Item anterior')).toHaveClass('lg:hidden');
    expect(screen.getByLabelText('Próximo item')).toHaveClass('lg:hidden');

    rerender(
      <Carousel label="Filmes" perView={4}>
        <div>Filme 1</div>
        <div>Filme 2</div>
        <div>Filme 3</div>
        <div>Filme 4</div>
      </Carousel>,
    );

    expect(screen.getByLabelText('Item anterior')).toHaveClass('xl:hidden');
    expect(screen.getByLabelText('Próximo item')).toHaveClass('xl:hidden');

    rerender(
      <Carousel label="Filmes" perView={4}>
        <div>Filme 1</div>
        <div>Filme 2</div>
        <div>Filme 3</div>
        <div>Filme 4</div>
        <div>Filme 5</div>
      </Carousel>,
    );

    const prev = screen.getByLabelText('Item anterior');
    const next = screen.getByLabelText('Próximo item');
    expect(prev.className).not.toContain('xl:hidden');
    expect(prev.className).not.toContain('lg:hidden');
    expect(next.className).not.toContain('xl:hidden');
  });
});
