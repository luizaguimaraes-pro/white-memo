// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import PersonPage, { generateMetadata } from '../page';

vi.mock('next/navigation', () => ({
  notFound: vi.fn(),
  useRouter: vi.fn(() => ({ push: vi.fn(), replace: vi.fn() })),
  usePathname: vi.fn(() => '/p/personalidade-teste'),
  useSearchParams: vi.fn(() => new URLSearchParams()),
}));

vi.mock('@/lib/brand/tenant', () => ({
  getTenantConfig: vi.fn().mockResolvedValue({
    institution: { name: 'Acervo Histórico', url: 'https://memoria.exemplo.org' },
  }),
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
    slug: 'personalidade-teste',
    name: 'Personalidade de Teste',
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
      params: Promise.resolve({ slug: 'personalidade-teste' }),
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
      params: Promise.resolve({ slug: 'personalidade-teste' }),
      searchParams: Promise.resolve({ buscaAlbum: 'posse' }),
    });

    render(page);

    expect(screen.getByText('1 de 3 foto encontrada')).toBeDefined();
    expect(screen.getByText('Posse da diretoria em 2014')).toBeDefined();
    expect(screen.queryByText('Reunião com comitiva internacional')).toBeNull();
  });

  it('exibe estado vazio elegante e link para limpar quando nenhuma foto corresponder', async () => {
    const page = await PersonPage({
      params: Promise.resolve({ slug: 'personalidade-teste' }),
      searchParams: Promise.resolve({ buscaAlbum: 'inexistente' }),
    });

    render(page);

    expect(screen.getByText('0 fotos encontradas')).toBeDefined();
    expect(screen.getByText('Nenhuma fotografia encontrada')).toBeDefined();
    expect(screen.getByRole('link', { name: /Limpar pesquisa/i })).toBeDefined();
  });

  it('mantém a seção de itens no acervo oculta quando showItems está desmarcado', async () => {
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
      slug: 'personalidade-teste',
      name: 'Personalidade de Teste',
      status: 'PUBLICADO',
      biography: 'Biografia de teste.',
      coverUrl: 'https://example.com/cover.jpg',
      roles: [],
      collections: [],
      albumImages: [],
      showItems: false,
      items: mockItems.slice(0, 12) as unknown as NonNullable<Awaited<ReturnType<typeof getPerson>>>['items'],
      _count: { items: 18 } as unknown as NonNullable<Awaited<ReturnType<typeof getPerson>>>['_count'],
    } as unknown as Awaited<ReturnType<typeof getPerson>>);

    const page = await PersonPage({
      params: Promise.resolve({ slug: 'personalidade-teste' }),
      searchParams: Promise.resolve({}),
    });

    render(page);

    expect(screen.queryByRole('heading', { name: 'Itens no Acervo' })).toBeNull();
    expect(screen.queryByText('Item Catalogado 1')).toBeNull();
  });

  it('renderiza os itens do acervo com paginação quando showItems está habilitado', async () => {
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
      slug: 'personalidade-teste',
      name: 'Personalidade de Teste',
      status: 'PUBLICADO',
      biography: 'Biografia de teste.',
      coverUrl: 'https://example.com/cover.jpg',
      roles: [],
      collections: [],
      albumImages: [],
      showItems: true,
      items: mockItems.slice(0, 12) as unknown as NonNullable<Awaited<ReturnType<typeof getPerson>>>['items'],
      _count: { items: 18 } as unknown as NonNullable<Awaited<ReturnType<typeof getPerson>>>['_count'],
    } as unknown as Awaited<ReturnType<typeof getPerson>>);

    const page = await PersonPage({
      params: Promise.resolve({ slug: 'personalidade-teste' }),
      searchParams: Promise.resolve({}),
    });

    render(page);

    expect(screen.getByRole('heading', { name: 'Itens no Acervo', level: 2 })).toBeDefined();
    expect(screen.getByText('Exibindo 1–12 de 18 itens')).toBeDefined();
    expect(screen.getByText('Item Catalogado 1')).toBeDefined();
    expect(screen.getByRole('navigation', { name: 'Paginação de itens no acervo' })).toBeDefined();
  });

  it('renderiza etiquetas de cargos com cor personalizada quando configurada', async () => {
    const { getPerson } = await import('@/lib/queries');
    vi.mocked(getPerson).mockResolvedValueOnce({
      id: 'person-1',
      slug: 'personalidade-teste',
      name: 'Personalidade de Teste',
      status: 'PUBLICADO',
      biography: 'Biografia de teste.',
      coverUrl: 'https://example.com/cover.jpg',
      roles: [
        { id: 'r1', title: 'Presidente Nacional', period: '2014 a 2025', color: '#E11D48' },
        { id: 'r2', title: 'Primeiro Secretário', period: '1995 a 2014', color: null },
      ],
      collections: [],
      albumImages: [],
      showItems: false,
      items: [],
    } as unknown as Awaited<ReturnType<typeof getPerson>>);

    const page = await PersonPage({
      params: Promise.resolve({ slug: 'personalidade-teste' }),
      searchParams: Promise.resolve({}),
    });

    render(page);

    const coloredRoleTitle = screen.getByText('Presidente Nacional');
    expect(coloredRoleTitle.style.color).toBe('rgb(225, 29, 72)'); // #E11D48

    const defaultRoleTitle = screen.getByText('Primeiro Secretário');
    expect(defaultRoleTitle.style.color).toBe('');
  });

  it('renderiza biografia com formatação HTML rica (negrito, itálico e texto centralizado)', async () => {
    const { getPerson } = await import('@/lib/queries');
    vi.mocked(getPerson).mockResolvedValueOnce({
      id: 'person-1',
      slug: 'personalidade-teste',
      name: 'Personalidade de Teste',
      status: 'PUBLICADO',
      biography: '<p style="text-align: center;"><strong>Texto em negrito centralizado</strong></p><p><em>Itálico</em></p>',
      coverUrl: null,
      roles: [],
      collections: [],
      albumImages: [],
      showItems: false,
      items: [],
    } as unknown as Awaited<ReturnType<typeof getPerson>>);

    const page = await PersonPage({
      params: Promise.resolve({ slug: 'personalidade-teste' }),
      searchParams: Promise.resolve({}),
    });

    render(page);

    const boldText = screen.getByText('Texto em negrito centralizado');
    expect(boldText.tagName).toBe('STRONG');
    const italicText = screen.getByText('Itálico');
    expect(italicText.tagName).toBe('EM');
  });

  it('renderiza biografia legada em texto simples mantendo compatibilidade', async () => {
    const { getPerson } = await import('@/lib/queries');
    vi.mocked(getPerson).mockResolvedValueOnce({
      id: 'person-1',
      slug: 'personalidade-teste',
      name: 'Personalidade de Teste',
      status: 'PUBLICADO',
      biography: 'Esta é uma biografia legada sem tags HTML.',
      coverUrl: null,
      roles: [],
      collections: [],
      albumImages: [],
      showItems: false,
      items: [],
    } as unknown as Awaited<ReturnType<typeof getPerson>>);

    const page = await PersonPage({
      params: Promise.resolve({ slug: 'personalidade-teste' }),
      searchParams: Promise.resolve({}),
    });

    render(page);

    expect(screen.getByText('Esta é uma biografia legada sem tags HTML.')).toBeDefined();
  });

  it('não vaza metadados SEO/OpenGraph quando a personalidade está em RASCUNHO', async () => {
    const { getPerson } = await import('@/lib/queries');
    vi.mocked(getPerson).mockResolvedValueOnce({
      id: 'person-draft',
      slug: 'personalidade-rascunho',
      name: 'Personalidade em Rascunho',
      status: 'RASCUNHO',
      biography: 'Biografia confidencial ainda não aprovada.',
      coverUrl: 'https://example.com/secret.jpg',
      roles: [],
      collections: [],
      albumImages: [],
    } as unknown as Awaited<ReturnType<typeof getPerson>>);

    const meta = await generateMetadata({
      params: Promise.resolve({ slug: 'personalidade-rascunho' }),
      searchParams: Promise.resolve({}),
    });

    expect(meta).toEqual({});
  });
});


