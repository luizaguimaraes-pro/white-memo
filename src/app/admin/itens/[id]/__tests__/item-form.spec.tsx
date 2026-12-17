// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ItemForm, type ItemFormData, type ExistingFile } from '../item-form';

// Mock server actions, image-prep and sonner
vi.mock('@/app/admin/actions', () => ({
  saveItem: vi.fn().mockResolvedValue({}),
  deleteItem: vi.fn().mockResolvedValue({}),
}));

vi.mock('@/lib/admin/image-prep', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/admin/image-prep')>();
  return {
    ...actual,
    prepareImage: vi.fn(async (file: File) => ({ file, note: null })),
  };
});

vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
    info: vi.fn(),
  },
}));

describe('ItemForm (Fluxo Guiado + Embed de Vídeo + Capa Upload/URL)', () => {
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
  const dummyCollections = [{ id: 'col-1', title: 'Coleção Teste', groupName: 'Grupo A' }];
  const dummyGroups = [{ id: 'grp-1', name: 'Movimento Institucional' }];

  beforeEach(() => {
    vi.clearAllMocks();
    if (!global.URL.createObjectURL) {
      global.URL.createObjectURL = vi.fn(() => 'blob:mock-cover-url');
    }
    if (!global.URL.revokeObjectURL) {
      global.URL.revokeObjectURL = vi.fn();
    }
  });

  it('renderiza o formulário com atributo noValidate e inicia na aba Enviar Arquivos por padrão', () => {
    const { container } = render(
      <ItemForm
        item={baseItem}
        files={dummyFiles}
        collections={dummyCollections}
        canPublish={true}
        accept="image/*,application/pdf"
        maxBytes={10485760}
      />,
    );

    const form = container.querySelector('form');
    expect(form).not.toBeNull();
    expect(form?.hasAttribute('novalidate')).toBe(true);

    const uploadTab = screen.getByRole('tab', { name: /Enviar Arquivos/i });
    const embedTab = screen.getByRole('tab', { name: /Vídeo por Link/i });
    expect(uploadTab).toHaveAttribute('aria-selected', 'true');
    expect(embedTab).toHaveAttribute('aria-selected', 'false');
  });

  it('inicia automaticamente na aba Vídeo por Link quando o item já possui embedUrl', () => {
    render(
      <ItemForm
        item={{ ...baseItem, embedUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', type: 'VIDEO' }}
        files={dummyFiles}
        collections={dummyCollections}
        canPublish={true}
        accept="image/*,application/pdf"
        maxBytes={10485760}
      />,
    );

    const embedTab = screen.getByRole('tab', { name: /Vídeo por Link/i });
    expect(embedTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getAllByText(/Capa Automática \(YouTube\)/i).length).toBeGreaterThan(0);
  });

  it('exibe mensagem de erro e bloqueia submissão quando o título estiver vazio', async () => {
    render(
      <ItemForm
        item={{ ...baseItem, title: '' }}
        files={dummyFiles}
        collections={dummyCollections}
        canPublish={true}
        accept="image/*,application/pdf"
        maxBytes={10485760}
      />,
    );

    const submitBtn = screen.getByRole('button', { name: /Criar item|Salvar alterações/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText('O título é obrigatório.')).toBeDefined();
    });
  });

  it('exibe erro quando o link de vídeo na aba Vídeo por Link for inválido', async () => {
    render(
      <ItemForm
        item={baseItem}
        files={dummyFiles}
        collections={dummyCollections}
        canPublish={true}
        accept="image/*,application/pdf"
        maxBytes={10485760}
      />,
    );

    fireEvent.click(screen.getByRole('tab', { name: /Vídeo por Link/i }));

    const embedInput = screen.getByPlaceholderText(/informe a url do vídeo ou transmissão/i);
    fireEvent.change(embedInput, { target: { value: 'javascript:alert(1)' } });
    fireEvent.blur(embedInput);

    const submitBtn = screen.getByRole('button', { name: /Criar item|Salvar alterações/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/Link de vídeo inválido/i)).toBeDefined();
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
      />,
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
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Personalizar URL/i }));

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

  it('permite definir capa do vídeo tanto por Upload de arquivo local quanto por Link da imagem (URL)', async () => {
    const { container } = render(
      <ItemForm
        item={baseItem}
        files={dummyFiles}
        collections={dummyCollections}
        canPublish={true}
        accept="image/*,application/pdf"
        maxBytes={10485760}
      />,
    );

    fireEvent.click(screen.getByRole('tab', { name: /Vídeo por Link/i }));

    // 1. Modo Upload de arquivo local
    const coverFileInput = container.querySelector('input[type="file"][name="capa"]') as HTMLInputElement;
    expect(coverFileInput).not.toBeNull();

    const localCover = new File(['img-bytes'], 'capa-evento.jpg', { type: 'image/jpeg' });
    fireEvent.change(coverFileInput, { target: { files: [localCover] } });

    await waitFor(() => {
      expect(screen.getByText('capa-evento.jpg')).toBeInTheDocument();
      expect(screen.getByText('Upload Local')).toBeInTheDocument();
    });

    // 2. Modo Link de imagem (URL)
    fireEvent.click(screen.getByRole('button', { name: /Link de imagem \(URL\)/i }));
    const capaUrlInput = screen.getByPlaceholderText(/informe a url da imagem de capa/i);
    fireEvent.change(capaUrlInput, { target: { value: 'https://cdn.exemplo.com/acervos/capa-oficial.jpg' } });

    await waitFor(() => {
      expect(screen.getByText('Pré-visualização da Capa')).toBeInTheDocument();
      expect(screen.getByText('Abrir link')).toBeInTheDocument();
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
      />,
    );

    fireEvent.click(screen.getByRole('tab', { name: /Vídeo por Link/i }));
    fireEvent.click(screen.getByRole('button', { name: /Link de imagem \(URL\)/i }));

    const capaInput = screen.getByPlaceholderText(/informe a url da imagem de capa/i);
    fireEvent.change(capaInput, { target: { value: 'javascript:alert(1)' } });
    fireEvent.blur(capaInput);

    const submitBtn = screen.getByRole('button', { name: /Criar item|Salvar alterações/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/URL de capa externa inválida/i)).toBeDefined();
    });
  });

  it('identifica o YouTube, exibe miniatura automática e permite alternar o teste do reprodutor 16:9', async () => {
    render(
      <ItemForm
        item={baseItem}
        files={dummyFiles}
        collections={dummyCollections}
        canPublish={true}
        accept="image/*,application/pdf"
        maxBytes={10485760}
      />,
    );

    fireEvent.click(screen.getByRole('tab', { name: /Vídeo por Link/i }));

    const embedInput = screen.getByPlaceholderText(/informe a url do vídeo ou transmissão/i);
    fireEvent.change(embedInput, { target: { value: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' } });

    await waitFor(() => {
      expect(screen.getByText(/YouTube detectado/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Testar reprodutor/i })).toBeDefined();
    });

    const toggleBtn = screen.getByRole('button', { name: /Testar reprodutor/i });
    fireEvent.click(toggleBtn);

    expect(screen.getByTitle('Pré-visualização do vídeo incorporado')).toBeDefined();

    const hideBtn = screen.getByRole('button', { name: /Ocultar reprodutor/i });
    fireEvent.click(hideBtn);

    expect(screen.queryByTitle('Pré-visualização do vídeo incorporado')).toBeNull();
  });

  it('permite marcar rapidamente "Este item é um Livro?" alternando o formato para Livro', async () => {
    render(
      <ItemForm
        item={baseItem}
        files={dummyFiles}
        collections={dummyCollections}
        canPublish={true}
        accept="image/*,application/pdf"
        maxBytes={10485760}
      />,
    );

    const bookCheckbox = screen.getByRole('checkbox', { name: /Este item é um Livro\?/i });
    expect(bookCheckbox).not.toBeChecked();

    fireEvent.click(bookCheckbox);

    await waitFor(() => {
      expect(bookCheckbox).toBeChecked();
      expect(screen.getAllByText('Livro').length).toBeGreaterThan(0);
    });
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
      />,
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
      />,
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

  it('permite informar país internacional (ex.: China) e salvar com estado opcional', async () => {
    const { saveItem } = await import('@/app/admin/actions');
    vi.mocked(saveItem).mockClear();

    render(
      <ItemForm
        item={{ ...baseItem, id: 'item-intl', locationState: 'DF', locationCity: '' }}
        files={dummyFiles}
        collections={dummyCollections}
        canPublish={true}
        accept="image/*,application/pdf"
        maxBytes={10485760}
      />,
    );

    const countryInput = screen.getByLabelText(/País \(opcional\)/i) as HTMLInputElement;
    fireEvent.change(countryInput, { target: { value: 'China' } });

    // Ao mudar para país estrangeiro, o campo Estado vira texto livre opcional e limpa a UF brasileira anterior
    const stateInput = await screen.findByLabelText(/Estado \/ Província \(opcional\)/i);
    expect((stateInput as HTMLInputElement).value).toBe('');

    const cityInput = screen.getByLabelText(/Cidade \(opcional\)/i) as HTMLInputElement;
    fireEvent.change(cityInput, { target: { value: 'Pequim' } });

    fireEvent.click(screen.getByRole('button', { name: /Salvar alterações/i }));

    await waitFor(() => {
      expect(saveItem).toHaveBeenCalled();
      const submittedForm = vi.mocked(saveItem).mock.calls[0][1] as FormData;
      expect(submittedForm.get('locationCountry')).toBe('China');
      expect(submittedForm.get('locationState')).toBe('');
      expect(submittedForm.get('locationCity')).toBe('Pequim');
    });
  });
});
