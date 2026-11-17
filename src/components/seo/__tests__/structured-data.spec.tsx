import { describe, it, expect } from 'vitest';
import { renderToString } from 'react-dom/server';
import { ItemStructuredData } from '../item-structured-data';
import { CollectionStructuredData } from '../collection-structured-data';
import { PersonStructuredData } from '../person-structured-data';
import { MediaType } from '@/generated/prisma';
import type { MemoriaConfig } from '@/lib/brand/contract';

const mockConfig = {
  institution: {
    name: 'Centro de Memória Digital',
    shortName: 'CMD',
    url: 'https://memoria.exemplo.org',
    locale: 'pt-BR',
  },
  features: {
    downloads: true,
  },
} as unknown as MemoriaConfig;

function parseJsonLd(html: string): Record<string, unknown> {
  const match = html.match(/<script[^>]*>([\s\S]*?)<\/script>/);
  if (!match || !match[1]) return {};
  return JSON.parse(match[1]);
}

describe('SEO Structured Data Components', () => {
  it('ItemStructuredData gera Schema.org completo com associatedMedia para imagens, vídeos e PDFs', () => {
    const mockItem = {
      id: 'item-1',
      slug: 'discurso-historico',
      title: 'Discurso Histórico',
      description: 'Registro do discurso histórico em solenidade.',
      type: MediaType.IMAGEM,
      rights: 'Domínio Público',
      createdAt: new Date('2026-01-01T10:00:00Z'),
      updatedAt: new Date('2026-01-02T10:00:00Z'),
      publishedAt: new Date('2026-01-01T12:00:00Z'),
      files: [
        {
          id: 'file-img-1',
          url: '/uploads/foto-1.jpg',
          thumbnailUrl: '/uploads/foto-1-thumb.jpg',
          mimeType: 'image/jpeg',
          fileName: 'foto-1.jpg',
          caption: 'Foto do orador discursando',
        },
        {
          id: 'file-pdf-1',
          url: '/uploads/transcricao.pdf',
          mimeType: 'application/pdf',
          fileName: 'transcricao.pdf',
          caption: 'Transcrição integral do discurso',
          sizeBytes: 204800,
        },
        {
          id: 'file-vid-1',
          url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
          mimeType: 'video/mp4',
          fileName: 'registro.mp4',
          caption: 'Gravação em vídeo',
        },
      ],
      collections: [
        {
          collection: {
            id: 'col-1',
            slug: 'discursos',
            title: 'Coleção de Discursos',
            group: { slug: 'acervo-textual', name: 'Acervo Textual' },
          },
        },
      ],
      people: [
        {
          person: {
            name: 'Maria da Silva',
            slug: 'maria-da-silva',
          },
        },
      ],
    };

    const html = renderToString(<ItemStructuredData item={mockItem} config={mockConfig} />);
    const data = parseJsonLd(html);
    expect(data['@context']).toBe('https://schema.org');

    const graph = data['@graph'] as Record<string, unknown>[];
    expect(Array.isArray(graph)).toBe(true);

    const itemEntity = graph.find((e: Record<string, unknown>) => e['@id']?.toString().endsWith('#item'));
    expect(itemEntity).toBeDefined();
    expect(itemEntity!.name).toBe('Discurso Histórico');
    expect(itemEntity!['@type']).toBe('VisualArtwork');

    // Verifica se todas as mídias (mesmo as de modais/PDFs) foram incluídas em associatedMedia
    const media = itemEntity!.associatedMedia as Record<string, unknown>[];
    expect(media.length).toBe(3);

    const imgMedia = media.find((m) => m['@type'] === 'ImageObject');
    expect(imgMedia).toBeDefined();
    expect(imgMedia!.contentUrl).toBe('https://memoria.exemplo.org/uploads/foto-1.jpg');
    expect(imgMedia!.caption).toBe('Foto do orador discursando');

    const docMedia = media.find((m) => m['@type'] === 'DigitalDocument');
    expect(docMedia).toBeDefined();
    expect(docMedia!.url).toBe('https://memoria.exemplo.org/uploads/transcricao.pdf');
    expect(docMedia!.encodingFormat).toBe('application/pdf');

    const vidMedia = media.find((m) => m['@type'] === 'VideoObject');
    expect(vidMedia).toBeDefined();

    // Verifica BreadcrumbList
    const breadcrumb = graph.find((e) => e['@type'] === 'BreadcrumbList') as { itemListElement: unknown[] };
    expect(breadcrumb).toBeDefined();
    expect(breadcrumb.itemListElement.length).toBe(4); // Início -> Acervo Textual -> Coleção de Discursos -> Item
  });

  it('CollectionStructuredData gera marcações de CollectionPage e ItemList', () => {
    const mockCollection = {
      id: 'col-1',
      slug: 'fotografias-raras',
      title: 'Fotografias Raras',
      description: 'Coleção de fotografias do século XX.',
      coverUrl: '/uploads/cover.jpg',
      updatedAt: new Date('2026-02-01T12:00:00Z'),
      group: { slug: 'acervo-iconografico', name: 'Acervo Iconográfico' },
    };

    const mockItems = [
      {
        id: 'it-1',
        slug: 'foto-antiga-1',
        title: 'Fotografia 1',
        coverUrl: '/uploads/foto-1.jpg',
      },
    ];

    const html = renderToString(
      <CollectionStructuredData collection={mockCollection} items={mockItems} config={mockConfig} />
    );
    const data = parseJsonLd(html);
    const graph = data['@graph'] as Record<string, unknown>[];
    const colEntity = graph.find((e) => e['@type'] === 'CollectionPage');
    expect(colEntity).toBeDefined();
    expect(colEntity!.name).toBe('Fotografias Raras');
    const mainEntity = colEntity!.mainEntity as { '@type': string; itemListElement: unknown[] };
    expect(mainEntity['@type']).toBe('ItemList');
    expect(mainEntity.itemListElement.length).toBe(1);
  });

  it('PersonStructuredData gera marcações de ProfilePage, Person e fotos do álbum', () => {
    const mockPerson = {
      id: 'p-1',
      slug: 'joao-santos',
      name: 'João Santos',
      role: 'Arquiteto e Urbanista',
      biography: '<p>Biografia detalhada de João Santos.</p>',
      birthDate: new Date('1920-03-15T00:00:00Z'),
      deathDate: new Date('1995-11-20T00:00:00Z'),
      coverUrl: '/uploads/joao-retrato.jpg',
      updatedAt: new Date('2026-03-01T12:00:00Z'),
      albumImages: [
        {
          id: 'album-1',
          url: '/uploads/joao-em-obra.jpg',
          caption: 'João Santos fiscalizando obra',
        },
      ],
    };

    const html = renderToString(<PersonStructuredData person={mockPerson} config={mockConfig} />);
    const data = parseJsonLd(html);
    const graph = data['@graph'] as Record<string, unknown>[];
    const profileEntity = graph.find((e) => e['@type'] === 'ProfilePage');
    expect(profileEntity).toBeDefined();

    const personEntity = profileEntity!.mainEntity as {
      '@type': string;
      name: string;
      birthDate: string;
      subjectOf: Array<{ '@type': string; caption: string }>;
    };
    expect(personEntity['@type']).toBe('Person');
    expect(personEntity.name).toBe('João Santos');
    expect(personEntity.birthDate).toBe('1920-03-15');
    expect(personEntity.subjectOf.length).toBe(1);
    expect(personEntity.subjectOf[0]['@type']).toBe('ImageObject');
    expect(personEntity.subjectOf[0].caption).toBe('João Santos fiscalizando obra');
  });

  it('ItemStructuredData expõe thumbnailUrl, uploadDate e embedUrl no VideoObject raiz para indexação no Google Vídeos', () => {
    const videoItem = {
      id: 'item-vid-1',
      slug: 'entrevista-historica',
      title: 'Entrevista Histórica',
      description: 'Registro em vídeo da entrevista.',
      type: MediaType.VIDEO,
      createdAt: new Date('2026-05-01T10:00:00Z'),
      updatedAt: new Date('2026-05-02T10:00:00Z'),
      publishedAt: new Date('2026-05-01T12:00:00Z'),
      embedUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      files: [],
    };

    const html = renderToString(
      <ItemStructuredData
        item={videoItem}
        config={mockConfig}
        baseUrl="https://memo.prolab.inf.br"
      />,
    );
    const data = parseJsonLd(html);
    const graph = data['@graph'] as Record<string, unknown>[];
    const rootVideo = graph.find((e) => e['@type'] === 'VideoObject');
    expect(rootVideo).toBeDefined();
    expect(rootVideo?.thumbnailUrl).toBe('https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg');
    expect(rootVideo?.uploadDate).toBe('2026-05-01T12:00:00.000Z');
    expect(rootVideo?.embedUrl).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
  });
});
