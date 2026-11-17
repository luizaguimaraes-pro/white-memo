// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { VideoCategoryClient, VideoPlayerModal } from '../video-player-modal';

const pushMock = vi.fn();
let currentSearchParams = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => currentSearchParams,
}));

function makeVideos(prefix: string, count: number) {
  return Array.from({ length: count }, (_, idx) => ({
    id: `${prefix}-${idx + 1}`,
    title: `${prefix} Vídeo ${idx + 1}`,
    thumbnailUrl: 'https://example.com/thumb.jpg',
    videoSource: 'EXTERNAL_EMBED' as const,
    embedId: 'abc123',
    embedPlatform: 'YOUTUBE' as const,
  }));
}

describe('VideoCategoryClient — Isolamento de Modais entre Seções', () => {
  beforeEach(() => {
    pushMock.mockReset();
    currentSearchParams = new URLSearchParams();
  });

  it('usa o slug da seção quando a categoria não tem subtítulo e possui slug genérico "nova-categoria", evitando abrir modais de outras seções', () => {
    render(
      <div>
        <VideoCategoryClient
          section={{
            type: 'video-category',
            title: 'Filmes',
            slug: 'filmes',
            maxVisibleVideos: 8,
            categories: [
              {
                id: 'cat-filmes',
                categoryTitle: '',
                slug: 'nova-categoria',
                items: makeVideos('Filmes', 3),
              },
            ],
          }}
        />
        <VideoCategoryClient
          section={{
            type: 'video-category',
            title: 'Documentários',
            slug: 'documentarios',
            maxVisibleVideos: 8,
            categories: [
              {
                id: 'cat-docs',
                categoryTitle: '',
                slug: 'nova-categoria',
                items: makeVideos('Documentários', 6),
              },
            ],
          }}
        />
        <VideoCategoryClient
          section={{
            type: 'video-category',
            title: 'Seminários/Debates',
            slug: 'seminarios-debates',
            maxVisibleVideos: 8,
            categories: [
              {
                id: 'cat-sem',
                categoryTitle: '',
                slug: 'nova-categoria',
                items: makeVideos('Seminários', 13),
              },
            ],
          }}
        />
      </div>,
    );

    const verMaisBtn = screen.getByRole('button', { name: /Ver mais vídeos/i });
    fireEvent.click(verMaisBtn);

    expect(pushMock).toHaveBeenCalledWith(
      '/?view_category=seminarios-debates&page=1',
      { scroll: false },
    );

    // Apenas o modal de Seminários/Debates deve estar aberto (não Documentários nem Filmes)
    expect(screen.getByPlaceholderText('Pesquisar vídeos...')).toBeDefined();
    expect(screen.getAllByPlaceholderText('Pesquisar vídeos...')).toHaveLength(1);
  });

  it('renderiza links rastreáveis /item/<slug> nos cards de vídeo da Home preservando abertura em modal', () => {
    render(
      <VideoCategoryClient
        videoHrefs={{ 'Filmes-1': '/item/filme-historico-1' }}
        section={{
          type: 'video-category',
          title: 'Filmes',
          slug: 'filmes',
          maxVisibleVideos: 8,
          categories: [
            {
              id: 'cat-filmes',
              categoryTitle: '',
              slug: 'filmes',
              items: makeVideos('Filmes', 2),
            },
          ],
        }}
      />,
    );

    const links = screen.getAllByRole('link');
    expect(links.some((a) => a.getAttribute('href') === '/item/filme-historico-1')).toBe(true);
  });

  it('trava scroll em html e body ao abrir VideoPlayerModal e libera ao desmontar (sem scroll duplo)', () => {
    const onClose = vi.fn();
    const { unmount } = render(
      <VideoPlayerModal
        video={{
          id: 'vid-1',
          title: 'Campanha Teste',
          thumbnailUrl: '/api/media/legacy/thumbs/a.webp',
          videoSource: 'EXTERNAL_EMBED',
          embedId: 'xyz',
          embedPlatform: 'OTHER',
        }}
        onClose={onClose}
      />,
    );

    expect(document.documentElement.style.overflow).toBe('hidden');
    expect(document.body.style.overflow).toBe('hidden');

    unmount();

    expect(document.documentElement.style.overflow).toBe('');
    expect(document.body.style.overflow).toBe('');
  });
});

