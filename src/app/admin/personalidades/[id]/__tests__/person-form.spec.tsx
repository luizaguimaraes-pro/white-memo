// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { PersonForm } from '../person-form';

vi.mock('@/app/admin/actions', () => ({
  savePerson: vi.fn().mockResolvedValue({}),
}));

vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

describe('PersonForm (React Hook Form + Zod + SlugField)', () => {
  it('mantém o slug desabilitado por padrão e gera slug automaticamente a partir do nome', async () => {
    render(
      <PersonForm
        person={{ name: '', slug: '' }}
        canPublish={true}
        accept="image/*"
        maxBytes={10485760}
      />
    );

    const nameInput = screen.getByLabelText(/^Nome/i) as HTMLInputElement;
    const slugInput = screen.getByLabelText(/Endereço \(slug\)/i) as HTMLInputElement;
    const manualCheckbox = screen.getByLabelText(/Definir manualmente o slug/i) as HTMLInputElement;

    expect(slugInput.disabled).toBe(true);
    expect(manualCheckbox.checked).toBe(false);

    fireEvent.change(nameInput, { target: { value: 'Dra. Maria das Graças' } });

    await waitFor(() => {
      expect(nameInput.value).toBe('Dra. Maria das Graças');
      expect(slugInput.value).toBe('dra-maria-das-gracas');
    });
  });

  it('permite habilitar a edição manual do slug pelo checkbox', async () => {
    render(
      <PersonForm
        person={{ name: '', slug: '' }}
        canPublish={true}
        accept="image/*"
        maxBytes={10485760}
      />
    );

    const nameInput = screen.getByLabelText(/^Nome/i) as HTMLInputElement;
    const slugInput = screen.getByLabelText(/Endereço \(slug\)/i) as HTMLInputElement;
    const manualCheckbox = screen.getByLabelText(/Definir manualmente o slug/i) as HTMLInputElement;

    fireEvent.change(nameInput, { target: { value: 'Carlos Alberto Silva' } });
    await waitFor(() => {
      expect(slugInput.value).toBe('carlos-alberto-silva');
      expect(slugInput.disabled).toBe(true);
    });

    fireEvent.click(manualCheckbox);
    await waitFor(() => {
      expect(slugInput.disabled).toBe(false);
    });

    fireEvent.change(slugInput, { target: { value: 'diretor-carlos-alberto' } });
    fireEvent.change(nameInput, { target: { value: 'Carlos Alberto Silva (Diretor)' } });

    await waitFor(() => {
      expect(slugInput.value).toBe('diretor-carlos-alberto');
    });
  });

  it('exibe erro de validação Zod quando o nome for deixado vazio', async () => {
    render(
      <PersonForm
        person={{ name: '', slug: '' }}
        canPublish={true}
        accept="image/*"
        maxBytes={10485760}
      />
    );

    const submitBtn = screen.getByRole('button', { name: /Criar personalidade/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText('O nome é obrigatório.')).toBeDefined();
    });
  });
});
