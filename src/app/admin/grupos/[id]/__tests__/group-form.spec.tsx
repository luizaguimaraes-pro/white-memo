// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { GroupForm } from '../group-form';

vi.mock('@/app/admin/actions', () => ({
  saveGroup: vi.fn().mockResolvedValue({}),
}));

vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

describe('GroupForm (React Hook Form + Zod + SlugField)', () => {
  it('mantém o slug desabilitado por padrão e gera automaticamente a partir do nome', async () => {
    render(
      <GroupForm
        group={{ name: '', slug: '' }}
        accept="image/*"
        maxBytes={10485760}
      />
    );

    const nameInput = screen.getByLabelText(/Nome/i) as HTMLInputElement;
    const slugInput = screen.getByLabelText(/Endereço \(slug\)/i) as HTMLInputElement;
    const manualCheckbox = screen.getByLabelText(/Definir manualmente o slug/i) as HTMLInputElement;

    expect(slugInput.disabled).toBe(true);
    expect(manualCheckbox.checked).toBe(false);

    fireEvent.change(nameInput, { target: { value: 'Comissões & Grupos Especiais' } });

    await waitFor(() => {
      expect(nameInput.value).toBe('Comissões & Grupos Especiais');
      expect(slugInput.value).toBe('comissoes-grupos-especiais');
    });
  });

  it('permite habilitar o slug pelo checkbox, customizá-lo e redefini-lo se desmarcado', async () => {
    render(
      <GroupForm
        group={{ name: '', slug: '' }}
        accept="image/*"
        maxBytes={10485760}
      />
    );

    const nameInput = screen.getByLabelText(/Nome/i) as HTMLInputElement;
    const slugInput = screen.getByLabelText(/Endereço \(slug\)/i) as HTMLInputElement;
    const manualCheckbox = screen.getByLabelText(/Definir manualmente o slug/i) as HTMLInputElement;

    fireEvent.change(nameInput, { target: { value: 'Grupo Original' } });
    await waitFor(() => {
      expect(slugInput.value).toBe('grupo-original');
      expect(slugInput.disabled).toBe(true);
    });

    // Marca o checkbox para habilitar edição manual
    fireEvent.click(manualCheckbox);
    await waitFor(() => {
      expect(slugInput.disabled).toBe(false);
    });

    fireEvent.change(slugInput, { target: { value: 'grupo-custom' } });
    fireEvent.change(nameInput, { target: { value: 'Grupo Alterado' } });

    await waitFor(() => {
      expect(slugInput.value).toBe('grupo-custom');
    });

    // Desmarca o checkbox -> volta a sincronizar e desabilita
    fireEvent.click(manualCheckbox);
    await waitFor(() => {
      expect(slugInput.disabled).toBe(true);
      expect(slugInput.value).toBe('grupo-alterado');
    });
  });

  it('exibe erro de validação do Zod ao submeter com nome vazio', async () => {
    render(
      <GroupForm
        group={{ name: '', slug: '' }}
        accept="image/*"
        maxBytes={10485760}
      />
    );

    const submitBtn = screen.getByRole('button', { name: /Criar grupo/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText('O nome é obrigatório.')).toBeDefined();
    });
  });
});
