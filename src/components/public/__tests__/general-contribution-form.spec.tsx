// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GeneralContributionForm } from '../general-contribution-form';

const mocks = vi.hoisted(() => ({
  submitContribution: vi.fn(),
}));

vi.mock('@/app/admin/contribuicoes/actions', () => ({
  submitContribution: mocks.submitContribution,
}));

describe('GeneralContributionForm (MVVM & Contribuição Geral)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('deve renderizar campos com noValidate para visitante anônimo', () => {
    const { container } = render(<GeneralContributionForm />);

    const form = container.querySelector('form');
    expect(form).toHaveAttribute('noValidate');

    expect(screen.getByLabelText(/Seu Nome Completo/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Seu E-mail/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Relato, Memória ou Proposta de Doação/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Enviar Contribuição/i })).toBeInTheDocument();
  });

  it('deve ocultar campos de nome e e-mail quando usuário está autenticado', () => {
    render(<GeneralContributionForm userId="user-abc" />);

    expect(screen.queryByLabelText(/Seu Nome Completo/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Seu E-mail/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Relato, Memória ou Proposta de Doação/i)).toBeInTheDocument();
  });

  it('deve submeter com itemId=undefined para contribuição geral', async () => {
    const user = userEvent.setup();
    mocks.submitContribution.mockResolvedValueOnce(undefined);

    render(<GeneralContributionForm />);

    await user.type(screen.getByLabelText(/Seu Nome Completo/i), 'Ana Néri');
    await user.type(screen.getByLabelText(/Seu E-mail/i), 'ana.neri@memoria.org.br');
    await user.type(
      screen.getByLabelText(/Relato, Memória ou Proposta de Doação/i),
      'Possuo fotografias em alta resolução da primeira sede institucional.'
    );

    const submitBtn = screen.getByRole('button', { name: /Enviar Contribuição/i });
    await user.click(submitBtn);

    await waitFor(() => {
      expect(mocks.submitContribution).toHaveBeenCalledWith(
        undefined,
        undefined,
        'Possuo fotografias em alta resolução da primeira sede institucional.',
        'Ana Néri',
        'ana.neri@memoria.org.br'
      );
      expect(screen.getByText(/Contribuição enviada com sucesso!/i)).toBeInTheDocument();
    });
  });
});
