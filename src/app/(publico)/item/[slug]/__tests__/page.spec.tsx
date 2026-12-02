// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import ItemPage from '../page';
import { MediaType, PublishStatus, DatePrecision } from '@/generated/prisma';

vi.mock('next-auth', () => ({
  getServerSession: vi.fn().mockResolvedValue(null),
}));

vi.mock('@/lib/auth', () => ({
  authOptions: {},
  getCurrentUser: vi.fn().mockResolvedValue(null),
}));

vi.mock('next/navigation', () => ({
  notFound: vi.fn(),
  useRouter: vi.fn(() => ({ push: vi.fn(), replace: vi.fn() })),
  usePathname: vi.fn(() => '/item/item-teste'),
  useSearchParams: vi.fn(() => new URLSearchParams()),
}));

vi.mock('@/lib/brand/tenant', () => ({
  getTenantConfig: vi.fn().mockResolvedValue({
    institution: { name: 'Acervo Memória' },
    features: { downloads: true },
  }),
  getTenantVocabulary: vi.fn().mockResolvedValue({
    archive: { one: 'Item', many: 'Itens' },
    collection: { one: 'Coleção', many: 'Coleções' },
    person: { one: 'Personalidade', many: 'Personalidades' },
    group: { one: 'Grupo', many: 'Grupos' },
  }),
}));

const mockItem = {
  id: 'item-1',
  slug: 'discurso-posse',
  title: 'Discurso de Posse',
  description: 'Registro histórico do discurso.',
  type: MediaType.DOCUMENTO,
  datePrecision: DatePrecision.DIA,
  dateStart: new Date('2026-01-01T00:00:00Z'),
  dateEnd: null,
  locationState: 'DF',
  locationCity: 'Brasília',
  event: {
    id: 'evt-1',
    name: 'Seminário Teste',
  },
  embedUrl: null,
  rights: 'Domínio Público',
  publishedAt: new Date('2026-02-15T12:00:00Z'),
  createdAt: new Date('2026-01-01T00:00:00Z'),
  files: [
    {
      id: 'f-1',
      itemId: 'item-1',
      url: 'https://example.com/doc.pdf',
      thumbnailUrl: null,
      fileName: 'doc.pdf',
      originalName: 'doc.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 1024,
      checksum: 'abc',
      position: 0,
      caption: null,
      ocrStatus: 'NAO_APLICAVEL',
      createdAt: new Date(),
    },
  ],
  collections: [
    {
      collection: {
        id: 'col-1',
        slug: 'colecao-a',
        title: 'Coleção A',
        group: {
          id: 'grp-1',
          slug: 'grupo-1',
          name: 'Grupo 1',
        },
      },
    },
    {
      collection: {
        id: 'col-2',
        slug: 'colecao-b',
        title: 'Coleção B',
        group: {
          id: 'grp-2',
          slug: 'grupo-2',
          name: 'Grupo 2',
        },
      },
    },
  ],
  people: [
    {
      person: {
        id: 'per-1',
        slug: 'joao-silva',
        name: 'João Silva',
      },
    },
  ],
};

vi.mock('@/lib/queries', () => ({
  getItem: vi.fn().mockImplementation(() => Promise.resolve(mockItem)),
  getRelatedItems: vi.fn().mockResolvedValue([]),
}));

vi.mock('@/lib/db', () => ({
  prisma: {
    person: {
      findMany: vi.fn().mockResolvedValue([]),
    },
  },
}));

vi.mock('@/components/acervo', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/components/acervo')>();
  return {
    ...actual,
    Breadcrumbs: ({
      trail,
      alternateCollections,
    }: {
      trail: Array<{ label: string; href?: string }>;
      alternateCollections?: Array<{ title: string }>;
    }) => (
      <nav data-testid="breadcrumbs">
        <span>{trail.map((t) => t.label).join(' > ')}</span>
        {alternateCollections && alternateCollections.length > 0 && (
          <span data-testid="alternate-count">{alternateCollections.length}</span>
        )}
      </nav>
    ),
  };
});

describe('ItemPage Contextual Breadcrumbs', () => {
  it('renderiza breadcrumb canônico (primeira coleção) quando sem searchParams', async () => {
    const page = await ItemPage({
      params: Promise.resolve({ slug: 'discurso-posse' }),
      searchParams: Promise.resolve({}),
    });

    render(page);

    const breadcrumbs = screen.getByTestId('breadcrumbs');
    expect(breadcrumbs.textContent).toContain('Início > Grupo 1 > Coleção A > Discurso de Posse');
    expect(screen.getByTestId('alternate-count').textContent).toBe('1');
  });

  it('renderiza caminho contextual quando ?c=colecao-b é fornecido', async () => {
    const page = await ItemPage({
      params: Promise.resolve({ slug: 'discurso-posse' }),
      searchParams: Promise.resolve({ c: 'colecao-b' }),
    });

    render(page);

    const breadcrumbs = screen.getByTestId('breadcrumbs');
    expect(breadcrumbs.textContent).toContain('Início > Grupo 2 > Coleção B > Discurso de Posse');
    expect(screen.getByTestId('alternate-count').textContent).toBe('1');
  });

  it('renderiza caminho contextual de personalidade quando ?p=joao-silva é fornecido', async () => {
    const page = await ItemPage({
      params: Promise.resolve({ slug: 'discurso-posse' }),
      searchParams: Promise.resolve({ p: 'joao-silva' }),
    });

    render(page);

    const breadcrumbs = screen.getByTestId('breadcrumbs');
    expect(breadcrumbs.textContent).toContain('Início > Personalidades > João Silva > Discurso de Posse');
  });

  it('renderiza caminho contextual de busca quando ?q=discurso é fornecido', async () => {
    const page = await ItemPage({
      params: Promise.resolve({ slug: 'discurso-posse' }),
      searchParams: Promise.resolve({ q: 'discurso' }),
    });

    render(page);

    const breadcrumbs = screen.getByTestId('breadcrumbs');
    expect(breadcrumbs.textContent).toContain(
      'Início > Busca: "discurso" > Grupo 1 > Coleção A > Discurso de Posse'
    );
  });

  it('exibe os metadados na ordem Evento, Localização, Data, Pessoas e Direitos autorais sem Coleção nem Publicado em', async () => {
    const page = await ItemPage({
      params: Promise.resolve({ slug: 'discurso-posse' }),
      searchParams: Promise.resolve({}),
    });

    const { container } = render(page);

    expect(screen.queryByText('Publicado em')).toBeNull();
    expect(screen.queryByText('Coleção')).toBeNull();
    expect(screen.queryByText('Coleções')).toBeNull();

    const labels = Array.from(container.querySelectorAll('dl dt')).map((el) => el.textContent?.trim());
    expect(labels).toEqual(['Evento', 'Localização', 'Data', 'Pessoas', 'Direitos autorais']);
  });
});
