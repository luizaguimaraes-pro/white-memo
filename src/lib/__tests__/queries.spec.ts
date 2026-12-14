import { describe, it, expect, vi, beforeEach } from 'vitest';

const db = vi.hoisted(() => ({
  prisma: {
    collection: { findMany: vi.fn(), findUnique: vi.fn() },
    collectionOnItem: { findMany: vi.fn(), count: vi.fn() },
    person: { findMany: vi.fn(), findUnique: vi.fn(), count: vi.fn() },
    group: { findUnique: vi.fn(), findMany: vi.fn() },
    item: { findMany: vi.fn(), findUnique: vi.fn(), count: vi.fn(), groupBy: vi.fn() },
    page: { findMany: vi.fn(), findUnique: vi.fn() },
    searchLog: { create: vi.fn() },
    $transaction: vi.fn(),
    $executeRawUnsafe: vi.fn(),
    $queryRaw: vi.fn(),
  },
}));
vi.mock('@/lib/db', () => ({ ...db }));

import { PublishStatus, CollectionKind, MediaType, DatePrecision } from '@/generated/prisma';

import {
  getFeaturedCollections,
  getFeaturedPeople,
  getPublishedPeople,
  getGroupWithCollections,
  getCollectionsOfGroup,
  getGroupCollectionsWithItems,
  getCollection,
  getCollectionWithPaginatedItems,
  getDynamicNavigation,
  getPerson,
  getItem,
  getRecentItems,
  getRelatedItems,
  searchItems,
  countByType,
  getPeopleForGrid,
} from '@/lib/queries';

const utc = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

