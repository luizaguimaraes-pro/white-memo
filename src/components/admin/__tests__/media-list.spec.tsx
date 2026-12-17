// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MediaList, type StoredMedia } from '../media-list';

vi.mock('@/hooks/use-body-scroll-lock', () => ({
  useBodyScrollLock: () => {},
  lockBodyScroll: () => {},
  unlockBodyScroll: () => {},
}));

let mockSearchParams = new URLSearchParams();
const mockReplace = vi.fn((url: string) => {
  const query = url.includes('?') ? url.split('?')[1] : '';
  mockSearchParams = new URLSearchParams(query);
});

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: vi.fn(),
  }),
  usePathname: () => '/admin/itens/cmtq45sn90000jgm75jf0z8ve',
  useSearchParams: () => mockSearchParams,
}));

describe('MediaList Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchParams = new URLSearchParams();
    // Mock global URL.createObjectURL
    if (!global.URL.createObjectURL) {
      global.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
    }
  });

  const mockItems: StoredMedia[] = [
    {
      id: 'media-1',
      url: '/api/media/acervos/foto1.jpg',
      thumbnailUrl: '/api/media/acervos/thumbs/foto1.webp',
      fileName: 'foto1.jpg',
      originalName: 'foto1.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 102400,
      checksum: 'abc123sha',
      caption: 'Primeira página',
    },
    {
      id: 'media-2',
      url: '/api/media/acervos/doc.pdf',
      thumbnailUrl: null,
      fileName: 'decreto.pdf',
      originalName: 'decreto.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 2048000,
      checksum: 'def456sha',
      caption: 'Decreto assinado',
    },
  ];

  it('renderiza o resumo de arquivos e métricas no topo', () => {
    render(
      <MediaList
        items={mockItems}
        orderName="ordem"
        captionPrefix="legenda:"
        removeName="remover"
      />
    );

    expect(screen.getByText(/2 arquivos/i)).toBeInTheDocument();
    expect(screen.getByText(/1 foto/i)).toBeInTheDocument();
    expect(screen.getByText(/1 doc\(s\)/i)).toBeInTheDocument();
  });

  it('permite alternar entre os modos Grade e Lista', () => {
    render(
      <MediaList
        items={mockItems}
        orderName="ordem"
        captionPrefix="legenda:"
        removeName="remover"
      />
    );

    const btnLista = screen.getByRole('button', { name: /Lista/i });
    const btnGrade = screen.getByRole('button', { name: /Grade/i });

    expect(btnGrade).toBeInTheDocument();
    expect(btnLista).toBeInTheDocument();

    // Clica para alternar para Lista
    fireEvent.click(btnLista);
    expect(document.querySelector('ul')).toBeInTheDocument();
    expect(screen.getByText('foto1.jpg')).toBeInTheDocument();

    // Clica para voltar para Grade
    fireEvent.click(btnGrade);
    expect(document.querySelector('ul')).not.toBeInTheDocument();
    expect(screen.getByText('foto1.jpg')).toBeInTheDocument();
  });

  it('permite selecionar todos os itens para remoção em massa', () => {
    const { container } = render(
      <MediaList
        items={mockItems}
        orderName="ordem"
        captionPrefix="legenda:"
        removeName="remover"
      />
    );

    const btnSelectAll = screen.getByText(/Selecionar todos para remoção/i);
    fireEvent.click(btnSelectAll);

    // Deve haver 2 hidden inputs com name="remover"
    const removeInputs = container.querySelectorAll('input[name="remover"]');
    expect(removeInputs.length).toBe(2);

    expect(screen.getByText(/Desmarcar todos/i)).toBeInTheDocument();
  });

  it('renderiza a indicação visual de Capa para o primeiro item e botão de Definir capa para documento sem imagem', () => {
    render(
      <MediaList
        items={mockItems}
        orderName="ordem"
        captionPrefix="legenda:"
        removeName="remover"
      />
    );

    // foto1 (imagem) na posição #1 tem indicador de capa
    expect(screen.getByText(/Capa do Acervo/i)).toBeInTheDocument();
    // decreto.pdf (documento) na posição #2 tem o botão de ação para "Definir capa"
    expect(screen.getAllByRole('button', { name: /Definir capa/i }).length).toBeGreaterThan(0);
  });

  it('permite que um documento receba uma imagem de capa e seja definido como capa do acervo', () => {
    const itemsComDoc: StoredMedia[] = [
      {
        id: 'media-doc',
        url: '/api/media/acervos/doc.pdf',
        thumbnailUrl: null,
        fileName: 'decreto.pdf',
        originalName: 'decreto.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 2048000,
        checksum: 'def456sha',
        caption: 'Decreto assinado',
      },
    ];

    const { container } = render(
      <MediaList
        items={itemsComDoc}
        orderName="ordem"
        captionPrefix="legenda:"
        removeName="remover"
      />
    );

    const fileInput = container.querySelector('input[name="capaDocumento:media-doc"]') as HTMLInputElement;
    expect(fileInput).toBeInTheDocument();

    const mockCoverFile = new File(['mock content'], 'capa-doc.jpg', { type: 'image/jpeg' });
    fireEvent.change(fileInput, { target: { files: [mockCoverFile] } });

    // Após atribuir a capa, o documento passa a ter o badge de Capa do Acervo e a opção de Remover capa
    expect(screen.getByText(/Capa do Acervo/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Remover imagem de capa/i })).toBeInTheDocument();

    // Ao remover a capa, volta ao estado anterior
    fireEvent.click(screen.getByRole('button', { name: /Remover imagem de capa/i }));
    expect(screen.getAllByRole('button', { name: /Definir capa/i }).length).toBeGreaterThan(0);
  });

  it('o botão Definir capa dispara o input de arquivo e não está envolvido por link de navegação', () => {
    const itemsComDoc: StoredMedia[] = [
      {
        id: 'media-doc',
        url: '/api/media/acervos/doc.pdf',
        thumbnailUrl: null,
        fileName: 'documentoAta.pdf',
        originalName: 'documentoAta.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 2048000,
        checksum: 'def456sha',
        caption: null,
      },
    ];

    const { container } = render(
      <MediaList
        items={itemsComDoc}
        orderName="ordem"
        captionPrefix="legenda:"
        removeName="remover"
      />
    );

    const fileInput = container.querySelector('input[name="capaDocumento:media-doc"]') as HTMLInputElement;
    const inputClickSpy = vi.spyOn(fileInput, 'click');

    const definirCapaBtns = screen.getAllByRole('button', { name: /Definir capa/i });
    expect(definirCapaBtns.length).toBeGreaterThan(0);

    // Clica no botão "Definir capa"
    fireEvent.click(definirCapaBtns[0]);
    expect(inputClickSpy).toHaveBeenCalled();

    // Garante que o placeholder do documento não é um link âncora que capturaria o clique
    const placeholder = container.querySelector('.select-none');
    expect(placeholder?.tagName.toLowerCase()).not.toBe('a');
  });

  it('exibe miniatura visual para documento com thumbnailUrl pré-existente e exibe badge de PDF', () => {
    const itemsComThumb: StoredMedia[] = [
      {
        id: 'media-pdf-thumb',
        url: '/api/media/acervos/declaracao.pdf',
        thumbnailUrl: '/api/media/acervos/thumbs/declaracao-capa.webp',
        fileName: 'declaracao.pdf',
        originalName: 'declaracao.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 1024000,
        checksum: 'xyz789sha',
        caption: 'Declaração oficial',
      },
    ];

    const { container } = render(
      <MediaList
        items={itemsComThumb}
        orderName="ordem"
        captionPrefix="legenda:"
        removeName="remover"
      />
    );

    // Deve renderizar a imagem da capa do PDF
    const img = container.querySelector('img[src="/api/media/acervos/thumbs/declaracao-capa.webp"]');
    expect(img).toBeInTheDocument();

    // Deve exibir o badge PDF sobre a capa
    expect(screen.getByText('PDF')).toBeInTheDocument();
  });

  it('abre o diálogo profissional de legenda ao clicar no trigger e atualiza a legenda do arquivo', () => {
    const { container } = render(
      <MediaList
        items={mockItems}
        orderName="ordem"
        captionPrefix="legenda:"
        removeName="remover"
      />
    );

    // O primeiro item já possui a legenda 'Primeira página'
    const captionPreview = screen.getByText(/["“]Primeira página["”]/i);
    expect(captionPreview).toBeInTheDocument();

    // Clica no trigger de legenda
    fireEvent.click(captionPreview.closest('button')!);

    // O diálogo de legenda deve abrir
    expect(screen.getByText('Definir Legenda do Documento')).toBeInTheDocument();
    const textarea = screen.getByRole('textbox', { name: /Texto da Legenda \/ Descrição Visual/i }) as HTMLTextAreaElement;
    expect(textarea.value).toBe('Primeira página');

    // Altera a legenda
    fireEvent.change(textarea, { target: { value: 'Registro fotográfico da fachada principal' } });

    // Clica em Aplicar Legenda
    const applyBtn = screen.getByRole('button', { name: /Aplicar Legenda/i });
    fireEvent.click(applyBtn);

    // O modal deve fechar e a nova legenda deve ser refletida no card e no hidden input
    expect(screen.queryByText('Definir Legenda do Documento')).toBeNull();
    expect(screen.getByText(/["“]Registro fotográfico da fachada principal["”]/i)).toBeInTheDocument();

    const hiddenInput = container.querySelector('input[name="legenda:media-1"]') as HTMLInputElement;
    expect(hiddenInput).toBeInTheDocument();
    expect(hiddenInput.value).toBe('Registro fotográfico da fachada principal');
  });

  it('exibe corretamente os metadados em linha sem quebras indesejadas no modo Lista', () => {
    render(
      <MediaList
        items={mockItems}
        orderName="ordem"
        captionPrefix="legenda:"
        removeName="remover"
      />
    );

    const btnLista = screen.getByRole('button', { name: /Lista/i });
    fireEvent.click(btnLista);

    // No modo lista, os tamanhos dos arquivos estão formatados com whitespace-nowrap
    expect(screen.getByText('100 KB')).toBeInTheDocument();
    expect(screen.getByText('2.0 MB')).toBeInTheDocument();
    expect(screen.getByText(/SHA: abc123sh/i)).toBeInTheDocument();
  });

  it('exibe todos os itens continuamente com barra de rolagem sem paginação preservando todos os hidden inputs', () => {
    // Cria um lote com 25 itens simulando grande acervo
    const manyItems: StoredMedia[] = Array.from({ length: 25 }, (_, i) => ({
      id: `file-${i + 1}`,
      url: `https://example.com/file-${i + 1}.jpg`,
      thumbnailUrl: null,
      fileName: `foto-${i + 1}.jpg`,
      mimeType: 'image/jpeg',
      sizeBytes: 1024 * 100,
      checksum: `sha${i + 1}`,
      caption: `Legenda da foto ${i + 1}`,
    }));

    const { container } = render(
      <MediaList
        items={manyItems}
        orderName="ordemArquivos"
        captionPrefix="legenda:"
        removeName="removerArquivo"
      />
    );

    // Não deve exibir controles de paginação
    expect(screen.queryByText(/pág\./i)).toBeNull();
    expect(screen.queryByRole('button', { name: /ir para a página 2/i })).toBeNull();

    // Todos os 25 itens devem estar visíveis simultaneamente para permitir reordenação livre
    expect(screen.getByText('foto-1.jpg')).toBeInTheDocument();
    expect(screen.getByText('foto-15.jpg')).toBeInTheDocument();
    expect(screen.getByText('foto-25.jpg')).toBeInTheDocument();

    // Deve estar dentro de um container rolável quando há mais de 16 itens
    const scrollContainer = screen.getByTestId('media-list-scroll');
    expect(scrollContainer.className).toContain('overflow-y-auto');

    // CRUCIAL: TODOS os 25 hidden inputs de legenda e ordem devem estar no DOM!
    expect(container.querySelectorAll('input[name^="legenda:"]').length).toBe(25);
    const orderInput = container.querySelector('input[name="ordemArquivos"]') as HTMLInputElement;
    expect(orderInput.value.split(',').length).toBe(25);
  });

  it('não aplica barra de rolagem interna quando há 16 itens ou menos', () => {
    const sixteenItems: StoredMedia[] = Array.from({ length: 16 }, (_, i) => ({
      id: `file-${i + 1}`,
      url: `https://example.com/file-${i + 1}.jpg`,
      thumbnailUrl: null,
      fileName: `foto-${i + 1}.jpg`,
      mimeType: 'image/jpeg',
      sizeBytes: 1024 * 50,
      checksum: `sha${i + 1}`,
      caption: null,
    }));

    render(
      <MediaList
        items={sixteenItems}
        orderName="ordemArquivos"
        captionPrefix="legenda:"
        removeName="removerArquivo"
      />
    );

    const scrollContainer = screen.getByTestId('media-list-scroll');
    expect(scrollContainer.className).not.toContain('overflow-y-auto');
  });

  it('permite adicionar vídeo externo por URL e serializa no input hidden externalMediaJson', () => {
    const { container } = render(
      <MediaList
        items={mockItems}
        orderName="ordemArquivos"
        captionPrefix="legenda:"
        removeName="removerArquivo"
      />
    );

    const addUrlBtn = screen.getByRole('button', { name: /\+ Adicionar por URL/i });
    fireEvent.click(addUrlBtn);

    // O modal abre
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    const urlInput = screen.getByPlaceholderText(/informe a url do vídeo ou transmissão/i);
    fireEvent.change(urlInput, { target: { value: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' } });

    const captionInput = screen.getByPlaceholderText(/informe o título ou legenda explicativa do vídeo/i);
    fireEvent.change(captionInput, { target: { value: 'Vídeo do Painel' } });

    const submitBtn = screen.getByRole('button', { name: /Adicionar Vídeo/i });
    fireEvent.click(submitBtn);

    // Deve aparecer na lista
    expect(screen.getByText('Vídeo do Painel')).toBeInTheDocument();
    expect(screen.getAllByText('YouTube').length).toBeGreaterThan(0);

    // Input hidden externalMediaJson deve conter a nova mídia serializada
    const jsonInput = container.querySelector('input[name="externalMediaJson"]') as HTMLInputElement;
    expect(jsonInput).toBeInTheDocument();
    const parsed = JSON.parse(jsonInput.value);
    expect(parsed.length).toBe(1);
    expect(parsed[0].url).toBe('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    expect(parsed[0].caption).toBe('Vídeo do Painel');
    expect(parsed[0].thumbnailUrl).toBe('https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg');

    // Novo vídeo externo deve entrar ao final da ordem, nunca furando a fila para 1º lugar
    const orderInput = container.querySelector('input[name="ordemArquivos"]') as HTMLInputElement;
    const ids = orderInput.value.split(',');
    expect(ids[0]).toBe('media-1');
    expect(ids[1]).toBe('media-2');
    expect(ids[2]).toMatch(/^external:/);
  });

  it('renderiza estado vazio convidativo quando items estiver vazio e permite adicionar vídeo', () => {
    render(
      <MediaList
        items={[]}
        orderName="ordemArquivos"
        captionPrefix="legenda:"
        removeName="removerArquivo"
      />
    );

    expect(screen.getByText(/Você também pode anexar vídeos/i)).toBeInTheDocument();
    const addBtn = screen.getByRole('button', { name: /\+ Adicionar por URL/i });
    fireEvent.click(addBtn);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('integra fotos novas (pendingItems) na grade e aceita arrastar arquivos direto sobre o álbum', () => {
    const onDropNewFiles = vi.fn();
    const { container } = render(
      <MediaList
        items={mockItems}
        pendingItems={[
          {
            id: 'novo:0',
            url: 'blob:nova-foto',
            thumbnailUrl: 'blob:nova-foto',
            fileName: 'nova-foto.jpg',
            originalName: 'nova-foto.jpg',
            mimeType: 'image/jpeg',
            sizeBytes: 1234,
            checksum: null,
            caption: null,
          },
        ]}
        orderName="ordemArquivos"
        captionPrefix="legenda:"
        removeName="removerArquivo"
        onDropNewFiles={onDropNewFiles}
      />
    );

    expect(screen.getByText('Novo')).toBeInTheDocument();
    const orderInput = container.querySelector('input[name="ordemArquivos"]') as HTMLInputElement;
    expect(orderInput.value).toBe('media-1,media-2,novo:0');

    // Soltar arquivo diretamente sobre a grade do álbum
    const file = new File(['img'], 'direto.jpg', { type: 'image/jpeg' });
    fireEvent.drop(orderInput.parentElement!, {
      dataTransfer: {
        types: ['Files'],
        files: [file],
      },
    });
    expect(onDropNewFiles).toHaveBeenCalledTimes(1);
  });

  it('não envia capaArquivo automaticamente quando o 1º arquivo é PDF sem capa e há foto depois (não reordena sozinho)', () => {
    const pdfFirstItems: StoredMedia[] = [
      {
        id: 'pdf-1',
        url: '/api/media/doc.pdf',
        thumbnailUrl: null,
        fileName: 'doc.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 2048,
        checksum: null,
        caption: 'Documento PDF',
      },
      {
        id: 'foto-2',
        url: '/api/media/foto.jpg',
        thumbnailUrl: '/api/media/foto.jpg',
        fileName: 'foto.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 1024,
        checksum: null,
        caption: 'Segunda foto',
      },
    ];

    const { container } = render(
      <MediaList
        items={pdfFirstItems}
        orderName="ordemArquivos"
        captionPrefix="legenda:"
        removeName="removerArquivo"
      />
    );

    const orderInput = container.querySelector('input[name="ordemArquivos"]') as HTMLInputElement;
    expect(orderInput.value).toBe('pdf-1,foto-2');

    // Sem clique explícito em "Definir como capa", capaArquivo não deve ser enviado para não puxar foto-2 para 1º lugar
    const coverInput = container.querySelector('input[name="capaArquivo"]');
    expect(coverInput).toBeNull();
  });

  it('exibe e persiste campos extras de metadados (evento, localização, data, pessoas e direitos) quando metadataPrefix é informado', () => {
    const { container } = render(
      <MediaList
        items={[mockItems[0]]}
        orderName="ordemAlbum"
        captionPrefix="albumLegenda:"
        metadataPrefix="albumMeta:"
        removeName="removerAlbum"
        showCover={false}
        coverName={null}
      />
    );

    // Abre modal de legenda e dados
    const trigger = screen.getByRole('button', { name: /Legenda e dados/i });
    fireEvent.click(trigger);

    fireEvent.change(screen.getByLabelText('Evento'), { target: { value: 'Seminário Nacional' } });
    fireEvent.change(screen.getByLabelText('Data'), { target: { value: '1998' } });
    fireEvent.change(screen.getByLabelText('País (opcional)'), { target: { value: 'Brasil' } });
    fireEvent.change(screen.getByLabelText(/Estado \(UF/i), { target: { value: 'DF' } });
    fireEvent.change(screen.getByLabelText(/Cidade/i), { target: { value: 'Brasília' } });
    fireEvent.change(screen.getByLabelText('Pessoas'), { target: { value: 'Ana Paula' } });
    fireEvent.change(screen.getByLabelText('Direitos autorais'), { target: { value: 'Acervo Público' } });

    fireEvent.click(screen.getByRole('button', { name: /Aplicar alterações/i }));

    const metaInput = container.querySelector('input[name="albumMeta:media-1"]') as HTMLInputElement;
    expect(metaInput).not.toBeNull();
    expect(JSON.parse(metaInput.value)).toEqual({
      event: 'Seminário Nacional',
      locationCountry: 'Brasil',
      locationState: 'DF',
      locationCity: 'Brasília',
      dateText: '1998',
      peopleText: 'Ana Paula',
      rights: 'Acervo Público',
    });
  });
});


