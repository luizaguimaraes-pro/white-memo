// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ContributionForm } from '../contribution-form';

const mocks = vi.hoisted(() => ({
  submitContribution: vi.fn(),
}));

vi.mock('@/app/admin/contribuicoes/actions', () => ({
  submitContribution: mocks.submitContribution,
}));

describe('ContributionForm (MVVM & React Hook Form)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('deve renderizar campos de nome, e-mail e conteúdo para visitante anônimo com noValidate', () => {
    const { container } = render(<ContributionForm itemId="item-123" />);

    const form = container.querySelector('form');
    expect(form).toHaveAttribute('noValidate');

    expect(screen.getByLabelText(/Seu Nome/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Seu E-mail/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Detalhes da Contribuição/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Enviar Contribuição/i })).toBeInTheDocument();
  });

  it('deve exibir mensagens de erro inline ao submeter com campos vazios', async () => {
    const user = userEvent.setup();
    render(<ContributionForm itemId="item-123" />);

    const submitBtn = screen.getByRole('button', { name: /Enviar Contribuição/i });
    await user.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/informe seu nome/i)).toBeInTheDocument();
      expect(screen.getByText(/informe um endereço de e-mail válido/i)).toBeInTheDocument();
      expect(screen.getByText(/no mínimo 5 caracteres/i)).toBeInTheDocument();
    });

    expect(mocks.submitContribution).not.toHaveBeenCalled();
  });

  it('deve rejeitar e-mail no formato incorreto e destacar o campo com aria-invalid', async () => {
    const user = userEvent.setup();
    render(<ContributionForm itemId="item-123" />);

    const nameInput = screen.getByLabelText(/Seu Nome/i);
    const emailInput = screen.getByLabelText(/Seu E-mail/i);
    const contentInput = screen.getByLabelText(/Detalhes da Contribuição/i);

    await user.type(nameInput, 'Carlos Drumond');
    await user.type(emailInput, 'sadas');
    await user.type(contentInput, 'Esta foto retrata o antigo prédio da intendência.');

    const submitBtn = screen.getByRole('button', { name: /Enviar Contribuição/i });
    await user.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/informe um endereço de e-mail válido/i)).toBeInTheDocument();
    });

    expect(emailInput).toHaveAttribute('aria-invalid', 'true');
    expect(mocks.submitContribution).not.toHaveBeenCalled();
  });

  it('deve submeter com sucesso quando todos os campos estiverem válidos', async () => {
    const user = userEvent.setup();
    mocks.submitContribution.mockResolvedValueOnce(undefined);

    render(<ContributionForm itemId="item-123" />);

    await user.type(screen.getByLabelText(/Seu Nome/i), 'Carlos Drumond');
    await user.type(screen.getByLabelText(/Seu E-mail/i), 'carlos@instituto.org.br');
    await user.type(
      screen.getByLabelText(/Detalhes da Contribuição/i),
      'Esta foto retrata o antigo prédio da intendência municipal em 1945.'
    );

    const submitBtn = screen.getByRole('button', { name: /Enviar Contribuição/i });
    await user.click(submitBtn);

    await waitFor(() => {
      expect(mocks.submitContribution).toHaveBeenCalledWith(
        'item-123',
        undefined,
        'Esta foto retrata o antigo prédio da intendência municipal em 1945.',
        'Carlos Drumond',
        'carlos@instituto.org.br'
      );
      expect(screen.getByText(/Contribuição enviada com sucesso!/i)).toBeInTheDocument();
    });
  });
});
