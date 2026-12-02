// @vitest-environment jsdom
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
  const dummyGroups = [
    { id: 'grp-1', name: 'Movimento Institucional' },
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

    const embedInput = screen.getByPlaceholderText(/informe a url do vídeo ou transmissão/i);
    fireEvent.change(embedInput, { target: { value: 'javascript:alert(1)' } });
    fireEvent.blur(embedInput);

    const submitBtn = screen.getByRole('button', { name: /Criar item|Salvar alterações/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(
        screen.getByText(/Link de vídeo inválido/i)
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

  it('exibe erro e bloqueia submissão quando o link de capa externa for inválido', async () => {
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

    const capaInput = screen.getByPlaceholderText(/informe a url da imagem de capa/i);
    fireEvent.change(capaInput, { target: { value: 'javascript:alert(1)' } });
    fireEvent.blur(capaInput);

    const submitBtn = screen.getByRole('button', { name: /Criar item|Salvar alterações/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(
        screen.getByText(/URL de capa externa inválida/i)
      ).toBeDefined();
    });
  });

  it('renderiza a pré-visualização da capa externa quando uma URL de imagem válida for informada', async () => {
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

    const capaInput = screen.getByPlaceholderText(/informe a url da imagem de capa/i);
    fireEvent.change(capaInput, { target: { value: 'https://cdn.exemplo.com/acervos/capa-oficial.jpg' } });

    await waitFor(() => {
      expect(screen.getByText('Pré-visualização da capa')).toBeDefined();
      expect(screen.getByText('capa-oficial.jpg')).toBeDefined();
      expect(screen.getByText('Abrir link')).toBeDefined();
    });
  });

  it('identifica o YouTube e permite alternar o teste do reprodutor com link válido', async () => {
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

    const embedInput = screen.getByPlaceholderText(/informe a url do vídeo ou transmissão/i);
    fireEvent.change(embedInput, { target: { value: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' } });

    await waitFor(() => {
      expect(screen.getAllByText('YouTube').length).toBeGreaterThan(0);
      expect(screen.getByRole('button', { name: /Testar reprodutor/i })).toBeDefined();
    });

    const toggleBtn = screen.getByRole('button', { name: /Testar reprodutor/i });
    fireEvent.click(toggleBtn);

    expect(screen.getByTitle('Pré-visualização do vídeo incorporado')).toBeDefined();

    const hideBtn = screen.getByRole('button', { name: /Ocultar reprodutor/i });
    fireEvent.click(hideBtn);

    expect(screen.queryByTitle('Pré-visualização do vídeo incorporado')).toBeNull();
  });

  it('renderiza o seletor de agrupamentos permitindo vincular o item a agrupamentos', () => {
    render(
      <ItemForm
        item={{ ...baseItem, groupIds: ['grp-1'] }}
        files={dummyFiles}
        collections={dummyCollections}
        groups={dummyGroups}
        canPublish={true}
        accept="image/*,application/pdf"
        maxBytes={10485760}
      />
    );

    expect(screen.getByText('Agrupamentos')).toBeInTheDocument();
    expect(screen.getByText('Movimento Institucional')).toBeInTheDocument();
    const checkbox = screen.getByRole('checkbox', { name: /Movimento Institucional/i });
    expect(checkbox).toBeChecked();
  });

  it('envia o novo valor de direitos autorais no FormData ao salvar', async () => {
    const { saveItem } = await import('@/app/admin/actions');
    render(
      <ItemForm
        item={{ ...baseItem, id: 'item-1', rights: 'Direito antigo' }}
        files={dummyFiles}
        collections={dummyCollections}
        canPublish={true}
        accept="image/*,application/pdf"
        maxBytes={10485760}
      />
    );

    const rightsInput = screen.getByLabelText(/Direitos autorais/i) as HTMLTextAreaElement;
    expect(rightsInput.value).toBe('Direito antigo');

    fireEvent.change(rightsInput, { target: { value: 'Direito autoral atualizado' } });
    fireEvent.click(screen.getByRole('button', { name: /Salvar alterações/i }));

    await waitFor(() => {
      expect(saveItem).toHaveBeenCalled();
      const submittedForm = vi.mocked(saveItem).mock.calls[0][1] as FormData;
      expect(submittedForm.get('rights')).toBe('Direito autoral atualizado');
    });
  });
});
