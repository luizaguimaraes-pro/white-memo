// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { GlobalNavbar } from '@/components/global-navbar';
import type { NavItem } from '@/lib/brand/contract';

let mockPathname = '/';

vi.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
}));

const SAMPLE_NAV_ITEMS: NavItem[] = [
  {
    label: 'Início',
    href: '/',
  },
  {
    label: 'Institucional',
    href: '/#sobre',
    children: [
      { label: 'Apresentação & Memória', href: '/#sobre' },
      { label: 'Portarias & Normas', href: '/c/portarias-sprev-e-normas' },
      { label: 'Portal Externo', href: 'https://exemplo.org.br', external: true },
    ],
  },
  {
    label: 'Linha do Tempo',
    href: '/#linha-do-tempo',
  },
];

describe('GlobalNavbar — navegação principal e dropdowns', () => {
  it('renderiza corretamente a navegação desktop com links simples', () => {
    render(<GlobalNavbar navItems={SAMPLE_NAV_ITEMS} variant="band" />);

    const nav = screen.getByRole('navigation', { name: 'Navegação principal' });
    expect(nav).toBeInTheDocument();

    const inicioLink = screen.getAllByRole('link', { name: 'Início' })[0];
    expect(inicioLink).toHaveAttribute('href', '/');

    const linhaTempoLink = screen.getAllByRole('link', { name: 'Linha do Tempo' })[0];
    expect(linhaTempoLink).toHaveAttribute('href', '/#linha-do-tempo');
  });

  it('renderiza itens do tipo dropdown com sub-links aninhados', () => {
    render(<GlobalNavbar navItems={SAMPLE_NAV_ITEMS} variant="band" />);

    // Item pai
    const dropdownTrigger = screen.getAllByRole('link', { name: /Institucional/i })[0];
    expect(dropdownTrigger).toBeInTheDocument();

    // Sub-links dentro do dropdown popover
    expect(screen.getAllByRole('link', { name: 'Apresentação & Memória' })[0]).toHaveAttribute(
      'href',
      '/#sobre',
    );
    expect(screen.getAllByRole('link', { name: 'Portarias & Normas' })[0]).toHaveAttribute(
      'href',
      '/c/portarias-sprev-e-normas',
    );
  });

  it('aplica atributos target="_blank" e rel="noreferrer" em links externos', () => {
    render(<GlobalNavbar navItems={SAMPLE_NAV_ITEMS} variant="band" />);

    const externalLink = screen.getAllByRole('link', { name: 'Portal Externo' })[0];
    expect(externalLink).toHaveAttribute('target', '_blank');
    expect(externalLink).toHaveAttribute('rel', 'noreferrer');
  });

  it('interage com o menu drawer mobile e expande acordeão de subitens', async () => {
    const user = userEvent.setup();
    render(<GlobalNavbar navItems={SAMPLE_NAV_ITEMS} variant="band" />);

    // Botão hamburger mobile
    const toggleButton = screen.getByRole('button', { name: 'Abrir Menu Principal' });
    expect(toggleButton).toBeInTheDocument();

    // Abre o drawer mobile
    await user.click(toggleButton);

    // No mobile, o link Institucional e seu botão acordeão aparecem
    const accordionButtons = screen.getAllByRole('button');
    // Deve haver o botão de fechar e o botão do acordeão
    expect(accordionButtons.length).toBeGreaterThan(1);

    // Clica para expandir subitens no mobile
    const chevronButton = accordionButtons[1];
    await user.click(chevronButton);

    // Subitens devem estar presentes e visíveis
    const sublinks = screen.getAllByRole('link', { name: 'Portarias & Normas' });
    expect(sublinks.length).toBeGreaterThan(0);
  });

  it('renderiza aviso amigável quando lista de itens está vazia', async () => {
    const user = userEvent.setup();
    render(<GlobalNavbar navItems={[]} variant="band" />);

    const toggleButton = screen.getByRole('button', { name: 'Abrir Menu Principal' });
    await user.click(toggleButton);

    expect(screen.getByText('Nenhum menu configurado.')).toBeInTheDocument();
  });

  it('destaca item ativo na rota raiz com borda superior e aria-current', () => {
    mockPathname = '/';
    window.location.hash = '';

    render(<GlobalNavbar navItems={SAMPLE_NAV_ITEMS} variant="band" />);

    const inicioLink = screen.getAllByRole('link', { name: 'Início' })[0];
    expect(inicioLink).toHaveAttribute('aria-current', 'page');
    expect(inicioLink.className).toContain('border-action');
    expect(inicioLink.className).toContain('text-action');

    const linhaTempoLink = screen.getAllByRole('link', { name: 'Linha do Tempo' })[0];
    expect(linhaTempoLink).not.toHaveAttribute('aria-current');
    expect(linhaTempoLink.className).toContain('border-transparent');
  });

  it('destaca item pai e sublink quando rota ativa corresponde a um subitem', () => {
    mockPathname = '/c/portarias-sprev-e-normas';
    window.location.hash = '';

    render(<GlobalNavbar navItems={SAMPLE_NAV_ITEMS} variant="band" />);

    const institucionalParent = screen.getAllByRole('link', { name: /Institucional/i })[0];
    expect(institucionalParent.className).toContain('border-action');
    expect(institucionalParent.className).toContain('text-action');

    const subItem = screen.getAllByRole('link', { name: 'Portarias & Normas' })[0];
    expect(subItem).toHaveAttribute('aria-current', 'page');
    expect(subItem.className).toContain('text-action');
  });

  it('não ativa menus dropdown na rota raiz mesmo se tiverem href="/" ou vazio', () => {
    mockPathname = '/';
    window.location.hash = '';

    const itemsWithDropdowns: NavItem[] = [
      {
        label: 'Eventos',
        href: '/',
        children: [
          { label: 'Seminários', href: '' },
          { label: 'Debates', href: '' },
        ],
      },
      {
        label: 'Atividades Institucionais',
        href: '/',
        children: [
          { label: 'Reuniões', href: '' },
        ],
      },
    ];

    render(<GlobalNavbar navItems={itemsWithDropdowns} variant="band" />);

    const eventosTrigger = screen.getAllByRole('button', { name: /Eventos/i })[0] ||
      screen.getAllByRole('link', { name: /Eventos/i })[0];
    expect(eventosTrigger).not.toHaveAttribute('aria-current');
    expect(eventosTrigger.className).toContain('border-transparent');
    expect(eventosTrigger.classList.contains('border-action')).toBe(false);

    const atividadesTrigger = screen.getAllByRole('button', { name: /Atividades Institucionais/i })[0] ||
      screen.getAllByRole('link', { name: /Atividades Institucionais/i })[0];
    expect(atividadesTrigger).not.toHaveAttribute('aria-current');
    expect(atividadesTrigger.className).toContain('border-transparent');
    expect(atividadesTrigger.classList.contains('border-action')).toBe(false);
  });

  it('não ativa múltiplos itens simultâneos quando mais de um item simples aponta para "/"', () => {
    mockPathname = '/';
    window.location.hash = '';

    const multipleRootItems: NavItem[] = [
      { label: 'Início', href: '/' },
      { label: 'Home Duplicada', href: '/' },
    ];

    render(<GlobalNavbar navItems={multipleRootItems} variant="band" />);

    const inicioLink = screen.getAllByRole('link', { name: 'Início' })[0];
    expect(inicioLink).toHaveAttribute('aria-current', 'page');
    expect(inicioLink.className).toContain('border-action');

    const duplicadaLink = screen.getAllByRole('link', { name: 'Home Duplicada' })[0];
    expect(duplicadaLink).not.toHaveAttribute('aria-current');
    expect(duplicadaLink.className).toContain('border-transparent');
  });

  it('marca o item dropdown ao passar o mouse (mouseEnter) e desmarca imediatamente ao tirar o cursor (mouseLeave)', async () => {
    const user = userEvent.setup();
    mockPathname = '/';

    const itemsWithHashDropdown: NavItem[] = [
      {
        label: 'Vídeos Institucionais',
        href: 'https://exemplo.org.br/videos',
        children: [
          { label: 'Campanhas', href: '/#campanhas' },
          { label: 'Documentários', href: '/#documentarios' },
        ],
      },
    ];

    render(<GlobalNavbar navItems={itemsWithHashDropdown} variant="band" />);

    const trigger = screen.getAllByRole('link', { name: /Vídeos Institucionais/i })[0];
    expect(trigger.className).toContain('border-transparent');
    expect(trigger.classList.contains('border-action')).toBe(false);

    // Passa o cursor por cima
    await user.hover(trigger);
    expect(trigger.className).toContain('border-action');
    expect(trigger.className).toContain('text-action');

    // Tira o cursor de cima
    await user.unhover(trigger);
    expect(trigger.className).toContain('border-transparent');
    expect(trigger.classList.contains('border-action')).toBe(false);
  });

  it('normaliza rotas legadas (/group/, /congresses, /search, /timeline) automaticamente nos links do menu', () => {
    const legacyNavItems: NavItem[] = [
      { label: 'Congressos Legados', href: '/congresses' },
      { label: 'Grupo Legado', href: '/group/historia-institucional' },
      { label: 'Busca Legada', href: '/search' },
      { label: 'Timeline Legada', href: '/timeline' },
    ];

    render(<GlobalNavbar navItems={legacyNavItems} variant="band" />);

    expect(screen.getAllByRole('link', { name: 'Congressos Legados' })[0]).toHaveAttribute(
      'href',
      '/g/congressos',
    );
    expect(screen.getAllByRole('link', { name: 'Grupo Legado' })[0]).toHaveAttribute(
      'href',
      '/g/historia-institucional',
    );
    expect(screen.getAllByRole('link', { name: 'Busca Legada' })[0]).toHaveAttribute(
      'href',
      '/busca',
    );
    expect(screen.getAllByRole('link', { name: 'Timeline Legada' })[0]).toHaveAttribute(
      'href',
      '/linha-do-tempo',
    );
  });

  it('não duplica logotipo fixo no mobile quando mobileLogo é omitido e renderiza apenas o slot fornecido', () => {
    const { container, rerender } = render(<GlobalNavbar navItems={SAMPLE_NAV_ITEMS} variant="band" />);
    expect(container.querySelectorAll('img')).toHaveLength(0);

    rerender(
      <GlobalNavbar
        navItems={SAMPLE_NAV_ITEMS}
        variant="band"
        // eslint-disable-next-line @next/next/no-img-element
        mobileLogo={<img src="/logo-custom.png" alt="Logo Customizada" />}
      />,
    );
    const images = screen.getAllByAltText('Logo Customizada');
    expect(images).toHaveLength(1);
  });
});

