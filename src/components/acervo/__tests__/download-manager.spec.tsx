// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { DownloadManager } from '../download-manager';

describe('DownloadManager', () => {
  const mockFiles = [
    {
      id: 'f1',
      url: 'https://example.com/foto1.jpg',
      fileName: 'asset-1773769320993-441154385.jpg',
      thumbnailUrl: 'https://example.com/thumb1.jpg',
      caption: 'Ao microfone, representante institucional',
      mimeType: 'image/jpeg',
    },
    {
      id: 'f2',
      url: 'https://example.com/video.mp4',
      fileName: 'asset-1773769320998-368383707.mp4',
      thumbnailUrl: null,
      caption: null,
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

  it('não exibe nomes técnicos de arquivo (asset-*) no modo grade nem no modo lista', () => {
    render(<DownloadManager files={mockFiles} itemTitle="Item Teste" />);

    // Modo Grade (padrão com 2 arquivos e legenda curta)
    expect(screen.getByText('Ao microfone, representante institucional')).toBeDefined();
    expect(screen.getByText('Arquivo 2')).toBeDefined();
    expect(screen.queryByText(/asset-1773769320993/i)).toBeNull();
    expect(screen.queryByText(/asset-1773769320998/i)).toBeNull();

    // Alterna para Modo Lista e confirma ausência de nomes técnicos
    fireEvent.click(screen.getByRole('button', { name: 'Modo Lista' }));
    expect(screen.getByText('Ao microfone, representante institucional')).toBeDefined();
    expect(screen.getByText('Arquivo 2')).toBeDefined();
    expect(screen.queryByText(/asset-1773769320993/i)).toBeNull();
    expect(screen.queryByText(/asset-1773769320998/i)).toBeNull();
  });
});
