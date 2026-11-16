// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MediaType } from '@/generated/prisma';
import { BulkDownloadButton } from '../bulk-download-button';
import type { BulkDownloadItem, BulkDownloadCollection } from '../bulk-download-modal';

describe('BulkDownloadButton & BulkDownloadModal', () => {
  const mockItems: BulkDownloadItem[] = [
    {
      id: 'item-1',
      title: 'Fotografia Histórica 1988',
      type: MediaType.IMAGEM,
      coverUrl: 'https://example.com/foto1.jpg',
      files: [
        {
          id: 'file-1',
          url: 'https://example.com/foto1.jpg',
          fileName: 'foto1.jpg',
          mimeType: 'image/jpeg',
        },
      ],
    },
    {
      id: 'item-2',
      title: 'Manifesto Fundacional',
      type: MediaType.DOCUMENTO,
      coverUrl: null,
      files: [
        {
          id: 'file-2',
          url: 'https://example.com/manifesto.pdf',
          fileName: 'manifesto.pdf',
          mimeType: 'application/pdf',
        },
        {
          id: 'file-cover-hidden',
          url: 'https://example.com/custom-cover.jpg',
          fileName: '$$custom_cover$$',
          caption: '$$custom_cover$$',
          mimeType: 'image/jpeg',
        },
      ],
    },
  ];

  const mockCollections: BulkDownloadCollection[] = [
    {
      id: 'col-1',
      title: 'Coleção Congressos',
      coverUrl: null,
      items: mockItems,
    },
  ];

  beforeEach(() => {
    vi.restoreAllMocks();
    if (typeof URL.createObjectURL !== 'function') {
      URL.createObjectURL = vi.fn(() => 'blob:mock-zip');
    } else {
      vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-zip');
    }
    if (typeof URL.revokeObjectURL !== 'function') {
      URL.revokeObjectURL = vi.fn();
    } else {
      vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    }
  });

  it('não renderiza o botão quando não há arquivos baixáveis', () => {
    const { container } = render(
      <BulkDownloadButton
        mode="collection"
        title="Coleção Vazia"
        items={[{ id: 'i0', title: 'Sem arquivos', type: MediaType.IMAGEM, files: [] }]}
      />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('abre o modal da coleção, filtra por tipo de mídia, alterna seleção e gera o pacote .zip', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      arrayBuffer: async () => new TextEncoder().encode('conteudo-binario').buffer,
    });
    vi.stubGlobal('fetch', fetchMock);
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    render(
      <BulkDownloadButton
        mode="collection"
        title="Coleção Memória"
        items={mockItems}
      />,
    );

    const openBtn = screen.getByRole('button', { name: /Baixar Mídias da Coleção/i });
    fireEvent.click(openBtn);

    expect(screen.getByText('Download em Massa da Coleção')).toBeDefined();
    expect(screen.getByText('Fotografia Histórica 1988')).toBeDefined();
    expect(screen.getByText('Manifesto Fundacional')).toBeDefined();

    // Filtra apenas por Documentos e Livros
    fireEvent.click(screen.getByRole('button', { name: 'Documentos e Livros' }));
    expect(screen.queryByText('Fotografia Histórica 1988')).toBeNull();
    expect(screen.getByText('Manifesto Fundacional')).toBeDefined();

    // Clica em Baixar Selecionados (.zip)
    const downloadBtn = screen.getByRole('button', { name: /Baixar Selecionados \(\.zip\)/i });
    fireEvent.click(downloadBtn);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith('https://example.com/manifesto.pdf');
      expect(clickSpy).toHaveBeenCalled();
    });
  });

  it('funciona no modo agrupamento (group) exibindo coleções e contagem de itens/arquivos', () => {
    render(
      <BulkDownloadButton
        mode="group"
        title="Agrupamento Histórico"
        collections={mockCollections}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Download em Massa/i }));
    expect(screen.getByText('Download em Massa do Agrupamento')).toBeDefined();
    expect(screen.getByText('Coleção Congressos')).toBeDefined();
    expect(screen.getByText(/2 itens • 2 arquivos/i)).toBeDefined();
  });
});

