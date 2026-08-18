// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ItemForm, type ItemFormData, type ExistingFile } from '../item-form';

// Mock server actions and sonner
vi.mock('@/app/admin/actions', () => ({
  saveItem: vi.fn().mockResolvedValue({}),
  deleteItem: vi.fn().mockResolvedValue({}),
}));

vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

describe('ItemForm (React Hook Form + Zod)', () => {
  const baseItem: ItemFormData = {
    title: 'Ata de Sessão Histórica',
    slug: 'ata-de-sessao-historica',
    description: 'Registro histórico oficial da sessão plenária.',
    type: 'DOCUMENTO',
    status: 'RASCUNHO',
    embedUrl: '',
    date: { precision: null, day: null, month: null, year: null, yearEnd: null },
    collectionIds: [],
  };

  const dummyFiles: ExistingFile[] = [];
  const dummyCollections = [
    { id: 'col-1', title: 'Coleção Teste', groupName: 'Grupo A' },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renderiza o formulário com atributo noValidate para desabilitar validações nativas do navegador', () => {
    const { container } = render(
      <ItemForm
        item={baseItem}
        files={dummyFiles}
        collections={dummyCollections}
        canPublish={true}
        accept="image/*,application/pdf"
        maxBytes={10485760}
      />
    );

    const form = container.querySelector('form');
    expect(form).not.toBeNull();
    expect(form?.hasAttribute('novalidate')).toBe(true);
  });

  it('exibe mensagem de erro e bloqueia submissão quando o título estiver vazio', async () => {
    const emptyTitleItem: ItemFormData = {
      ...baseItem,
      title: '',
    };

    render(
      <ItemForm
        item={emptyTitleItem}
        files={dummyFiles}
        collections={dummyCollections}
        canPublish={true}
        accept="image/*,application/pdf"
        maxBytes={10485760}
      />
    );

    const submitBtn = screen.getByRole('button', { name: /Criar item|Salvar alterações/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText('O título é obrigatório.')).toBeDefined();
    });
  });

  it('exibe erro quando o link de vídeo for inválido', async () => {
    render(
      <ItemForm
        item={baseItem}
        files={dummyFiles}
        collections={dummyCollections}
        canPublish={true}
        accept="image/*,application/pdf"
        maxBytes={10485760}
      />
    );

    const embedInput = screen.getByPlaceholderText('https://www.youtube.com/watch?v=…');
    fireEvent.change(embedInput, { target: { value: 'https://site-invalido.com/video' } });
    fireEvent.blur(embedInput);

    const submitBtn = screen.getByRole('button', { name: /Criar item|Salvar alterações/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(
        screen.getByText('Link de vídeo inválido. Use um endereço do YouTube ou Vimeo.')
      ).toBeDefined();
    });
  });

  it('gera slug automaticamente a partir do título para novos itens', async () => {
    const newItem: ItemFormData = {
      title: '',
      slug: '',
      description: '',
      type: 'DOCUMENTO',
      status: 'RASCUNHO',
      embedUrl: '',
      date: { precision: null, day: null, month: null, year: null, yearEnd: null },
      collectionIds: [],
    };

    render(
      <ItemForm
        item={newItem}
        files={dummyFiles}
        collections={dummyCollections}
        canPublish={true}
        accept="image/*,application/pdf"
        maxBytes={10485760}
      />
    );

    const titleInput = screen.getByLabelText(/^Título/i) as HTMLInputElement;
    const slugInput = screen.getByLabelText(/Endereço \(slug\)/i) as HTMLInputElement;

    fireEvent.change(titleInput, { target: { value: 'Fotografia Histórica de 1950' } });

    await waitFor(() => {
      expect(slugInput.value).toBe('fotografia-historica-de-1950');
    });
  });

  it('preserva slug customizado digitado pelo usuário quando a edição manual está ativa', async () => {
    const newItem: ItemFormData = {
      title: '',
      slug: '',
      description: '',
      type: 'DOCUMENTO',
      status: 'RASCUNHO',
      embedUrl: '',
      date: { precision: null, day: null, month: null, year: null, yearEnd: null },
      collectionIds: [],
    };

    render(
      <ItemForm
        item={newItem}
        files={dummyFiles}
        collections={dummyCollections}
        canPublish={true}
        accept="image/*,application/pdf"
        maxBytes={10485760}
      />
    );

    const titleInput = screen.getByLabelText(/^Título/i) as HTMLInputElement;
    const slugInput = screen.getByLabelText(/Endereço \(slug\)/i) as HTMLInputElement;
    const manualCheckbox = screen.getByLabelText(/Definir manualmente o slug/i) as HTMLInputElement;

    expect(slugInput.disabled).toBe(true);
    fireEvent.click(manualCheckbox);

    await waitFor(() => {
      expect(slugInput.disabled).toBe(false);
    });

    fireEvent.change(slugInput, { target: { value: 'meu-slug-custom' } });
    fireEvent.change(titleInput, { target: { value: 'Novo Título' } });

    await waitFor(() => {
      expect(slugInput.value).toBe('meu-slug-custom');
    });
  });
});
