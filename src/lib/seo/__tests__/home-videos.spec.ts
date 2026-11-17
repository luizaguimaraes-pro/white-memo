import { describe, it, expect, vi, beforeEach } from 'vitest';

const db = vi.hoisted(() => ({
  prisma: {
    item: {
      findMany: vi.fn(),
    },
  },
}));

vi.mock('@/lib/db', () => ({ ...db }));

import { resolveHomeVideoIndexing } from '../home-videos';
import type { PageSection } from '@/lib/brand/contract';

describe('resolveHomeVideoIndexing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('vincula vídeos da Home por ID normalizado do YouTube/Vimeo mesmo com formatos de URL diferentes', async () => {
    db.prisma.item.findMany.mockResolvedValue([
      {
        slug: 'campanha-yt-abc',
        title: 'Título diferente no banco',
        description: 'Descrição do banco',
        embedUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        publishedAt: new Date('2026-10-01T10:00:00.000Z'),
        createdAt: new Date('2026-10-01T10:00:00.000Z'),
        updatedAt: new Date('2026-10-01T10:00:00.000Z'),
        files: [],
      },
      {
        slug: 'entrevista-vimeo-1',
        title: 'Entrevista Vimeo',
        description: null,
        embedUrl: 'https://vimeo.com/987654321',
        publishedAt: null,
        createdAt: new Date('2026-10-02T10:00:00.000Z'),
        updatedAt: new Date('2026-10-02T10:00:00.000Z'),
        files: [
          {
            url: '/api/media/thumbs/vimeo-cover.jpg',
            thumbnailUrl: '/api/media/thumbs/vimeo-cover.jpg',
            mimeType: 'image/jpeg',
            fileName: 'vimeo-cover.jpg',
          },
        ],
      },
    ]);

    const sections: PageSection[] = [
      {
        type: 'video-category',
        title: 'Vídeos',
        categories: [
          {
            id: 'cat-1',
            categoryTitle: 'Campanhas',
            items: [
              {
                id: 'v-yt',
                title: 'Campanha Histórica',
                thumbnailUrl: '',
                videoSource: 'EXTERNAL_EMBED',
                embedId: 'https://youtu.be/dQw4w9WgXcQ',
                embedPlatform: 'YOUTUBE',
              },
              {
                id: 'v-vimeo',
                title: 'Entrevista Vimeo',
                thumbnailUrl: '',
                videoSource: 'EXTERNAL_EMBED',
                embedId: 'https://player.vimeo.com/video/987654321',
                embedPlatform: 'VIMEO',
              },
            ],
          },
        ],
      },
    ];

    const result = await resolveHomeVideoIndexing(sections, 'https://memo.exemplo.org');

    expect(result.hrefMap).toEqual({
      'v-yt': '/item/campanha-yt-abc',
      'v-vimeo': '/item/entrevista-vimeo-1',
    });

    expect(result.videos).toHaveLength(2);
    expect(result.videos[0]).toMatchObject({
      slug: 'campanha-yt-abc',
      href: '/item/campanha-yt-abc',
      embedUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
      thumbnailUrl: 'https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
    });
    expect(result.videos[1]).toMatchObject({
      slug: 'entrevista-vimeo-1',
      href: '/item/entrevista-vimeo-1',
      embedUrl: 'https://player.vimeo.com/video/987654321',
      thumbnailUrl: 'https://memo.exemplo.org/api/media/thumbs/vimeo-cover.jpg',
    });
  });

  it('emite contentUrl absoluto para uploads nativos e preserva vídeos ainda não sincronizados no banco', async () => {
    db.prisma.item.findMany.mockResolvedValue([]);

    const sections: PageSection[] = [
      {
        type: 'video-carousel',
        title: 'Destaques',
        items: [
          {
            id: 'native-1',
            title: 'Documentário Nativo',
            description: 'Arquivo MP4 hospedado no portal.',
            thumbnailUrl: '/api/media/videos/doc-capa.webp',
            videoSource: 'NATIVE_UPLOAD',
            videoUrl: '/api/media/videos/doc.mp4',
          },
        ],
      },
    ];

    const result = await resolveHomeVideoIndexing(sections, 'https://memo.exemplo.org', '/');

    expect(result.hrefMap).toEqual({});
    expect(result.videos).toHaveLength(1);
    expect(result.videos[0]).toEqual({
      id: 'native-1',
      slug: 'native-1',
      href: '/?video=native-1',
      title: 'Documentário Nativo',
      description: 'Arquivo MP4 hospedado no portal.',
      thumbnailUrl: 'https://memo.exemplo.org/api/media/videos/doc-capa.webp',
      embedUrl: undefined,
      contentUrl: 'https://memo.exemplo.org/api/media/videos/doc.mp4',
      uploadDate: '2026-01-01T00:00:00.000Z',
    });
  });
});
