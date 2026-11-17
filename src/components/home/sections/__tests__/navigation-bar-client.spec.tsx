// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { NavigationBarClient } from '../navigation-bar-client';
import type { NavItem } from '@/lib/brand/contract';

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
}));

const NAV_ITEMS: NavItem[] = [
  { label: 'Início', href: '/' },
  { label: 'Acervo', href: '/g/acervo' },
];

describe('NavigationBarClient — responsividade e logo única no mobile', () => {
  it('renderiza exatamente uma logo mobile (sem duplicação) e uma desktop quando showLogo=true', () => {
    render(
      <NavigationBarClient
        showLogo={true}
        items={NAV_ITEMS}
        customLogoUrl="/centro-de-memoria-logo.png"
        logo={<span>Desktop Logo</span>}
      />,
    );

    // 1 no bloco desktop (`hidden lg:flex`) + 1 no bloco mobile do GlobalNavbar (`lg:hidden`) = 2 no total, nunca 3
    const logos = screen.getAllByAltText('Centro de Memória');
    expect(logos).toHaveLength(2);

    const mobileContainer = logos[1].closest('div.lg\\:hidden');
    expect(mobileContainer).toBeTruthy();
    expect(mobileContainer?.querySelectorAll('img')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Abrir Menu Principal' })).toBeInTheDocument();
  });

  it('usa compactLogo uma única vez no mobile quando não há customLogoUrl', () => {
    render(
      <NavigationBarClient
        showLogo={true}
        items={NAV_ITEMS}
        logo={<span data-testid="desktop-logo">Logo Grande</span>}
        compactLogo={<span data-testid="mobile-logo">Logo Compacta</span>}
      />,
    );

    expect(screen.getAllByTestId('desktop-logo')).toHaveLength(1);
    expect(screen.getAllByTestId('mobile-logo')).toHaveLength(1);
  });

  it('não renderiza nenhuma logo quando showLogo=false, preservando o botão do menu mobile', () => {
    const { container } = render(
      <NavigationBarClient
        showLogo={false}
        items={NAV_ITEMS}
        customLogoUrl="/centro-de-memoria-logo.png"
        logo={<span>Desktop Logo</span>}
      />,
    );

    expect(container.querySelectorAll('img')).toHaveLength(0);
    expect(screen.getByRole('button', { name: 'Abrir Menu Principal' })).toBeInTheDocument();
  });
});
