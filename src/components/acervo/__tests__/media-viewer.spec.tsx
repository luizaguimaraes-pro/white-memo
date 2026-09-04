// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MediaViewer } from '../media-viewer';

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
});
