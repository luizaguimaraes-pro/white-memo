import { describe, it, expect, vi, beforeEach } from 'vitest';

const uploads = vi.hoisted(() => ({
  storeFiles: vi.fn(),
  downloadExternalImage: vi.fn(),
}));
vi.mock('@/lib/uploads', () => uploads);

import { ingestExternalImages, extractMediaUrls } from '../ingest';
import type { PageSection } from '@/lib/brand/contract';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('extractMediaUrls', () => {
  it('extrai URLs pertencentes ao escopo especificado', () => {
    const sections = [
      {
        type: 'hero',
        image: { src: '/api/media/pages/historia/hero/foto.jpg' },
      },
      {
        type: 'theme-cards',
        cards: [
          {
            title: 'Card 1',
            illustration: { src: '/api/media/pages/historia/cartoes/arte.svg' },
          },
          {
            title: 'Card 2',
            illustration: { src: '/api/media/home/cartoes/outra.svg' }, // outro escopo
          },
        ],
      },
    ];

    const urls = extractMediaUrls(sections, 'pages/historia');
    expect(urls.has('/api/media/pages/historia/hero/foto.jpg')).toBe(true);
    expect(urls.has('/api/media/pages/historia/cartoes/arte.svg')).toBe(true);
    expect(urls.has('/api/media/home/cartoes/outra.svg')).toBe(false);
    expect(urls.size).toBe(2);
  });

  it('retorna Set vazio quando não há mídias no escopo ou entrada nula', () => {
    expect(extractMediaUrls(null, 'home').size).toBe(0);
    expect(extractMediaUrls([], 'home').size).toBe(0);
    expect(extractMediaUrls({ type: 'rich-text', body: 'texto' }, 'home').size).toBe(0);
  });
});

describe('ingestExternalImages', () => {
  it('baixa imagens externas no bloco hero e salva no escopo correto', async () => {
    const mockFile = new File(['123'], 'banner.jpg', { type: 'image/jpeg' });
    uploads.downloadExternalImage.mockResolvedValue(mockFile);
    uploads.storeFiles.mockResolvedValue({
      stored: [{ url: '/api/media/pages/sobre/hero/banner.webp' }],
      rejected: [],
    });

    const sections: PageSection[] = [
      {
        type: 'hero',
        title: 'Sobre Nós',
        image: { src: 'https://externo.com/banner.jpg', alt: 'Banner' },
      },
    ];

    const result = await ingestExternalImages(sections, 'pages/sobre');
    expect(uploads.downloadExternalImage).toHaveBeenCalledWith('https://externo.com/banner.jpg');
    expect(uploads.storeFiles).toHaveBeenCalledWith([mockFile], 'pages/sobre', { subCategory: 'hero' });
    expect(result[0]).toMatchObject({
      type: 'hero',
      image: { src: '/api/media/pages/sobre/hero/banner.webp' },
    });
  });

  it('não toca em imagens que já são relativas ou locais', async () => {
    const sections: PageSection[] = [
      {
        type: 'hero',
        title: 'Local',
        image: { src: '/api/media/home/hero/foto.webp', alt: 'Local' },
      },
    ];

    const result = await ingestExternalImages(sections, 'home');
    expect(uploads.downloadExternalImage).not.toHaveBeenCalled();
    expect(result[0]).toEqual(sections[0]);
  });
});
