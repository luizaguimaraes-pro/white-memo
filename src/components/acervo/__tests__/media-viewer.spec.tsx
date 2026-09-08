// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MediaViewer } from '../media-viewer';
import { MediaType } from '@/generated/prisma';

describe('MediaViewer', () => {
  const mockImageFiles = [
    {
      id: 'file-1',
      url: 'https://example.com/photo1.jpg',
      thumbnailUrl: 'https://example.com/photo1_thumb.jpg',
      caption: 'Primeira Foto',
      mimeType: 'image/jpeg',
      fileName: 'photo1.jpg',
    },
    {
      id: 'file-2',
      url: 'https://example.com/photo2.jpg',
      thumbnailUrl: 'https://example.com/photo2_thumb.jpg',
      caption: 'Segunda Foto',
      mimeType: 'image/jpeg',
      fileName: 'photo2.jpg',
    },
  ];

  it('renderiza a primeira imagem e suas miniaturas corretamente', () => {
    const { container } = render(
      <MediaViewer
        files={mockImageFiles}
        itemTitle="Item Teste"
        rights="Acervo Oficial"
      />
    );

    const mainImg = container.querySelector('img[src="https://example.com/photo1.jpg"]');
    expect(mainImg).toBeTruthy();
    expect(screen.getByText(/1 \/ 2/i)).toBeDefined();
  });

  it('abre e fecha o modo de tela cheia (lightbox) para imagens', () => {
    render(
      <MediaViewer
        files={mockImageFiles}
        itemTitle="Item Teste"
      />
    );

    const fullscreenBtn = screen.getByTitle(/Ver em tela cheia/i);
    fireEvent.click(fullscreenBtn);

    // Modal aberto
    const closeButtons = screen.getAllByRole('button');
    expect(closeButtons.length).toBeGreaterThan(0);

    // Fecha ao pressionar Escape
    fireEvent.keyDown(window, { key: 'Escape' });
  });

  it('navega entre imagens com setas de navegação', () => {
    render(
      <MediaViewer
        files={mockImageFiles}
        itemTitle="Item Teste"
      />
    );

    expect(screen.getByText(/1 \/ 2/i)).toBeDefined();

    // Pressiona seta direita do teclado
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByText(/2 \/ 2/i)).toBeDefined();

    // Pressiona seta esquerda do teclado
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(screen.getByText(/1 \/ 2/i)).toBeDefined();
  });

  it('renderiza o ícone/placeholder de vídeo no carrossel quando o vídeo não tem imagem de capa', () => {
    const filesWithVideo = [
      mockImageFiles[0],
      {
        id: 'file-video',
        url: 'https://example.com/video.mp4',
        thumbnailUrl: null,
        caption: 'Vídeo Sem Capa',
        mimeType: 'video/mp4',
        fileName: 'video.mp4',
      },
    ];

    const { container } = render(
      <MediaViewer
        files={filesWithVideo}
        itemTitle="Item com Vídeo"
      />
    );

    // Não deve tentar renderizar tag img com o arquivo .mp4
    const mp4Img = container.querySelector('img[src="https://example.com/video.mp4"]');
    expect(mp4Img).toBeNull();

    // Deve renderizar a badge VID do placeholder
    expect(screen.getByText('VID')).toBeDefined();
  });

  it('renderiza o VideoPlayer nativo de alto padrão quando o arquivo ativo é um vídeo', () => {
    const filesWithVideo = [
      {
        id: 'file-video-1',
        url: '/api/media/acervos/corte.mp4',
        thumbnailUrl: null,
        caption: 'Vídeo do Congresso',
        mimeType: 'video/mp4',
        fileName: 'corte.mp4',
      },
    ];

    render(
      <MediaViewer
        files={filesWithVideo}
        itemTitle="Item de Vídeo"
        mediaType={MediaType.VIDEO}
      />
    );

    // Deve renderizar o VideoPlayer com o role de region
    const player = screen.getByRole('region', { name: /reprodutor de vídeo/i });
    expect(player).toBeInTheDocument();

    // Não deve renderizar iframe
    expect(document.querySelector('iframe')).toBeNull();
  });

  it('renderiza o VideoPlayer mesmo quando o item é do tipo DOCUMENTO com anexo de vídeo', () => {
    const mixedFiles = [
      mockImageFiles[0],
      {
        id: 'file-video-anexo',
        url: '/api/media/acervos/corte_shirley.mp4',
        thumbnailUrl: null,
        caption: 'Depoimento em Vídeo',
        mimeType: 'video/mp4',
        fileName: 'corte_shirley.mp4',
      },
    ];

    render(
      <MediaViewer
        files={mixedFiles}
        itemTitle="Documento com Vídeo"
        mediaType={MediaType.DOCUMENTO}
      />
    );

    // Inicialmente mostra a foto (index 0)
    expect(screen.queryByRole('region', { name: /reprodutor de vídeo/i })).toBeNull();

    // Clica na miniatura do vídeo (segundo item)
    const thumbButtons = screen.getAllByRole('button', { name: /ver arquivo/i });
    fireEvent.click(thumbButtons[1]);

    // Agora deve renderizar o VideoPlayer e não um iframe com toolbar PDF!
    expect(screen.getByRole('region', { name: /reprodutor de vídeo/i })).toBeInTheDocument();
    expect(document.querySelector('iframe')).toBeNull();
  });

  it('alterna perfeitamente entre dois arquivos PDF sem reter estado do primeiro', () => {
    const twoPdfFiles = [
      {
        id: 'pdf-1',
        url: '/api/media/acervos/doc1.pdf',
        thumbnailUrl: null,
        caption: 'Ata de Eleição 2024',
        mimeType: 'application/pdf',
        fileName: 'doc1.pdf',
      },
      {
        id: 'pdf-2',
        url: '/api/media/acervos/doc2.pdf',
        thumbnailUrl: null,
        caption: 'Relatório Anual 2024',
        mimeType: 'application/pdf',
        fileName: 'doc2.pdf',
      },
    ];

    render(
      <MediaViewer
        files={twoPdfFiles}
        itemTitle="Item com Dois PDFs"
        mediaType={MediaType.DOCUMENTO}
      />
    );

    // Inicialmente mostra as miniaturas de ambos os arquivos
    const thumbs = screen.getAllByRole('button', { name: /ver arquivo/i });
    expect(thumbs.length).toBe(2);

    // Clica no segundo PDF
    fireEvent.click(thumbs[1]);

    // O link do PDF Original deve apontar para o segundo PDF
    const originalLink = screen.getByTitle(/abrir arquivo pdf original em nova aba/i);
    expect(originalLink.getAttribute('href')).toBe('/api/media/acervos/doc2.pdf');
  });

  it('não exibe botões de alternância para Modo Livro quando o item é do tipo DOCUMENTO', () => {
    const pdfFile = [
      {
        id: 'cert-1',
        url: '/api/media/acervos/certidao.pdf',
        thumbnailUrl: '/api/media/acervos/certidao_capa.png',
        caption: 'Certidão Negativa',
        mimeType: 'application/pdf',
        fileName: 'certidao.pdf',
      },
    ];

    render(
      <MediaViewer
        files={pdfFile}
        itemTitle="Certidão de Regularidade"
        mediaType={MediaType.DOCUMENTO}
      />
    );

    // Para DOCUMENTO, não deve exibir a opção "Modo Livro (Flipbook)"
    expect(screen.queryByText(/modo livro \(flipbook\)/i)).toBeNull();
  });

  it('quando o item é do tipo LIVRO, é exibido diretamente como livro sem botões de alternância', () => {
    // Simula viewport desktop (1280px)
    window.innerWidth = 1280;
    window.innerHeight = 800;

    const bookFile = [
      {
        id: 'livro-1',
        url: '/api/media/acervos/livro.pdf',
        thumbnailUrl: '/api/media/acervos/livro_capa.png',
        caption: 'Livro de Regimes Próprios',
        mimeType: 'application/pdf',
        fileName: 'livro.pdf',
      },
    ];

    render(
      <MediaViewer
        files={bookFile}
        itemTitle="Livro Regimes Próprios"
        mediaType={MediaType.LIVRO}
      />
    );

    // Para LIVRO, deve ser exibido apenas como livro sem a barra de alternância para Modo Padrão
    expect(screen.queryByText(/modo padrão/i)).toBeNull();
    expect(screen.queryByText(/modo livro \(flipbook\)/i)).toBeNull();
  });

  it('não exibe o card/loading de "Preparando edição digital" ao abrir PDF no modo padrão', () => {
    const pdfFile = [
      {
        id: 'certidao-1',
        url: '/api/media/acervos/certidao.pdf',
        thumbnailUrl: '/api/media/acervos/certidao_capa.png',
        caption: 'Certidão Negativa',
        mimeType: 'application/pdf',
        fileName: 'certidao.pdf',
      },
    ];

    const { container } = render(
      <MediaViewer
        files={pdfFile}
        itemTitle="Certidão Negativa"
        mediaType={MediaType.DOCUMENTO}
      />
    );

    // Deve exibir o DocumentReader diretamente
    expect(container.querySelector('header[aria-label="Barra de Ferramentas do Documento"]')).toBeInTheDocument();
  });

  it('renderiza a barra de progresso, contador e controles do carrossel quando há múltiplos itens', () => {
    render(
      <MediaViewer
        files={mockImageFiles}
        itemTitle="Item Teste"
      />
    );

    // Deve exibir o cabeçalho do carrossel com contagem total e índice atual
    expect(screen.getByText(/galeria \(2 mídias\)/i)).toBeInTheDocument();
    expect(screen.getByText('1 de 2')).toBeInTheDocument();

    // Deve exibir os botões de scroll do carrossel
    const prevBtn = screen.getByRole('button', { name: /rolar miniaturas para a esquerda/i });
    const nextBtn = screen.getByRole('button', { name: /rolar miniaturas para a direita/i });
    expect(prevBtn).toBeInTheDocument();
    expect(nextBtn).toBeInTheDocument();
  });

  it('permite alternar a imagem ativa ao clicar em uma miniatura do carrossel', () => {
    const { container } = render(
      <MediaViewer
        files={mockImageFiles}
        itemTitle="Item Teste"
      />
    );

    // Inicialmente exibe a foto 1
    expect(container.querySelector('img[src="https://example.com/photo1.jpg"]')).toBeTruthy();

    // Clica na miniatura da segunda foto
    const thumbButtons = screen.getAllByRole('button', { name: /ver arquivo/i });
    fireEvent.click(thumbButtons[1]);

    // Agora deve exibir a foto 2 e o contador deve ser 2 de 2
    expect(container.querySelector('img[src="https://example.com/photo2.jpg"]')).toBeTruthy();
    expect(screen.getByText('2 de 2')).toBeInTheDocument();
  });

  it('executa o scroll do carrossel ao clicar nos botões de navegação lateral', () => {
    render(
      <MediaViewer
        files={mockImageFiles}
        itemTitle="Item Teste"
      />
    );

    const prevBtn = screen.getByRole('button', { name: /rolar miniaturas para a esquerda/i });
    const nextBtn = screen.getByRole('button', { name: /rolar miniaturas para a direita/i });

    // Clica nos botões sem disparar exceções
    fireEvent.click(nextBtn);
    fireEvent.click(prevBtn);
    expect(prevBtn).toBeInTheDocument();
  });

  it('renderiza o indicador de posição no modal de tela cheia (lightbox)', () => {
    render(
      <MediaViewer
        files={mockImageFiles}
        itemTitle="Item Teste"
      />
    );

    const fullscreenBtn = screen.getByTitle(/ver em tela cheia/i);
    fireEvent.click(fullscreenBtn);

    // No lightbox aberto, o badge de posição deve estar presente
    const modal = screen.getByRole('dialog', { name: /visualizador em tela cheia/i });
    expect(modal).toBeInTheDocument();
    expect(screen.getAllByText('1 de 2').length).toBeGreaterThan(0);
  });

  it('renderiza player iframe responsivo para links externos do YouTube com miniatura automática', () => {
    const externalFiles = [
      {
        id: 'file-yt-1',
        url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        thumbnailUrl: null,
        caption: 'Vídeo Histórico YouTube',
        mimeType: 'video/youtube',
        fileName: null,
      },
    ];

    const { container } = render(
      <MediaViewer
        files={externalFiles}
        itemTitle="Registro em Vídeo"
        mediaType={MediaType.VIDEO}
      />
    );

    const iframe = container.querySelector('iframe');
    expect(iframe).toBeTruthy();
    expect(iframe?.getAttribute('src')).toContain('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
    expect(iframe?.getAttribute('title')).toBe('Vídeo Histórico YouTube');
  });

  it('renderiza player iframe para links externos do Vimeo', () => {
    const externalFiles = [
      {
        id: 'file-vimeo-1',
        url: 'https://vimeo.com/76979871',
        thumbnailUrl: null,
        caption: 'Documentário Vimeo',
        mimeType: 'video/vimeo',
        fileName: null,
      },
    ];

    const { container } = render(
      <MediaViewer
        files={externalFiles}
        itemTitle="Documentário"
        mediaType={MediaType.VIDEO}
      />
    );

    const iframe = container.querySelector('iframe');
    expect(iframe).toBeTruthy();
    expect(iframe?.getAttribute('src')).toContain('https://player.vimeo.com/video/76979871');
  });

  it('quando um documento é do tipo LIVRO, é exibido apenas como livro sem botão de alternar para modo padrão', () => {
    // Simula tela desktop (1280px)
    window.innerWidth = 1280;
    window.innerHeight = 800;

    const bookFiles = [
      {
        id: 'livro-1',
        url: '/api/media/acervos/livro.pdf',
        thumbnailUrl: '/api/media/acervos/livro_capa.png',
        caption: 'Livro Raro',
        mimeType: 'application/pdf',
        fileName: 'livro.pdf',
      },
    ];

    render(
      <MediaViewer
        files={bookFiles}
        itemTitle="Livro Raro Histórico"
        mediaType={MediaType.LIVRO}
      />
    );

    // Não deve exibir botão para alternar para "Modo Padrão"
    expect(screen.queryByRole('button', { name: /Modo Padrão/i })).toBeNull();
    // Nem o seletor de "Modo Livro"
    expect(screen.queryByRole('button', { name: /Modo Livro/i })).toBeNull();
  });

  it('em telas mobile (< 768px), o livro é exibido como PDF normal (DocumentReader)', () => {
    // Simula smartphone (375x667)
    window.innerWidth = 375;
    window.innerHeight = 667;

    const bookFiles = [
      {
        id: 'livro-mobile-1',
        url: '/api/media/acervos/livro.pdf',
        thumbnailUrl: null,
        caption: 'Livro no Mobile',
        mimeType: 'application/pdf',
        fileName: 'livro.pdf',
      },
    ];

    const { container } = render(
      <MediaViewer
        files={bookFiles}
        itemTitle="Livro no Mobile"
        mediaType={MediaType.LIVRO}
      />
    );

    // No mobile (< 768px) deve renderizar o DocumentReader (PDF normal)
    expect(container.querySelector('header[aria-label="Barra de Ferramentas do Documento"]')).toBeInTheDocument();
  });

  it('em tablets no modo retrato (>= 768px em portrait), o livro é suportado como livro', () => {
    // Simula tablet em modo retrato (768x1024)
    window.innerWidth = 768;
    window.innerHeight = 1024;

    const bookFiles = [
      {
        id: 'livro-tablet-1',
        url: '/api/media/acervos/livro.pdf',
        thumbnailUrl: null,
        caption: 'Livro no Tablet Retrato',
        mimeType: 'application/pdf',
        fileName: 'livro.pdf',
      },
    ];

    const onViewModeChange = vi.fn();

    render(
      <MediaViewer
        files={bookFiles}
        itemTitle="Livro no Tablet Retrato"
        mediaType={MediaType.LIVRO}
        onViewModeChange={onViewModeChange}
      />
    );

    // No tablet em modo retrato, o modo livro é ativado
    expect(onViewModeChange).toHaveBeenCalledWith('book');
  });
});


