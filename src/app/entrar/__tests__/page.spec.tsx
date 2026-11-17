// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import LoginPage from '../page';

// 1. Mock do getCurrentUser e getTenantConfig
const mockGetCurrentUser = vi.fn();
const mockGetTenantConfig = vi.fn();

vi.mock('@/lib/auth', () => ({
  getCurrentUser: () => mockGetCurrentUser(),
}));

vi.mock('@/lib/brand/tenant', () => ({
  getTenantConfig: () => mockGetTenantConfig(),
}));

// 2. Mock do redirect do Next.js
const mockRedirect = vi.fn();
vi.mock('next/navigation', () => ({
  redirect: (url: string) => mockRedirect(url),
}));

// 3. Mock do componente LoginForm já que ele tem o seu próprio teste unitário
vi.mock('../login-form', () => ({
  LoginForm: ({ next }: { next?: string }) => (
    <div data-testid="mock-login-form" data-next={next}>
      Mock Login Form
    </div>
  ),
}));

// Mock do Logo (async component)
vi.mock('@/components/logo', () => ({
  Logo: () => <div data-testid="mock-logo">Logo</div>,
}));

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    
    mockGetTenantConfig.mockResolvedValue({
      institution: { name: 'Instituição Teste' },
      features: { publicRegistration: true },
    });
    
    mockGetCurrentUser.mockResolvedValue(null);
  });

  it('redireciona para /admin caso o usuário já esteja logado (sem prop proximo)', async () => {
    mockGetCurrentUser.mockResolvedValue({ id: '123' });
    
    // LoginPage é um Server Component assíncrono.
    await LoginPage({ searchParams: Promise.resolve({}) });
    
    expect(mockRedirect).toHaveBeenCalledWith('/admin');
  });

  it('redireciona para o destino correto caso o usuário já esteja logado e a prop proximo exista', async () => {
    mockGetCurrentUser.mockResolvedValue({ id: '123' });
    
    await LoginPage({ searchParams: Promise.resolve({ proximo: '/admin/itens' }) });
    
    expect(mockRedirect).toHaveBeenCalledWith('/admin/itens');
  });

  it('renderiza o formulário de login e textos corretos se não estiver logado', async () => {
    // Como LoginPage é async e estamos no JSDOM, precisamos renderizar o resultado resolvido.
    // O @testing-library/react não suporta Async Server Components perfeitamente no render() direto,
    // mas como ele retorna um JSX.Element depois do await, podemos fazer o unwrap:
    const Component = await LoginPage({ searchParams: Promise.resolve({}) });
    render(Component);

    // Verifica presença de textos usando o nome configurado do Tenant
    expect(screen.getByText('Acesso restrito')).toBeInTheDocument();
    expect(screen.getByText('Instituição Teste')).toBeInTheDocument();
    expect(screen.getByText(/Área de curadoria/i)).toBeInTheDocument();
    
    // Verifica o link de registro público quando habilitado
    expect(screen.getByRole('link', { name: /solicitar acesso|criar conta/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Voltar ao acervo público/ })).toBeInTheDocument();

    // Verifica se montou o LoginForm com o prop "next" correto
    const loginForm = screen.getByTestId('mock-login-form');
    expect(loginForm).toBeInTheDocument();
    expect(loginForm).not.toHaveAttribute('data-next');
  });

  it('repassa a propriedade "proximo" para o LoginForm', async () => {
    const Component = await LoginPage({ searchParams: Promise.resolve({ proximo: '/g/assembleias' }) });
    render(Component);

    const loginForm = screen.getByTestId('mock-login-form');
    expect(loginForm).toHaveAttribute('data-next', '/g/assembleias');
  });

  it('oculta o link de criar conta se publicRegistration estiver desabilitado', async () => {
    mockGetTenantConfig.mockResolvedValue({
      institution: { name: 'Instituição Fechada' },
      features: { publicRegistration: false },
    });

    const Component = await LoginPage({ searchParams: Promise.resolve({}) });
    render(Component);

    expect(screen.queryByRole('link', { name: /solicitar acesso|criar conta/i })).not.toBeInTheDocument();
  });

  it('bloqueia open redirect em "proximo" mesmo para usuário autenticado e ignora credenciais via query string', async () => {
    mockGetCurrentUser.mockResolvedValue({ id: '123' });

    await LoginPage({
      searchParams: Promise.resolve({ proximo: 'https://evil.attacker.com/phish' }),
    });
    expect(mockRedirect).toHaveBeenCalledWith('/admin');

    mockRedirect.mockClear();
    mockGetCurrentUser.mockResolvedValue(null);

    const Component = await LoginPage({
      searchParams: Promise.resolve({
        proximo: '//evil.attacker.com',
        email: 'user@test.com',
        senha: 'plaintext-password',
      } as Record<string, string>),
    });
    render(Component);
    expect(mockRedirect).not.toHaveBeenCalled();
    expect(screen.getByTestId('mock-login-form')).toHaveAttribute('data-next', '/admin');
  });
});
