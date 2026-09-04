// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DownloadManager } from '../download-manager';

describe('DownloadManager', () => {
  const mockFiles = [
    {
      id: 'f1',
      url: 'https://example.com/foto1.jpg',
      fileName: 'foto1.jpg',
      thumbnailUrl: 'https://example.com/thumb1.jpg',
      caption: 'Foto 1',
      mimeType: 'image/jpeg',
    },
    {
      id: 'f2',
      url: 'https://example.com/video.mp4',
      fileName: 'video.mp4',
      thumbnailUrl: null,
      caption: 'Vídeo 1',
      mimeType: 'video/mp4',
    },
  ];

  it('renderiza o placeholder de vídeo quando o arquivo de vídeo não possui thumbnailUrl', () => {
    const { container } = render(
      <DownloadManager files={mockFiles} itemTitle="Item Teste" />
    );

    // Não deve tentar renderizar tag img com o arquivo .mp4 como source
    const mp4Img = container.querySelector('img[src="https://example.com/video.mp4"]');
    expect(mp4Img).toBeNull();

    // Deve renderizar a badge VID do placeholder
    expect(screen.getByText('VID')).toBeDefined();
  });
});
