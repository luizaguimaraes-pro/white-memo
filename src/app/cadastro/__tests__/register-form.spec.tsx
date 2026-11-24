// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { RegisterForm } from '../register-form';

vi.mock('../actions', () => ({
  register: vi.fn().mockResolvedValue({}),
}));

describe('RegisterForm (React Hook Form + Zod)', () => {
  it('valida campos obrigatórios ao submeter formulário em branco', async () => {
    render(<RegisterForm />);

    const submitBtn = screen.getByRole('button', { name: /Criar conta/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getAllByRole('alert').length).toBeGreaterThan(0);
    });
  });

  it('valida que as senhas devem coincidir', async () => {
    render(<RegisterForm />);

    const nomeInput = screen.getByLabelText(/Nome completo/i);
    const emailInput = screen.getByLabelText(/E-mail/i);
    const senhaInputs = screen.getAllByLabelText(/Senha/i);
    const senhaInput = senhaInputs[0];
    const confirmarInput = screen.getByLabelText(/Confirmar senha/i);

    fireEvent.change(nomeInput, { target: { value: 'João Silva' } });
    fireEvent.change(emailInput, { target: { value: 'joao@exemplo.com' } });
    fireEvent.change(senhaInput, { target: { value: 'SenhaForte!2026' } });
    fireEvent.change(confirmarInput, { target: { value: 'OutraSenha!2026' } });

    const submitBtn = screen.getByRole('button', { name: /Criar conta/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText('As senhas não coincidem.')).toBeDefined();
    });
  });
});
