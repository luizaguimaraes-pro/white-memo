// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import PersonPage from '../page';

vi.mock('next/navigation', () => ({
  notFound: vi.fn(),
  useRouter: vi.fn(() => ({ push: vi.fn(), replace: vi.fn() })),
  usePathname: vi.fn(() => '/p/carlos-siqueira'),
  useSearchParams: vi.fn(() => new URLSearchParams()),
}));

vi.mock('@/lib/brand/tenant', () => ({
  getTenantVocabulary: vi.fn().mockResolvedValue({
    person: { one: 'Personalidade', many: 'Personalidades' },
    collection: { one: 'Coleção', many: 'Coleções' },
  }),
}));

vi.mock('@/components/acervo', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/components/acervo')>();
  return {
    ...actual,
    ItemCard: ({ title }: { title: string }) => <div data-testid="item-card">{title}</div>,
  };
});

vi.mock('@/lib/queries', () => ({
  getPerson: vi.fn().mockResolvedValue({
    id: 'person-1',
    slug: 'carlos-siqueira',
    name: 'Carlos Siqueira',
    status: 'PUBLICADO',
    biography: 'Biografia de teste.',
    coverUrl: 'https://example.com/cover.jpg',
    roles: [{ id: 'r1', title: 'Presidente', period: '2014 a 2025' }],
    collections: [],
    items: [],
    albumImages: [
      { id: 'img-1', url: 'https://example.com/foto1.jpg', caption: 'Posse da diretoria em 2014' },
      { id: 'img-2', url: 'https://example.com/foto2.jpg', caption: 'Reunião com comitiva internacional' },
      { id: 'img-3', url: 'https://example.com/foto3.jpg', caption: 'Discurso de encerramento do mandato' },
    ],
  }),
}));

describe('PersonPage - Álbum com Barra de Pesquisa', () => {
  it('renderiza o álbum completo quando não há filtro de busca', async () => {
    const page = await PersonPage({
      params: Promise.resolve({ slug: 'carlos-siqueira' }),
      searchParams: Promise.resolve({}),
    });

    render(page);

    expect(screen.getByRole('heading', { name: 'Álbum', level: 2 })).toBeDefined();
    expect(screen.getByRole('search')).toBeDefined();
    expect(screen.getByText('3 fotografias')).toBeDefined();
    expect(screen.getByText('Posse da diretoria em 2014')).toBeDefined();
    expect(screen.getByText('Reunião com comitiva internacional')).toBeDefined();
    expect(screen.getByText('Discurso de encerramento do mandato')).toBeDefined();
  });

  it('filtra as fotografias do álbum pelo termo pesquisado', async () => {
    const page = await PersonPage({
      params: Promise.resolve({ slug: 'carlos-siqueira' }),
      searchParams: Promise.resolve({ buscaAlbum: 'posse' }),
    });

    render(page);

    expect(screen.getByText('1 de 3 foto encontrada')).toBeDefined();
    expect(screen.getByText('Posse da diretoria em 2014')).toBeDefined();
    expect(screen.queryByText('Reunião com comitiva internacional')).toBeNull();
  });

  it('exibe estado vazio elegante e link para limpar quando nenhuma foto corresponder', async () => {
    const page = await PersonPage({
      params: Promise.resolve({ slug: 'carlos-siqueira' }),
      searchParams: Promise.resolve({ buscaAlbum: 'inexistente' }),
    });

    render(page);

    expect(screen.getByText('0 fotos encontradas')).toBeDefined();
    expect(screen.getByText('Nenhuma fotografia encontrada')).toBeDefined();
    expect(screen.getByRole('link', { name: /Limpar pesquisa/i })).toBeDefined();
  });

  it('renderiza os itens do acervo com paginação quando ultrapassam o limite por página', async () => {
    const { getPerson } = await import('@/lib/queries');
    const mockItems = Array.from({ length: 18 }, (_, idx) => ({
      item: {
        id: `item-${idx + 1}`,
        slug: `item-slug-${idx + 1}`,
        title: `Item Catalogado ${idx + 1}`,
        description: `Descrição do item ${idx + 1}`,
        type: 'IMAGEM',
        files: [{ url: `/capa-${idx + 1}.jpg` }],
      },
    }));

    vi.mocked(getPerson).mockResolvedValueOnce({
      id: 'person-1',
      slug: 'carlos-siqueira',
      name: 'Carlos Siqueira',
      status: 'PUBLICADO',
      biography: 'Biografia de teste.',
      coverUrl: 'https://example.com/cover.jpg',
      roles: [],
      collections: [],
      albumImages: [],
      items: mockItems.slice(0, 12) as any,
      _count: { items: 18 } as any,
    } as any);

    const page = await PersonPage({
      params: Promise.resolve({ slug: 'carlos-siqueira' }),
      searchParams: Promise.resolve({}),
    });

    render(page);

    expect(screen.getByRole('heading', { name: 'Itens no Acervo', level: 2 })).toBeDefined();
    expect(screen.getByText('Exibindo 1–12 de 18 itens')).toBeDefined();
    expect(screen.getByText('Item Catalogado 1')).toBeDefined();
    expect(screen.getByText('Item Catalogado 12')).toBeDefined();
    // Paginação presente
    expect(screen.getByRole('navigation', { name: 'Paginação de itens no acervo' })).toBeDefined();
  });
});

