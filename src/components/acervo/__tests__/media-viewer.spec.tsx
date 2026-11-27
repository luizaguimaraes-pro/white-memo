// @vitest-environment jsdom
import { useState } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MediaViewer } from '../media-viewer';
import { MediaType } from '@/generated/prisma';
import { MediaViewMode } from '@/components/book-reader/types';
import { isBookReadableAsset } from '@/lib/constants';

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

  it('quando o item é do tipo LIVRO, exibe botões de alternância para Modo Padrão e Modo Livro no desktop', () => {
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

    // Para LIVRO em desktop, deve exibir a barra com Modo Padrão e Modo Livro (Flipbook)
    expect(screen.getByRole('button', { name: /modo padrão/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /modo livro \(flipbook\)/i })).toBeInTheDocument();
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

  it('exibe e permite ocultar/reexibir a legenda dedicada no modo de tela cheia (lightbox)', () => {
    const filesWithCaptionAndCredit = [
      {
        id: 'file-cap-1',
        url: 'https://exemplo.org/foto-1.jpg',
        caption: 'Registro fotográfico da solenidade de abertura',
        credit: 'Acervo Histórico Nacional',
        mimeType: 'image/jpeg',
        fileName: 'foto-1.jpg',
      },
    ];

    render(
      <MediaViewer
        files={filesWithCaptionAndCredit}
        itemTitle="Solenidade Histórica"
      />
    );

    fireEvent.click(screen.getByTitle(/ver em tela cheia/i));

    const modal = screen.getByRole('dialog', { name: /visualizador em tela cheia/i });
    expect(modal).toBeInTheDocument();

    // Legenda e crédito visíveis dentro do modal
    expect(modal).toHaveTextContent('Registro fotográfico da solenidade de abertura');
    expect(modal).toHaveTextContent('Foto / Arquivo: Acervo Histórico Nacional');

    // Alterna visibilidade da legenda pelo botão dedicado
    const toggleBtn = screen.getByRole('button', { name: /ocultar legenda/i });
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(toggleBtn);

    expect(modal).toBeInTheDocument();
    expect(modal).not.toHaveTextContent('Registro fotográfico da solenidade de abertura');

    const showBtn = screen.getByRole('button', { name: /ver legenda/i });
    expect(showBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(showBtn);

    expect(modal).toHaveTextContent('Registro fotográfico da solenidade de abertura');
  });

  it('exibe estado amigável de "Mídia indisponível" quando a imagem falha ao carregar', () => {
    const brokenFiles = [
      {
        id: 'file-broken-1',
        url: 'https://exemplo.org/inexistente.jpg',
        caption: 'Foto ausente no storage',
        mimeType: 'image/jpeg',
        fileName: 'inexistente.jpg',
      },
    ];

    render(
      <MediaViewer
        files={brokenFiles}
        itemTitle="Item com Mídia Ausente"
      />
    );

    const img = document.querySelector('img[src="https://exemplo.org/inexistente.jpg"]') as HTMLImageElement;
    expect(img).toBeTruthy();
    fireEvent.error(img);

    expect(screen.getByRole('status', { name: /mídia indisponível/i })).toBeInTheDocument();
    expect(screen.getByText('Mídia indisponível')).toBeInTheDocument();
    expect(screen.queryByTitle(/ver em tela cheia/i)).not.toBeInTheDocument();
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

  it('não exibe botões de alternância para Modo Livro quando o item tem múltiplas imagens (galeria de fotos)', () => {
    // Simula tela desktop (1280px)
    window.innerWidth = 1280;
    window.innerHeight = 800;

    render(
      <MediaViewer
        files={mockImageFiles}
        itemTitle="Galeria de Fotos"
        mediaType={MediaType.IMAGEM}
      />
    );

    // Para tipo IMAGEM com múltiplas fotos, não deve exibir a opção "Modo Livro (Flipbook)" nem "Modo Padrão"
    expect(screen.queryByRole('button', { name: /modo padrão/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /modo livro \(flipbook\)/i })).toBeNull();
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

  it('respeita a ordem dos arquivos quando o item possui imagens e documento anexado, iniciando no índice 0', () => {
    const mixedFilesWithPdfAtEnd = [
      {
        id: 'img-1',
        url: 'https://example.com/foto-capa.jpg',
        thumbnailUrl: 'https://example.com/foto-capa-thumb.jpg',
        caption: 'Foto de Capa do Acervo',
        mimeType: 'image/jpeg',
        fileName: 'foto-capa.jpg',
      },
      {
        id: 'img-2',
        url: 'https://example.com/foto-secundaria.jpg',
        thumbnailUrl: null,
        caption: 'Segunda Foto',
        mimeType: 'image/jpeg',
        fileName: 'foto-secundaria.jpg',
      },
      {
        id: 'pdf-doc',
        url: '/api/media/acervos/discurso.pdf',
        thumbnailUrl: null,
        caption: 'Discurso em PDF',
        mimeType: 'application/pdf',
        fileName: 'discurso.pdf',
      },
    ];

    const { container } = render(
      <MediaViewer
        files={mixedFilesWithPdfAtEnd}
        itemTitle="Homenagem e Discurso"
        mediaType={MediaType.DOCUMENTO}
      />
    );

    // Deve abrir na primeira imagem (ordem definida pelo curador) e NÃO pular direto para o PDF
    const mainImg = container.querySelector('img[src="https://example.com/foto-capa.jpg"]');
    expect(mainImg).toBeTruthy();

    // Contador deve indicar o primeiro arquivo
    expect(screen.getByText('1 de 3')).toBeInTheDocument();

    // Ao clicar na terceira miniatura (o PDF), deve carregar o DocumentReader
    const thumbButtons = screen.getAllByRole('button', { name: /ver arquivo/i });
    fireEvent.click(thumbButtons[2]);

    expect(screen.getByText('3 de 3')).toBeInTheDocument();
    expect(screen.getByTitle(/abrir arquivo pdf original em nova aba/i)).toBeInTheDocument();
  });

  it('respeita initialFileId quando fornecido para abrir diretamente em um arquivo específico', () => {
    const mixedFiles = [
      {
        id: 'img-1',
        url: 'https://example.com/foto-1.jpg',
        caption: 'Foto 1',
        mimeType: 'image/jpeg',
        fileName: 'foto-1.jpg',
      },
      {
        id: 'pdf-1',
        url: '/api/media/acervos/doc.pdf',
        caption: 'PDF Específico',
        mimeType: 'application/pdf',
        fileName: 'doc.pdf',
      },
    ];

    render(
      <MediaViewer
        files={mixedFiles}
        itemTitle="Item com Busca"
        mediaType={MediaType.DOCUMENTO}
        initialFileId="pdf-1"
      />
    );

    expect(screen.getByText('2 de 2')).toBeInTheDocument();
    expect(screen.getByTitle(/abrir arquivo pdf original em nova aba/i)).toBeInTheDocument();
  });

  it('exibe barra superior de navegação com pílulas rápidas (Fotos, Doc 1, Doc 2) e miniaturas padronizadas (DOC 1, DOC 2)', () => {
    const multiDocAndImages = [
      {
        id: 'img-1',
        url: 'https://example.com/foto-1.jpg',
        thumbnailUrl: 'https://example.com/foto-1-thumb.jpg',
        caption: 'Foto da Cerimônia',
        mimeType: 'image/jpeg',
        fileName: 'foto-1.jpg',
      },
      {
        id: 'pdf-1',
        url: '/api/media/acervos/discurso-1.pdf',
        thumbnailUrl: '/generic_image_asset.jpeg',
        caption: 'Primeiro Discurso',
        mimeType: 'application/pdf',
        fileName: 'discurso-1.pdf',
      },
      {
        id: 'pdf-2',
        url: '/api/media/acervos/discurso-2.pdf',
        thumbnailUrl: '/generic_image_asset.jpeg',
        caption: 'Segundo Discurso',
        mimeType: 'application/pdf',
        fileName: 'discurso-2.pdf',
      },
    ];

    const { container } = render(
      <MediaViewer
        files={multiDocAndImages}
        itemTitle="Homenagem com Múltiplos Documentos"
        mediaType={MediaType.DOCUMENTO}
      />
    );

    // 1. Barra superior mostra indicador inicial "Item 1 de 3" e "Foto 1 de 1"
    expect(screen.getByText('Item 1 de 3')).toBeInTheDocument();
    expect(screen.getByText('Foto 1 de 1')).toBeInTheDocument();

    // 2. Pílulas de acesso rápido visíveis
    const pillFotos = screen.getByRole('button', { name: /ir para fotos/i });
    const pillDoc1 = screen.getByRole('button', { name: /ir para doc 1/i });
    const pillDoc2 = screen.getByRole('button', { name: /ir para doc 2/i });
    expect(pillFotos).toBeInTheDocument();
    expect(pillDoc1).toBeInTheDocument();
    expect(pillDoc2).toBeInTheDocument();

    // 3. Miniaturas de PDFs com "/generic_image_asset.jpeg" usam card padronizado DOC 1 e DOC 2 em vez da imagem genérica
    expect(container.querySelector('img[src="/generic_image_asset.jpeg"]')).toBeNull();
    expect(screen.getByText('DOC 1')).toBeInTheDocument();
    expect(screen.getByText('DOC 2')).toBeInTheDocument();

    // 4. Ao clicar na pílula "Doc 2", pula direto para o segundo documento (Item 3 de 3 — Documento 2 de 2)
    fireEvent.click(pillDoc2);
    expect(screen.getByText('Item 3 de 3')).toBeInTheDocument();
    expect(screen.getByText('Documento 2 de 2')).toBeInTheDocument();

    // 5. Botões Anterior e Próximo da barra superior trocam o documento sem rolar até o fim
    const prevTopBtn = screen.getByRole('button', { name: /mídia anterior/i });
    fireEvent.click(prevTopBtn);
    expect(screen.getByText('Item 2 de 3')).toBeInTheDocument();
    expect(screen.getByText('Documento 1 de 2')).toBeInTheDocument();
  });

  it('em itens DOCUMENTO com imagem de capa + PDF, abre e exibe o PDF no Modo Livro sem tentar renderizar .pdf como imagem', () => {
    window.innerWidth = 1280;
    window.innerHeight = 800;

    const coverPlusPdfFiles = [
      {
        id: 'cover-png',
        url: '/api/uploads/capa-manifesto.png',
        thumbnailUrl: '/api/uploads/capa-manifesto.png',
        caption: '',
        mimeType: 'image/png',
        fileName: 'capa-manifesto.png',
      },
      {
        id: 'doc-pdf',
        url: '/api/uploads/manifesto-institucional.pdf',
        thumbnailUrl: '/generic_image_asset.jpeg',
        caption: '',
        mimeType: 'application/pdf',
        fileName: 'manifesto-institucional.pdf',
      },
    ];

    const { container } = render(
      <MediaViewer
        files={coverPlusPdfFiles}
        itemTitle="Manifesto e Programa Institucional"
        mediaType={MediaType.DOCUMENTO}
        viewMode={MediaViewMode.BOOK}
      />,
    );

    // Deve priorizar o PDF no Modo Livro e exibir os indicadores do documento
    expect(screen.getByText('Item 2 de 2')).toBeInTheDocument();
    expect(screen.getByText('Documento PDF')).toBeInTheDocument();
    expect(screen.getByTitle(/abrir arquivo pdf original em nova aba/i)).toHaveAttribute(
      'href',
      '/api/uploads/manifesto-institucional.pdf',
    );
    // Nunca pode existir <img> apontando para .pdf como "Página 2" dentro do leitor
    expect(container.querySelector('img[src="/api/uploads/manifesto-institucional.pdf"]')).toBeNull();
  });

  it('mantém o botão Modo Livro disponível para retornar após alternar para Modo Padrão', () => {
    window.innerWidth = 1280;
    window.innerHeight = 800;

    const docFiles = [
      {
        id: 'doc-pdf',
        url: '/api/uploads/anais-congresso.pdf',
        thumbnailUrl: null,
        caption: 'Anais',
        mimeType: 'application/pdf',
        fileName: 'anais-congresso.pdf',
      },
    ];

    function ControlledWrapper() {
      const [mode, setMode] = useState<MediaViewMode>(MediaViewMode.BOOK);
      return (
        <MediaViewer
          files={docFiles}
          itemTitle="Anais do Congresso"
          mediaType={MediaType.DOCUMENTO}
          viewMode={mode}
          onViewModeChange={setMode}
          allowBookMode
        />
      );
    }

    render(<ControlledWrapper />);

    const stdBtn = screen.getByRole('button', { name: /modo padrão/i });
    const bookBtn = screen.getByRole('button', { name: /modo livro/i });
    expect(stdBtn).toBeInTheDocument();
    expect(bookBtn).toBeInTheDocument();

    fireEvent.click(stdBtn);
    expect(screen.getByRole('button', { name: /modo livro/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /modo livro/i }));
    expect(screen.getByRole('button', { name: /modo padrão/i })).toBeInTheDocument();
  });

  it('nunca classifica itens IMAGEM ou DOCUMENTO sem PDF como elegíveis a Modo Livro em isBookReadableAsset', () => {
    expect(
      isBookReadableAsset({
        title: 'Encerramento do XV Congresso Nacional',
        type: MediaType.IMAGEM,
        collections: [{ collection: { slug: 'congresso-nacional' } }],
        files: [{ mimeType: 'image/jpeg', fileName: 'foto.jpg', url: '/uploads/foto.jpg' }],
      }),
    ).toBe(false);

    expect(
      isBookReadableAsset({
        title: 'Anais Fotográficos do Congresso',
        type: MediaType.DOCUMENTO,
        collections: [{ collection: { slug: 'anais-congresso' } }],
        files: [{ mimeType: 'image/jpeg', fileName: 'foto.jpg', url: '/uploads/foto.jpg' }],
      }),
    ).toBe(false);

    expect(
      isBookReadableAsset({
        title: 'Anais em PDF',
        type: MediaType.DOCUMENTO,
        collections: [{ collection: { slug: 'anais-congresso' } }],
        files: [{ mimeType: 'application/pdf', fileName: 'anais.pdf', url: '/uploads/anais.pdf' }],
      }),
    ).toBe(true);

    expect(
      isBookReadableAsset({
        title: 'Relatório Práxis',
        type: MediaType.LIVRO,
      }),
    ).toBe(true);
  });
});


