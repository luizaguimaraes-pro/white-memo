// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import Link from 'next/link';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  NavigationLoadingOverlay,
  RouteLoadingFallback,
} from '@/components/navigation-loading-overlay';

let mockPathname = '/';
let mockSearchParams = new URLSearchParams();

vi.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
  useSearchParams: () => mockSearchParams,
}));

describe('NavigationLoadingOverlay', () => {
  beforeEach(() => {
    mockPathname = '/';
    mockSearchParams = new URLSearchParams();
  });

  it('exibe o popup e barra de carregamento ao clicar em um card/link interno para outra rota', () => {
    render(
      <div>
        <NavigationLoadingOverlay />
        <article data-testid="card-exemplo">
          <Link href="/c/colecao-historica">Coleção Histórica</Link>
        </article>
      </div>,
    );

    expect(screen.queryByTestId('navigation-loading-overlay')).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('Coleção Histórica'));

    expect(screen.getByTestId('navigation-loading-overlay')).toBeInTheDocument();
    expect(screen.getByText('Carregando...')).toBeInTheDocument();
    expect(screen.getByTestId('card-exemplo')).toHaveAttribute('data-navigating', 'true');
  });

  it('oculta o popup automaticamente assim que a nova rota termina de carregar', () => {
    const { rerender } = render(
      <div>
        <NavigationLoadingOverlay />
        <Link href="/g/congressos">Congressos</Link>
      </div>,
    );

    fireEvent.click(screen.getByText('Congressos'));
    expect(screen.getByTestId('navigation-loading-overlay')).toBeInTheDocument();

    // Simula conclusão da transição de rota no Next.js
    mockPathname = '/g/congressos';
    rerender(
      <div>
        <NavigationLoadingOverlay />
        <Link href="/g/congressos">Congressos</Link>
      </div>,
    );

    expect(screen.queryByTestId('navigation-loading-overlay')).not.toBeInTheDocument();
  });

  it('não exibe o popup para links externos, target="_blank", âncoras na mesma página ou cliques com Ctrl/Cmd', () => {
    render(
      <div>
        <NavigationLoadingOverlay />
        <a href="https://externo.org.br">Link Externo</a>
        <a href="/c/nova-aba" target="_blank">Nova Aba</a>
        <Link href="/#campanhas">Âncora Local</Link>
        <Link href="/c/ctrl-click">Ctrl Click</Link>
      </div>,
    );

    fireEvent.click(screen.getByText('Link Externo'));
    expect(screen.queryByTestId('navigation-loading-overlay')).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('Nova Aba'));
    expect(screen.queryByTestId('navigation-loading-overlay')).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('Âncora Local'));
    expect(screen.queryByTestId('navigation-loading-overlay')).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('Ctrl Click'), { ctrlKey: true });
    expect(screen.queryByTestId('navigation-loading-overlay')).not.toBeInTheDocument();
  });

  it('RouteLoadingFallback reseta o scroll para o topo e fixa o card centralizado na viewport', () => {
    const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

    render(
      <RouteLoadingFallback
        testId="public-route-loading"
        title="Carregando conteúdo..."
        subtitle="Preparando as informações do acervo"
        badge="Centro de Memória"
      />,
    );

    const container = screen.getByTestId('public-route-loading');
    expect(container.querySelector('.fixed.inset-0')).not.toBeNull();
    expect(screen.getByText('Carregando conteúdo...')).toBeInTheDocument();
    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, behavior: 'instant' });

    scrollToSpy.mockRestore();
  });
});
