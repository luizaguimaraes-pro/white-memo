// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import userEvent from '@testing-library/user-event';
import { LoginForm } from '../login-form';
import { login } from '../actions';

vi.mock('../actions', () => ({
  login: vi.fn(),
}));

describe('LoginForm (React Hook Form + Zod)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(login).mockResolvedValue({});
  });

  it('renderiza os campos de e-mail e senha com acessibilidade', () => {
    render(<LoginForm />);

    const emailInput = screen.getByLabelText('E-mail institucional');
    expect(emailInput).toBeInTheDocument();
    expect(emailInput).toHaveAttribute('type', 'email');

    const passwordInput = screen.getByLabelText('Senha de acesso');
    expect(passwordInput).toBeInTheDocument();
    expect(passwordInput).toHaveAttribute('type', 'password');

    expect(screen.getByRole('button', { name: /acessar painel|entrar/i })).toBeInTheDocument();
  });

  it('renderiza o input hidden com o destino padrão (/admin) se não informado', () => {
    const { container } = render(<LoginForm />);
    const hiddenInput = container.querySelector('input[name="proximo"]');

    expect(hiddenInput).toBeInTheDocument();
    expect(hiddenInput).toHaveValue('/admin');
  });

  it('renderiza o input hidden com o destino correto passado via prop next', () => {
    const { container } = render(<LoginForm next="/admin/itens" />);
    const hiddenInput = container.querySelector('input[name="proximo"]');

    expect(hiddenInput).toBeInTheDocument();
    expect(hiddenInput).toHaveValue('/admin/itens');
  });

  it('alterna a visibilidade da senha ao clicar no botão de alternância', async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    const passwordInput = screen.getByLabelText('Senha de acesso');
    const toggleButton = screen.getByRole('button', { name: 'Exibir senha' });

    expect(passwordInput).toHaveAttribute('type', 'password');

    await user.click(toggleButton);
    expect(passwordInput).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: 'Ocultar senha' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Ocultar senha' }));
    expect(passwordInput).toHaveAttribute('type', 'password');
  });

  it('valida campos no client-side com Zod e exibe mensagens de validação ao submeter formulário vazio', async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    const submitButton = screen.getByRole('button', { name: /acessar painel|entrar/i });
    await user.click(submitButton);

    await waitFor(() => {
      const emailInput = screen.getByLabelText('E-mail institucional');
      expect(emailInput).toHaveAttribute('aria-invalid', 'true');
    });

    expect(login).not.toHaveBeenCalled();
  });

  it('chama a API de login quando o formulário é válido e exibe erro retornado pelo backend', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ error: 'E-mail ou senha incorretos.' }),
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<LoginForm csrfToken="nonce-123.sig-456" />);

    await user.type(screen.getByLabelText('E-mail institucional'), 'admin@memo.local');
    await user.type(screen.getByLabelText('Senha de acesso'), 'memo-admin');
    await user.click(screen.getByRole('button', { name: /acessar painel|entrar/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/login',
      expect.objectContaining({
        headers: expect.objectContaining({
          'Content-Type': 'application/json',
          'x-csrf-token': 'nonce-123.sig-456',
        }),
      }),
    );

    await waitFor(() => {
      const serverAlert = screen.getByRole('alert');
      expect(serverAlert).toHaveTextContent('E-mail ou senha incorretos.');
    });

    vi.unstubAllGlobals();
  });
});
