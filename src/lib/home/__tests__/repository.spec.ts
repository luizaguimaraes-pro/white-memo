import { describe, it, expect, vi, beforeEach } from 'vitest';

const queries = vi.hoisted(() => ({
  getFeaturedCollections: vi.fn(),
  getCollectionsOfGroup: vi.fn(),
  getGroupCollectionsWithItems: vi.fn(),
  getRecentItems: vi.fn(),
}));
vi.mock('@/lib/queries', () => queries);

import { acervoRepository, type HomeRepository } from '@/lib/home/repository';

const utc = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

function colecao(patch: Record<string, unknown> = {}) {
  return {
    id: 'c1',
    slug: 'campanhas',
    title: 'Campanhas',
    description: 'Peças de campanha',
    eyebrow: 'FUNDO',
    coverUrl: '/api/media/colecoes/capa.png',
    _count: { items: 12 },
    ...patch,
  };
}

function item(patch: Record<string, unknown> = {}) {
  return {
    id: 'i1',
    slug: 'ata-1964',
    title: 'Ata de 1964',
    description: 'Registro da sessão',
    type: 'DOCUMENTO',
    datePrecision: 'ANO',
    dateStart: utc('1964-01-01'),
    dateEnd: null,
    files: [{ url: '/api/media/acervos/a.png', thumbnailUrl: '/api/media/acervos/thumb.png' }],
    ...patch,
  };
}

beforeEach(() => vi.clearAllMocks());

describe('acervoRepository — contrato da porta', () => {
  it('implementa os quatro métodos da interface', () => {
    const porta: HomeRepository = acervoRepository;
    expect(typeof porta.featuredCollections).toBe('function');
    expect(typeof porta.collectionsOfGroup).toBe('function');
    expect(typeof porta.collectionRows).toBe('function');
    expect(typeof porta.recentItems).toBe('function');
  });
});

describe('featuredCollections', () => {
  it('achata a contagem de itens no modelo de apresentação', async () => {
    queries.getFeaturedCollections.mockResolvedValue([colecao()]);
    const [primeira] = await acervoRepository.featuredCollections(6);
    expect(primeira).toEqual({
      id: 'c1',
      slug: 'campanhas',
      title: 'Campanhas',
      description: 'Peças de campanha',
      eyebrow: 'FUNDO',
      coverUrl: '/api/media/colecoes/capa.png',
      itemCount: 12,
    });
    // O componente não recebe `_count` — nem o Prisma.
    expect(primeira).not.toHaveProperty('_count');
  });

  it('repassa limite e slugs pedidos pela configuração', async () => {
    queries.getFeaturedCollections.mockResolvedValue([]);
    await acervoRepository.featuredCollections(3, ['a', 'b']);
    expect(queries.getFeaturedCollections).toHaveBeenCalledWith(3, ['a', 'b']);
  });

  it('preserva campos opcionais nulos em vez de inventar texto', async () => {
    queries.getFeaturedCollections.mockResolvedValue([
      colecao({ description: null, eyebrow: null, coverUrl: null }),
    ]);
    const [primeira] = await acervoRepository.featuredCollections(6);
    expect(primeira.description).toBeNull();
    expect(primeira.eyebrow).toBeNull();
    expect(primeira.coverUrl).toBeNull();
  });

  it('lista vazia atravessa como lista vazia', async () => {
    queries.getFeaturedCollections.mockResolvedValue([]);
    await expect(acervoRepository.featuredCollections(6)).resolves.toEqual([]);
  });
});

describe('collectionsOfGroup', () => {
  it('repassa grupo e limite', async () => {
    queries.getCollectionsOfGroup.mockResolvedValue([colecao()]);
    const linhas = await acervoRepository.collectionsOfGroup('campanhas', 4);
    expect(queries.getCollectionsOfGroup).toHaveBeenCalledWith('campanhas', 4);
    expect(linhas[0].itemCount).toBe(12);
  });
});

describe('recentItems', () => {
  it('já entrega a data formatada — formatar no componente produz dois formatos', async () => {
    queries.getRecentItems.mockResolvedValue([item()]);
    const [primeiro] = await acervoRepository.recentItems(8);
    expect(primeiro.dateLabel).toBe('1964');
  });

  it('prefere a miniatura à imagem cheia', async () => {
    queries.getRecentItems.mockResolvedValue([item()]);
    const [primeiro] = await acervoRepository.recentItems(8);
    expect(primeiro.coverUrl).toBe('/api/media/acervos/thumb.png');
  });

  it('cai na imagem cheia quando não há miniatura', async () => {
    queries.getRecentItems.mockResolvedValue([
      item({ files: [{ url: '/api/media/acervos/a.png', thumbnailUrl: null }] }),
    ]);
    const [primeiro] = await acervoRepository.recentItems(8);
    expect(primeiro.coverUrl).toBe('/api/media/acervos/a.png');
  });

  it('item sem arquivo nenhum vem sem capa, e não quebra', async () => {
    queries.getRecentItems.mockResolvedValue([item({ files: [] })]);
    const [primeiro] = await acervoRepository.recentItems(8);
    expect(primeiro.coverUrl).toBeNull();
  });

  it('item sem datação vem sem rótulo de data', async () => {
    queries.getRecentItems.mockResolvedValue([item({ datePrecision: null, dateStart: null })]);
    const [primeiro] = await acervoRepository.recentItems(8);
    expect(primeiro.dateLabel).toBeNull();
  });

  it('formata período com dois anos', async () => {
    queries.getRecentItems.mockResolvedValue([
      item({ datePrecision: 'PERIODO', dateStart: utc('1979-01-01'), dateEnd: utc('1985-12-31') }),
    ]);
    const [primeiro] = await acervoRepository.recentItems(8);
    expect(primeiro.dateLabel).toBe('1979–1985');
  });
});

describe('collectionRows', () => {
  it('monta uma faixa por coleção, com os itens já mapeados', async () => {
    queries.getGroupCollectionsWithItems.mockResolvedValue([
      { ...colecao(), items: [{ item: item() }, { item: item({ id: 'i2', slug: 'foto', type: 'IMAGEM' }) }] },
    ]);

    const [faixa] = await acervoRepository.collectionRows('campanhas', 6, 12);
    expect(queries.getGroupCollectionsWithItems).toHaveBeenCalledWith('campanhas', 6, 12);
    expect(faixa.title).toBe('Campanhas');
    expect(faixa.items).toHaveLength(2);
    expect(faixa.items[1]).toMatchObject({ id: 'i2', slug: 'foto', type: 'IMAGEM' });
  });

  it('a contagem da faixa é a dos itens carregados, não a da coleção inteira', async () => {
    queries.getGroupCollectionsWithItems.mockResolvedValue([
      { ...colecao({ _count: { items: 999 } }), items: [{ item: item() }] },
    ]);
    const [faixa] = await acervoRepository.collectionRows('campanhas', 6, 12);
    expect(faixa.itemCount).toBe(1);
  });

  it('coleção sem item publicado vira faixa vazia, não erro', async () => {
    queries.getGroupCollectionsWithItems.mockResolvedValue([{ ...colecao(), items: [] }]);
    const [faixa] = await acervoRepository.collectionRows('campanhas', 6, 12);
    expect(faixa.items).toEqual([]);
    expect(faixa.itemCount).toBe(0);
  });

  it('grupo inexistente devolve lista vazia', async () => {
    queries.getGroupCollectionsWithItems.mockResolvedValue([]);
    await expect(acervoRepository.collectionRows('não-existe', 6, 12)).resolves.toEqual([]);
  });
});