/** O último argumento passado a um método mockado do Prisma. */
interface MockPrismaArgs {
  where: {
    collectionId?: string;
    item: { type?: unknown; status?: unknown };
    slug?: unknown;
    status?: unknown;
    roles?: unknown;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

const ultimoArgumento = (fn: { mock: { calls: unknown[][] } }): MockPrismaArgs =>
  (fn.mock.calls.at(-1)?.[0] as MockPrismaArgs) ?? {};

beforeEach(() => {
  vi.clearAllMocks();
  db.prisma.collection.findMany.mockResolvedValue([]);
  db.prisma.person.findMany.mockResolvedValue([]);
  db.prisma.item.findMany.mockResolvedValue([]);
  db.prisma.item.count.mockResolvedValue(0);
  db.prisma.page.findMany.mockResolvedValue([]);
  db.prisma.searchLog.create.mockResolvedValue({});
});

describe('vitrines — só conteúdo publicado chega ao visitante', () => {
  it('coleções em destaque filtram por publicado, destaque e tipo listável', async () => {
    await getFeaturedCollections();
    const args = ultimoArgumento(db.prisma.collection.findMany);
    expect(args.where).toEqual({ featured: true, status: PublishStatus.PUBLICADO, kind: CollectionKind.PADRAO });
    expect(args.take).toBe(6);
  });

  it('com slugs explícitos, a configuração manda — inclusive coleção de personalidade', async () => {
    await getFeaturedCollections(3, ['memorial', 'retratos']);
    const args = ultimoArgumento(db.prisma.collection.findMany);
    expect(args.where).toEqual({ slug: { in: ['memorial', 'retratos'] }, status: PublishStatus.PUBLICADO });
    expect(args.where).not.toHaveProperty('kind');
    expect(args.take).toBe(3);
  });

  it('lista de slugs vazia cai na regra normal de destaque', async () => {
    await getFeaturedCollections(6, []);
    expect(ultimoArgumento(db.prisma.collection.findMany).where).toMatchObject({ featured: true });
  });

  it('ordena por posição e depois por criação, para a curadoria mandar na vitrine', async () => {
    await getFeaturedCollections();
    expect(ultimoArgumento(db.prisma.collection.findMany).orderBy).toEqual([
      { position: 'asc' },
      { createdAt: 'desc' },
    ]);
  });

  it('personalidades em destaque só saem publicadas, em ordem alfabética', async () => {
    await getFeaturedPeople();
    const args = ultimoArgumento(db.prisma.person.findMany);
    expect(args.where).toEqual({ featured: true, status: PublishStatus.PUBLICADO });
    expect(args.orderBy).toEqual({ name: 'asc' });
    expect(args.take).toBe(12);
  });

  it('a listagem de personalidades põe os destaques na frente', async () => {
    await getPublishedPeople();
    const args = ultimoArgumento(db.prisma.person.findMany);
    expect(args.where).toEqual({ status: PublishStatus.PUBLICADO });
    expect(args.orderBy).toEqual([{ featured: 'desc' }, { name: 'asc' }]);
  });
});

describe('grupo e coleção', () => {
  it('a página do grupo é vitrine — esconde coleção de personalidade', async () => {
    db.prisma.group.findUnique.mockResolvedValue(null);
    await getGroupWithCollections('campanhas');
    const args = ultimoArgumento(db.prisma.group.findUnique);
    expect(args.where).toEqual({ slug: 'campanhas' });
    expect((args.include as Record<string, { where: unknown }>).collections.where).toEqual({
      status: PublishStatus.PUBLICADO,
      kind: CollectionKind.PADRAO,
    });
  });

  it('as coleções de um grupo seguem a mesma regra de vitrine', async () => {
    await getCollectionsOfGroup('campanhas', 4);
    const args = ultimoArgumento(db.prisma.collection.findMany);
    expect(args.where).toEqual({
      OR: [
        { group: { slug: 'campanhas' } },
        { groupLinks: { some: { group: { slug: 'campanhas' } } } },
      ],
      status: PublishStatus.PUBLICADO,
      kind: CollectionKind.PADRAO,
    });
  });

  it('as faixas da home trazem coleções e itens numa consulta só', async () => {
    await getGroupCollectionsWithItems('campanhas', 6, 12);
    const args = ultimoArgumento(db.prisma.collection.findMany);
    const include = args.include as Record<string, Record<string, unknown>>;
    // Uma consulta por faixa renderizada é o que derruba o tempo da home.
    expect(db.prisma.collection.findMany).toHaveBeenCalledTimes(1);
    expect(include.items.take).toBe(12);
    expect(include.items.where).toEqual({ item: { status: PublishStatus.PUBLICADO } });
  });

  it('a página da coleção só cita personalidade já publicada', async () => {
    db.prisma.collection.findUnique.mockResolvedValue(null);
    await getCollection('campanhas');
    const include = ultimoArgumento(db.prisma.collection.findUnique).include as Record<
      string,
      Record<string, unknown>
    >;
    expect(include.people.where).toEqual({ person: { status: PublishStatus.PUBLICADO } });
    expect(include.items.where).toEqual({ item: { status: PublishStatus.PUBLICADO } });
  });

  it('getCollectionWithPaginatedItems filtra por tipo, busca textual e aplica paginação correta', async () => {
    const mockCollection = { id: 'col-1', slug: 'campanhas', title: 'Campanhas' };
    db.prisma.collection.findUnique.mockResolvedValue(mockCollection);
    db.prisma.collectionOnItem.findMany.mockResolvedValue([]);
    db.prisma.collectionOnItem.count.mockResolvedValue(45);
    db.prisma.item.groupBy.mockResolvedValue([
      { type: MediaType.IMAGEM, _count: 40 },
      { type: MediaType.DOCUMENTO, _count: 5 },
    ]);

    const result = await getCollectionWithPaginatedItems('campanhas', {
      query: 'foto histórica',
      type: MediaType.IMAGEM,
      sort: 'recentes',
      page: 2,
      perPage: 20,
    });

    expect(result).not.toBeNull();
    expect(result?.total).toBe(45);
    expect(result?.pages).toBe(3);
    expect(result?.typeCounts).toEqual({ IMAGEM: 40, DOCUMENTO: 5 });

    const findArgs = ultimoArgumento(db.prisma.collectionOnItem.findMany);
    expect(findArgs.skip).toBe(20);
    expect(findArgs.take).toBe(20);
    expect(findArgs.where.collectionId).toBe('col-1');
    expect(findArgs.where.item.type).toBe(MediaType.IMAGEM);
    expect(findArgs.where.item.status).toBe(PublishStatus.PUBLICADO);
    expect(findArgs.orderBy).toEqual([{ item: { dateStart: 'desc' } }, { position: 'asc' }]);
  });

  it('o verbete da pessoa mostra a coleção dela — aqui a regra de vitrine não vale', async () => {
    db.prisma.person.findUnique.mockResolvedValue(null);
    await getPerson('alguem');
    const include = ultimoArgumento(db.prisma.person.findUnique).include as Record<
      string,
      Record<string, unknown>
    >;
    expect(include.collections.where).toEqual({ collection: { status: PublishStatus.PUBLICADO } });
    expect(include.collections.where).not.toHaveProperty('kind');
  });

  it('a página do item carrega arquivos, coleções, pessoas, evento e etiquetas', async () => {
    db.prisma.item.findUnique.mockResolvedValue(null);
    await getItem('ata-1964');
    const include = ultimoArgumento(db.prisma.item.findUnique).include as Record<
      string,
      Record<string, unknown>
    >;
    expect(Object.keys(include).sort()).toEqual(['collections', 'event', 'files', 'groups', 'people', 'tags']);
    expect(include.collections.where).toEqual({ collection: { status: PublishStatus.PUBLICADO } });
    expect(include.people.where).toEqual({ person: { status: PublishStatus.PUBLICADO } });
  });

  it('getItem, getCollection e getCollectionWithPaginatedItems ocultam registros em RASCUNHO ou EM_REVISAO', async () => {
    db.prisma.item.findUnique.mockResolvedValueOnce({
      id: 'item-draft',
      slug: 'rascunho-1',
      status: PublishStatus.RASCUNHO,
    });
    await expect(getItem('rascunho-1')).resolves.toBeNull();

    db.prisma.collection.findUnique.mockResolvedValueOnce({
      id: 'col-draft',
      slug: 'colecao-rascunho',
      status: PublishStatus.RASCUNHO,
    });
    await expect(getCollection('colecao-rascunho')).resolves.toBeNull();

    db.prisma.collection.findUnique.mockResolvedValueOnce({
      id: 'col-review',
      slug: 'colecao-revisao',
      status: PublishStatus.EM_REVISAO,
    });
    await expect(getCollectionWithPaginatedItems('colecao-revisao')).resolves.toBeNull();
  });
});

describe('getRecentItems', () => {
  it('ordena por data de publicação, não de criação', async () => {
    await getRecentItems();
    const args = ultimoArgumento(db.prisma.item.findMany);
    // Item catalogado em janeiro e publicado em agosto é novidade de agosto.
    expect(args.orderBy).toEqual([{ publishedAt: 'desc' }, { createdAt: 'desc' }]);
    expect(args.where).toEqual({ status: PublishStatus.PUBLICADO });
    expect(args.take).toBe(8);
  });
});

describe('getRelatedItems', () => {
  it('sem coleção em comum, não vai ao banco', async () => {
    await expect(getRelatedItems('i1', [])).resolves.toEqual([]);
    expect(db.prisma.item.findMany).not.toHaveBeenCalled();
  });

  it('exclui o próprio item e limita ao pedido', async () => {
    await getRelatedItems('i1', ['c1', 'c2'], 4);
    const args = ultimoArgumento(db.prisma.item.findMany);
    expect(args.where).toEqual({
      id: { not: 'i1' },
      status: PublishStatus.PUBLICADO,
      collections: { some: { collectionId: { in: ['c1', 'c2'] } } },
    });
    expect(args.take).toBe(4);
  });
});

describe('searchItems — navegação sem termo', () => {
  const linha = {
    id: 'i1',
    slug: 'ata-1964',
    title: 'Ata de 1964',
    description: 'Registro',
    type: MediaType.DOCUMENTO,
    datePrecision: DatePrecision.ANO,
    dateStart: utc('1964-01-01'),
    dateEnd: null,
    files: [{ url: '/api/media/a.png', thumbnailUrl: '/api/media/t.png' }],
    collections: [{ collection: { slug: 'atas', title: 'Atas' } }],
  };

  it('sem termo usa consulta comum, sem tocar em SQL bruto', async () => {
    db.prisma.item.findMany.mockResolvedValue([linha]);
    db.prisma.item.count.mockResolvedValue(1);

    const resultado = await searchItems({ query: '' });

    expect(db.prisma.$transaction).not.toHaveBeenCalled();
    expect(resultado.total).toBe(1);
    expect(resultado.results[0]).toEqual({
      id: 'i1',
      slug: 'ata-1964',
      title: 'Ata de 1964',
      description: 'Registro',
      type: MediaType.DOCUMENTO,
      datePrecision: DatePrecision.ANO,
      dateStart: utc('1964-01-01'),
      dateEnd: null,
      coverUrl: '/api/media/t.png',
      files: [{ url: '/api/media/a.png', thumbnailUrl: '/api/media/t.png' }],
      collectionSlug: 'atas',
      collectionTitle: 'Atas',
      rank: 0,
    });
  });

  it('termo só com espaço conta como ausência de termo', async () => {
    await searchItems({ query: '   ' });
    expect(db.prisma.item.findMany).toHaveBeenCalled();
    expect(db.prisma.$transaction).not.toHaveBeenCalled();
  });

  it('o filtro de tipo entra na listagem e na contagem', async () => {
    await searchItems({ query: '', type: MediaType.VIDEO });
    expect(ultimoArgumento(db.prisma.item.findMany).where).toEqual({ status: PublishStatus.PUBLICADO, type: MediaType.VIDEO });
    expect(ultimoArgumento(db.prisma.item.count).where).toEqual({ status: PublishStatus.PUBLICADO, type: MediaType.VIDEO });
  });

  it.each([
    ['antigos', { dateStart: 'asc' }],
    ['titulo', { title: 'asc' }],
    ['recentes', { dateStart: 'desc' }],
    ['relevancia', { dateStart: 'desc' }],
  ] as const)('a ordenação "%s" vira %o', async (sort, esperado) => {
    await searchItems({ query: '', sort });
    expect(ultimoArgumento(db.prisma.item.findMany).orderBy).toEqual(esperado);
  });

  it('pagina a partir de 1, com 24 por página', async () => {
    await searchItems({ query: '' });
    expect(ultimoArgumento(db.prisma.item.findMany)).toMatchObject({ skip: 0, take: 24 });

    await searchItems({ query: '', page: 3, perPage: 10 });
    expect(ultimoArgumento(db.prisma.item.findMany)).toMatchObject({ skip: 20, take: 10 });
  });

  it('item sem arquivo e sem coleção vem sem capa e sem coleção, não quebra', async () => {
    db.prisma.item.findMany.mockResolvedValue([{ ...linha, files: [], collections: [] }]);
    const { results } = await searchItems({ query: '' });
    expect(results[0].coverUrl).toBeNull();
    expect(results[0].collectionSlug).toBeNull();
    expect(results[0].collectionTitle).toBeNull();
  });

  it('cai na imagem cheia quando não há miniatura', async () => {
    db.prisma.item.findMany.mockResolvedValue([
      { ...linha, files: [{ url: '/api/media/a.png', thumbnailUrl: null }] },
    ]);
    const { results } = await searchItems({ query: '' });
    expect(results[0].coverUrl).toBe('/api/media/a.png');
  });
});

describe('searchItems — busca por termo', () => {
  const linhaBruta = {
    id: 'i1',
    slug: 'ata',
    title: 'Ata',
    description: null,
    type: 'DOCUMENTO',
    datePrecision: null,
    dateStart: null,
    dateEnd: null,
    coverUrl: null,
    collectionSlug: null,
    collectionTitle: null,
    rank: 0.42,
  };

  beforeEach(() => {
    db.prisma.$transaction.mockResolvedValue([1, [linhaBruta], [{ total: BigInt(3) }]]);
  });

  it('roda limiar, resultados e contagem numa transação só', async () => {
    const resultado = await searchItems({ query: 'institucional' });
    expect(db.prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(db.prisma.$transaction.mock.calls[0][0]).toHaveLength(3);
    expect(resultado.results).toEqual([linhaBruta]);
  });

  it('fixa o limiar de similaridade por transação, para o índice GIN ser usado', async () => {
    await searchItems({ query: 'institucional' });
    expect(db.prisma.$executeRawUnsafe).toHaveBeenCalledWith(
      expect.stringContaining('SET LOCAL pg_trgm.word_similarity_threshold'),
    );
  });

  it('converte a contagem bigint do Postgres para número', async () => {
    const { total } = await searchItems({ query: 'ata' });
    expect(total).toBe(3);
    expect(typeof total).toBe('number');
  });

  it('sem linha de contagem, o total é zero em vez de NaN', async () => {
    db.prisma.$transaction.mockResolvedValue([1, [], []]);
    await expect(searchItems({ query: 'nada' })).resolves.toEqual({ total: 0, results: [] });
  });

  it('o termo é interpolado como parâmetro — não há concatenação de SQL', async () => {
    await searchItems({ query: "'; DROP TABLE \"Item\"; --" });
    const sqlObj = db.prisma.$queryRaw.mock.calls[0][0];
    // O Prisma.sql recebe o termo como valor; nada dele entra no texto do SQL.
    const sqlText = Array.isArray(sqlObj) ? sqlObj.join('') : (sqlObj.strings?.join('') ?? sqlObj.text ?? '');
    const values = Array.isArray(sqlObj) ? db.prisma.$queryRaw.mock.calls[0].slice(1) : (sqlObj.values ?? []);
    expect(sqlText).not.toContain('DROP TABLE');
    expect(values).toContain("'; DROP TABLE \"Item\"; --");
  });

  it('recorta espaço em volta do termo digitado', async () => {
    await searchItems({ query: '  institucional  ' });
    const sqlObj = db.prisma.$queryRaw.mock.calls[0][0];
    const values = Array.isArray(sqlObj) ? db.prisma.$queryRaw.mock.calls[0].slice(1) : (sqlObj.values ?? []);
    expect(values).toContain('institucional');
  });

  it('a busca por termo também respeita o filtro de tipo', async () => {
    await searchItems({ query: 'ata', type: 'IMAGEM' });
    const sqlObj = db.prisma.$queryRaw.mock.calls[0][0];
    const sqlText = Array.isArray(sqlObj) ? sqlObj.join('') : (sqlObj.strings?.join('') ?? sqlObj.text ?? '');
    const values = Array.isArray(sqlObj) ? db.prisma.$queryRaw.mock.calls[0].slice(1) : (sqlObj.values ?? []);
    expect(sqlText).toContain('FROM "Item"');
    expect(values).toContain('IMAGEM');
  });

  it('sem filtro de tipo, o WHERE não ganha a condição de tipo', async () => {
    await searchItems({ query: 'ata' });
    const sqlObj = db.prisma.$queryRaw.mock.calls[0][0];
    const sqlText = Array.isArray(sqlObj) ? sqlObj.join('') : (sqlObj.strings?.join('') ?? sqlObj.text ?? '');
    const values = Array.isArray(sqlObj) ? db.prisma.$queryRaw.mock.calls[0].slice(1) : (sqlObj.values ?? []);
    expect(sqlText).not.toContain('AND i."type"::text');
    expect(values).not.toContain('IMAGEM');
  });
});

describe('countByType', () => {
  it('devolve um mapa de tipo para contagem, só de publicados', async () => {
    db.prisma.item.groupBy.mockResolvedValue([
      { type: MediaType.DOCUMENTO, _count: { _all: 12 } },
      { type: MediaType.IMAGEM, _count: { _all: 30 } },
    ]);
    await expect(countByType()).resolves.toEqual({ DOCUMENTO: 12, IMAGEM: 30 });
    expect(db.prisma.item.groupBy.mock.calls[0][0].where).toEqual({ status: PublishStatus.PUBLICADO });
  });

  it('acervo vazio devolve mapa vazio, não erro', async () => {
    db.prisma.item.groupBy.mockResolvedValue([]);
    await expect(countByType()).resolves.toEqual({});
  });
});

describe('getDynamicNavigation', () => {
  it('gera itens com dropdown para grupos com múltiplas coleções e link de personalidades', async () => {
    db.prisma.group.findMany.mockResolvedValue([
      {
        id: 'g1',
        name: '59º Congresso Nacional de Memória',
        slug: '59-congresso-nacional-de-memoria',
        collections: [
          { slug: '59-congresso-1-dia-abertura', title: '1º Dia — Abertura' },
          { slug: '59-congresso-2-dia-paineis', title: '2º Dia — Painéis' },
        ],
      },
    ]);
    db.prisma.collection.findMany.mockResolvedValue([]);
    db.prisma.person.count.mockResolvedValue(5);

    const nav = await getDynamicNavigation();

    expect(nav).toEqual([
      {
        label: '59º Congresso Nacional de Memória',
        href: '/g/59-congresso-nacional-de-memoria',
        children: [
          { label: '1º Dia — Abertura', href: '/c/59-congresso-1-dia-abertura' },
          { label: '2º Dia — Painéis', href: '/c/59-congresso-2-dia-paineis' },
        ],
      },
      {
        label: 'Personalidades',
        href: '/p',
      },
    ]);
  });

  it('retorna link padrão para o acervo quando não há grupos ou coleções cadastrados', async () => {
    db.prisma.group.findMany.mockResolvedValue([]);
    db.prisma.collection.findMany.mockResolvedValue([]);
    db.prisma.person.count.mockResolvedValue(0);
    db.prisma.page.findMany.mockResolvedValue([]);

    const nav = await getDynamicNavigation();

    expect(nav).toEqual([
      {
        label: 'Acervo',
        href: '/busca',
      },
    ]);
  });

  it('inclui páginas personalizadas publicadas que possuem showInNav: true', async () => {
    db.prisma.group.findMany.mockResolvedValue([]);
    db.prisma.collection.findMany.mockResolvedValue([]);
    db.prisma.person.count.mockResolvedValue(0);
    db.prisma.page.findMany.mockResolvedValue([
      { slug: 'historia', title: 'Nossa História' },
      { slug: 'galeria-presidentes', title: 'Presidentes' },
    ]);

    const nav = await getDynamicNavigation();

    expect(db.prisma.page.findMany).toHaveBeenCalledWith({
      where: {
        status: PublishStatus.PUBLICADO,
        showInNav: true,
      },
      orderBy: [{ position: 'asc' }, { title: 'asc' }],
      select: { slug: true, title: true },
    });

    expect(nav).toEqual([
      { label: 'Nossa História', href: '/historia' },
      { label: 'Presidentes', href: '/galeria-presidentes' },
    ]);
  });
});

describe('getPeopleForGrid — grade de personalidades', () => {
  it('sem slugs e sem cargos definidos, retorna array vazio e não consulta o banco', async () => {
    const res = await getPeopleForGrid({});
    expect(res).toEqual([]);
    expect(db.prisma.person.findMany).not.toHaveBeenCalled();
  });

  it('quando slugs são fornecidos, filtra estritamente pelos slugs especificados', async () => {
    db.prisma.person.findMany.mockResolvedValue([
      {
        id: 'p1',
        slug: 'carlos-siqueira',
        name: 'Carlos Siqueira',
        roles: [],
        _count: { items: 10 },
      },
    ]);

    const res = await getPeopleForGrid({ slugs: ['carlos-siqueira'] });
    expect(res).toHaveLength(1);
    expect(res[0].slug).toBe('carlos-siqueira');

    const args = ultimoArgumento(db.prisma.person.findMany);
    expect(args.where.slug).toEqual({ in: ['carlos-siqueira'] });
    expect(args.where.status).toBe(PublishStatus.PUBLICADO);
  });

  it('quando cargos são fornecidos sem slugs, filtra pelos cargos informados', async () => {
    db.prisma.person.findMany.mockResolvedValue([
      {
        id: 'p2',
        slug: 'personalidade-historica',
        name: 'Personalidade Histórica',
        roles: [{ title: 'Presidente Nacional', period: '1993-2005', position: 1 }],
        _count: { items: 25 },
      },
    ]);

    const res = await getPeopleForGrid({ roleTitles: ['Presidente Nacional'] });
    expect(res).toHaveLength(1);

    const args = ultimoArgumento(db.prisma.person.findMany);
    expect(args.where.roles).toEqual({
      some: {
        title: { in: ['Presidente Nacional'] },
      },
    });
    expect(args.where.status).toBe(PublishStatus.PUBLICADO);
  });
});


