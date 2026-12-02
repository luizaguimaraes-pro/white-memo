// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AdminSidebar, AdminSidebarStorageKey } from '../admin-sidebar';
import type { Vocabulary } from '@/lib/brand/vocabulary';

let currentPathname = '/admin';

vi.mock('next/link', () => ({
  default: ({ children, href, ...rest }: { children: React.ReactNode; href: string }) =>
    React.createElement('a', { href, ...rest }, children),
}));

vi.mock('next/navigation', () => ({
  usePathname: () => currentPathname,
}));

const mockVocabulary: Vocabulary = {
  item: { one: 'Documento', many: 'Documentos', gender: 'm' },
  collection: { one: 'Coleção', many: 'Coleções Temáticas', gender: 'f' },
  group: { one: 'Setor', many: 'Setores', gender: 'm' },
  person: { one: 'Autor', many: 'Autores Históricos', gender: 'm' },
  archive: { one: 'Acervo', many: 'Acervos', gender: 'm' },
};

const mockUser = {
  name: 'Maria Curadora',
  role: 'CURADOR' as const,
  email: 'maria@instituicao.org.br',
};

describe('AdminSidebar Component', () => {
  beforeEach(() => {
    currentPathname = '/admin';
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('renderiza o cabeçalho com logo, categorias e itens de navegação baseados no vocabulário', () => {
    render(
      <AdminSidebar
        vocabulary={mockVocabulary}
        user={mockUser}
        pendingContributionsCount={0}
        logo={<span data-testid="logo-test">Logo Instituição</span>}
        logoutAction={vi.fn()}
      />
    );

    // Logo
    expect(screen.getByTestId('logo-test')).toBeDefined();

    // Títulos das seções
    expect(screen.getByText('Geral')).toBeDefined();
    expect(screen.getByText('Acervo Digital')).toBeDefined();
    expect(screen.getByText('Moderação')).toBeDefined();
    expect(screen.getByText('Administração')).toBeDefined();

    // Itens com vocabulário dinâmico
    expect(screen.getByText('Visão geral')).toBeDefined();
    expect(screen.getByText('Documentos do acervo')).toBeDefined();
    const newItemLink = screen.getByText('Novo documento').closest('a');
    expect(newItemLink?.getAttribute('href')).toBe('/admin/itens/novo');
    expect(screen.getByText('Coleções Temáticas')).toBeDefined();
    expect(screen.getByText('Setores')).toBeDefined();
    expect(screen.getByText('Autores Históricos')).toBeDefined();
    expect(screen.getByText('Contribuições')).toBeDefined();
    expect(screen.getByText('Usuários')).toBeDefined();
    expect(screen.getByText('Histórico')).toBeDefined();
    expect(screen.getByText('Aparência')).toBeDefined();
  });

  it('destaca a rota ativa com aria-current="page"', () => {
    currentPathname = '/admin/itens';

    render(
      <AdminSidebar
        vocabulary={mockVocabulary}
        user={mockUser}
        pendingContributionsCount={0}
        logo={<span>Logo</span>}
        logoutAction={vi.fn()}
      />
    );

    const activeLink = screen.getByText('Documentos do acervo').closest('a');
    expect(activeLink?.getAttribute('aria-current')).toBe('page');

    const newItemLink = screen.getByText('Novo documento').closest('a');
    expect(newItemLink?.getAttribute('aria-current')).toBeNull();

    const inactiveLink = screen.getByText('Visão geral').closest('a');
    expect(inactiveLink?.getAttribute('aria-current')).toBeNull();
  });

  it('destaca exclusivamente "Novo item" quando na rota /admin/itens/novo', () => {
    currentPathname = '/admin/itens/novo';

    render(
      <AdminSidebar
        vocabulary={mockVocabulary}
        user={mockUser}
        pendingContributionsCount={0}
        logo={<span>Logo</span>}
        logoutAction={vi.fn()}
      />
    );

    const newItemLink = screen.getByText('Novo documento').closest('a');
    expect(newItemLink?.getAttribute('aria-current')).toBe('page');

    const itemsLink = screen.getByText('Documentos do acervo').closest('a');
    expect(itemsLink?.getAttribute('aria-current')).toBeNull();
  });

  it('exibe badge numérico em Contribuições quando há pendências', () => {
    render(
      <AdminSidebar
        vocabulary={mockVocabulary}
        user={mockUser}
        pendingContributionsCount={5}
        logo={<span>Logo</span>}
        logoutAction={vi.fn()}
      />
    );

    const badge = screen.getByTestId('badge-count');
    expect(badge.textContent).toBe('5');
  });

  it('não exibe badge numérico quando não há pendências (0)', () => {
    render(
      <AdminSidebar
        vocabulary={mockVocabulary}
        user={mockUser}
        pendingContributionsCount={0}
        logo={<span>Logo</span>}
        logoutAction={vi.fn()}
      />
    );

    expect(screen.queryByTestId('badge-count')).toBeNull();
  });

  it('permite recolher e expandir a sidebar pelo botão do cabeçalho e persiste no localStorage', () => {
    render(
      <AdminSidebar
        vocabulary={mockVocabulary}
        user={mockUser}
        pendingContributionsCount={3}
        logo={<span>Logo</span>}
        brandMarkSrc="/favicon.png"
        logoutAction={vi.fn()}
      />
    );

    const sidebar = screen.getByTestId('admin-sidebar');
    expect(sidebar.getAttribute('data-collapsed')).toBe('false');

    // Botão de recolher
    const collapseBtn = screen.getByRole('button', { name: /recolher menu lateral/i });
    fireEvent.click(collapseBtn);

    // Agora deve estar recolhido
    expect(sidebar.getAttribute('data-collapsed')).toBe('true');
    expect(localStorage.getItem(AdminSidebarStorageKey.Collapsed)).toBe('true');

    // Em modo recolhido, deve existir o botão de expandir
    const expandBtn = screen.getByRole('button', { name: /expandir menu lateral/i });
    expect(expandBtn).toBeDefined();

    // Clica para expandir novamente
    fireEvent.click(expandBtn);
    expect(sidebar.getAttribute('data-collapsed')).toBe('false');
    expect(localStorage.getItem(AdminSidebarStorageKey.Collapsed)).toBe('false');
  });

  it('alterna recolhimento com atalho de teclado Ctrl+B e ignora se o foco estiver em input editável', () => {
    render(
      <div>
        <input data-testid="test-input" />
        <AdminSidebar
          vocabulary={mockVocabulary}
          user={mockUser}
          logo={<span>Logo</span>}
          logoutAction={vi.fn()}
        />
      </div>
    );

    const sidebar = screen.getByTestId('admin-sidebar');
    const input = screen.getByTestId('test-input');
    expect(sidebar.getAttribute('data-collapsed')).toBe('false');

    // Dispara Ctrl+B com foco no input: não deve alternar
    fireEvent.keyDown(input, { key: 'b', ctrlKey: true });
    expect(sidebar.getAttribute('data-collapsed')).toBe('false');

    // Dispara Ctrl+B no window: deve alternar
    fireEvent.keyDown(window, { key: 'b', ctrlKey: true });
    expect(sidebar.getAttribute('data-collapsed')).toBe('true');

    // Dispara Ctrl+B novamente: volta a expandir
    fireEvent.keyDown(window, { key: 'b', ctrlKey: true });
    expect(sidebar.getAttribute('data-collapsed')).toBe('false');
  });

  it('exibe dados e iniciais do usuário e ações de rodapé', () => {
    render(
      <AdminSidebar
        vocabulary={mockVocabulary}
        user={mockUser}
        logo={<span>Logo</span>}
        logoutAction={vi.fn()}
      />
    );

    // Iniciais de "Maria Curadora" -> "MC"
    expect(screen.getByText('MC')).toBeDefined();
    expect(screen.getByText('Maria Curadora')).toBeDefined();
    expect(screen.getByText('Curador')).toBeDefined();

    // Link para o acervo público
    const publicArchiveLink = screen.getByText('Ver acervo público').closest('a');
    expect(publicArchiveLink?.getAttribute('href')).toBe('/');
    expect(publicArchiveLink?.getAttribute('target')).toBe('_blank');

    // Botão Sair
    expect(screen.getByText('Sair')).toBeDefined();
  });
});
