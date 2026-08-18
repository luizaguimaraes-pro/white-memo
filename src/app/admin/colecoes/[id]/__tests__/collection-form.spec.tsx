// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { CollectionForm } from '../collection-form';

vi.mock('@/app/admin/actions', () => ({
  saveCollection: vi.fn().mockResolvedValue({}),
}));

vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

describe('CollectionForm (React Hook Form + Zod + SlugField)', () => {
  it('mantém o slug desabilitado por padrão e gera automaticamente a partir do título', async () => {
    render(
      <CollectionForm
        collection={{ title: '', slug: '' }}
        groups={[]}
        people={[]}
        canPublish={true}
        accept="image/*"
        maxBytes={10485760}
      />
    );

    const titleInput = screen.getByLabelText(/^Título/i) as HTMLInputElement;
    const slugInput = screen.getByLabelText(/Endereço \(slug\)/i) as HTMLInputElement;
    const manualCheckbox = screen.getByLabelText(/Definir manualmente o slug/i) as HTMLInputElement;

    expect(slugInput.disabled).toBe(true);
    expect(manualCheckbox.checked).toBe(false);

    fireEvent.change(titleInput, { target: { value: 'Atas e Resoluções 2024' } });

    await waitFor(() => {
      expect(titleInput.value).toBe('Atas e Resoluções 2024');
      expect(slugInput.value).toBe('atas-e-resolucoes-2024');
    });
  });

  it('permite customizar o slug habilitando a edição manual pelo checkbox', async () => {
    render(
      <CollectionForm
        collection={{ title: '', slug: '' }}
        groups={[]}
        people={[]}
        canPublish={true}
        accept="image/*"
        maxBytes={10485760}
      />
    );

    const titleInput = screen.getByLabelText(/^Título/i) as HTMLInputElement;
    const slugInput = screen.getByLabelText(/Endereço \(slug\)/i) as HTMLInputElement;
    const manualCheckbox = screen.getByLabelText(/Definir manualmente o slug/i) as HTMLInputElement;

    fireEvent.change(titleInput, { target: { value: 'Coleção Antiga' } });
    await waitFor(() => {
      expect(slugInput.value).toBe('colecao-antiga');
      expect(slugInput.disabled).toBe(true);
    });

    fireEvent.click(manualCheckbox);
    await waitFor(() => {
      expect(slugInput.disabled).toBe(false);
    });

    fireEvent.change(slugInput, { target: { value: 'slug-especifico' } });
    fireEvent.change(titleInput, { target: { value: 'Coleção Antiga e Rara' } });

    await waitFor(() => {
      expect(slugInput.value).toBe('slug-especifico');
    });
  });
});
