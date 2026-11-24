// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { HomeLogoLink } from '@/components/home-logo-link';

let mockPathname = '/';

vi.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
}));

vi.mock('next/link', () => ({
  default: ({ children, ...props }: React.ComponentProps<'a'>) => <a {...props}>{children}</a>,
}));

describe('HomeLogoLink', () => {
  beforeEach(() => {
    mockPathname = '/';
    window.location.hash = '';
    Object.defineProperty(window, 'scrollY', { value: 0, writable: true, configurable: true });
    vi.restoreAllMocks();
  });

  it('renderiza link apontando para "/" com aria-label', () => {
    render(
      <HomeLogoLink ariaLabel="Centro de Memória — início" className="custom-link">
        <span>Logo</span>
      </HomeLogoLink>,
    );

    const link = screen.getByRole('link', { name: 'Centro de Memória — início' });
    expect(link).toHaveAttribute('href', '/');
    expect(link).toHaveClass('custom-link');
  });

  it('rola suavemente para o topo e limpa o hash quando clicado já estando em "/"', () => {
    Object.defineProperty(window, 'scrollY', { value: 1200, writable: true, configurable: true });
    window.location.hash = '#campanhas-institucionais';

    const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const replaceStateSpy = vi.spyOn(window.history, 'replaceState').mockImplementation(() => {});

    render(
      <HomeLogoLink ariaLabel="Início">
        <span>Logo</span>
      </HomeLogoLink>,
    );

    const link = screen.getByRole('link', { name: 'Início' });
    const eventCompleted = fireEvent.click(link);

    expect(eventCompleted).toBe(false); // preventDefault chamado
    expect(replaceStateSpy).toHaveBeenCalledWith(null, '', '/');
    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  });

  it('não intercepta o clique quando está em outra página interna', () => {
    mockPathname = '/g/congressos';
    Object.defineProperty(window, 'scrollY', { value: 400, writable: true, configurable: true });

    const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

    render(
      <HomeLogoLink ariaLabel="Início">
        <span>Logo</span>
      </HomeLogoLink>,
    );

    const link = screen.getByRole('link', { name: 'Início' });
    const eventCompleted = fireEvent.click(link);

    expect(eventCompleted).toBe(true);
    expect(scrollToSpy).not.toHaveBeenCalled();
  });
});
