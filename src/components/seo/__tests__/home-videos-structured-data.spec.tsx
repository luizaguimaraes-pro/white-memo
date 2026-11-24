// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { HomeVideosStructuredData } from '../home-videos-structured-data';

describe('HomeVideosStructuredData', () => {
  it('emite ItemList com VideoObjects apontando para /item/<slug> e metadados completos', () => {
    const { container } = render(
      <HomeVideosStructuredData
        baseUrl="https://memo.prolab.inf.br"
        institutionName="Centro de Memória"
        videos={[
          {
            id: 'vid-1',
            slug: 'documentario-institucional-123456',
            href: '/item/documentario-institucional-123456',
            title: 'Documentário Institucional',
            description: 'Debate histórico sobre a instituição.',
            thumbnailUrl: 'https://memo.prolab.inf.br/api/uploads/thumb.jpg',
            embedUrl: 'https://app.iptvmax.com/s/embed?v=ABC123',
            uploadDate: '2026-11-13T12:00:00.000Z',
          },
        ]}
      />,
    );

    const script = container.querySelector('#home-videos-structured-data-jsonld');
    expect(script).toBeTruthy();

    const parsed = JSON.parse(script!.textContent || '{}');
    expect(parsed['@graph'][0]['@type']).toBe('ItemList');
    const item = parsed['@graph'][0].itemListElement[0].item;
    expect(item['@type']).toBe('VideoObject');
    expect(item.url).toBe('https://memo.prolab.inf.br/item/documentario-institucional-123456');
    expect(item.thumbnailUrl).toBe('https://memo.prolab.inf.br/api/uploads/thumb.jpg');
    expect(item.embedUrl).toBe('https://app.iptvmax.com/s/embed?v=ABC123');
    expect(item.uploadDate).toBe('2026-11-13T12:00:00.000Z');
  });

  it('emite contentUrl para vídeo nativo sem gerar embedUrl inválido', () => {
    const { container } = render(
      <HomeVideosStructuredData
        baseUrl="https://memo.prolab.inf.br"
        institutionName="Centro de Memória"
        videos={[
          {
            id: 'vid-native',
            slug: 'doc-nativo',
            href: '/item/doc-nativo',
            title: 'Documentário Nativo',
            thumbnailUrl: 'https://memo.prolab.inf.br/api/media/thumb.webp',
            contentUrl: 'https://memo.prolab.inf.br/api/media/doc.mp4',
            uploadDate: '2026-11-13T12:00:00.000Z',
          },
        ]}
      />,
    );

    const script = container.querySelector('#home-videos-structured-data-jsonld');
    const parsed = JSON.parse(script!.textContent || '{}');
    const item = parsed['@graph'][0].itemListElement[0].item;
    expect(item.contentUrl).toBe('https://memo.prolab.inf.br/api/media/doc.mp4');
    expect(item.embedUrl).toBeUndefined();
  });

  it('não renderiza script quando não há vídeos', () => {
    const { container } = render(
      <HomeVideosStructuredData
        baseUrl="https://memo.prolab.inf.br"
        institutionName="Centro de Memória"
        videos={[]}
      />,
    );
    expect(container.querySelector('script')).toBeNull();
  });
});
