import { describe, it, expect, vi, beforeEach } from 'vitest';
import { RESERVED_SLUGS, isReservedSlug } from '@/lib/pages/reserved-slugs';
import { PublishStatus } from '@/generated/prisma';

const db = vi.hoisted(() => ({
  prisma: {
    page: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
    },
  },
}));
vi.mock('@/lib/db', () => db);

import { getPageBySlug, getPageById, listPages } from '@/lib/pages';

beforeEach(() => vi.clearAllMocks());

describe('reserved-slugs', () => {
  it('identifica corretamente slugs essenciais do sistema', () => {
    expect(isReservedSlug('admin')).toBe(true);
    expect(isReservedSlug('busca')).toBe(true);
    expect(isReservedSlug('c')).toBe(true);
    expect(isReservedSlug('p')).toBe(true);
    expect(isReservedSlug('item')).toBe(true);
    expect(isReservedSlug('api')).toBe(true);
    expect(isReservedSlug('sitemap.xml')).toBe(true);
  });

  it('é case-insensitive e ignora espaços nas pontas', () => {
    expect(isReservedSlug(' Admin ')).toBe(true);
    expect(isReservedSlug('BUSCA')).toBe(true);
  });

  it('libera slugs válidos de páginas customizadas', () => {
    expect(isReservedSlug('galeria-de-presidentes')).toBe(false);
    expect(isReservedSlug('sobre-a-fundacao')).toBe(false);
    expect(isReservedSlug('linha-do-tempo-especial')).toBe(false);
    expect(isReservedSlug('')).toBe(false);
  });

  it('a coleção RESERVED_SLUGS contém as rotas descritas no plano', () => {
    expect(RESERVED_SLUGS.has('admin')).toBe(true);
    expect(RESERVED_SLUGS.has('contribuir')).toBe(true);
    expect(RESERVED_SLUGS.has('entrar')).toBe(true);
    expect(RESERVED_SLUGS.has('cadastro')).toBe(true);
  });
});

describe('getPageBySlug', () => {
  it('consulta página no banco pelo slug', async () => {
    const fakePage = {
      id: 'page-1',
      slug: 'nossa-historia',
      title: 'Nossa História',
      status: PublishStatus.PUBLICADO,
      sections: [],
    };
    db.prisma.page.findUnique.mockResolvedValue(fakePage);

    const result = await getPageBySlug('nossa-historia');
    expect(result).toEqual(fakePage);
    expect(db.prisma.page.findUnique).toHaveBeenCalledWith({
      where: { slug: 'nossa-historia' },
    });
  });

  it('retorna null para slug vazio', async () => {
    const result = await getPageBySlug('');
    expect(result).toBeNull();
    expect(db.prisma.page.findUnique).not.toHaveBeenCalled();
  });

  it('retorna null se ocorrer erro de banco', async () => {
    db.prisma.page.findUnique.mockRejectedValue(new Error('Connection lost'));
    const result = await getPageBySlug('qualquer');
    expect(result).toBeNull();
  });
});

describe('getPageById', () => {
  it('consulta página pelo id', async () => {
    const fakePage = { id: 'page-1', title: 'Teste' };
    db.prisma.page.findUnique.mockResolvedValue(fakePage);

    const result = await getPageById('page-1');
    expect(result).toEqual(fakePage);
    expect(db.prisma.page.findUnique).toHaveBeenCalledWith({
      where: { id: 'page-1' },
    });
  });

  it('retorna null para id vazio', async () => {
    const result = await getPageById('');
    expect(result).toBeNull();
  });
});

describe('listPages', () => {
  it('lista páginas ordenadas por position asc e createdAt desc', async () => {
    const pages = [
      { id: '1', position: 0, title: 'A' },
      { id: '2', position: 1, title: 'B' },
    ];
    db.prisma.page.findMany.mockResolvedValue(pages);

    const result = await listPages();
    expect(result).toEqual(pages);
    expect(db.prisma.page.findMany).toHaveBeenCalledWith({
      where: undefined,
      orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
    });
  });

  it('filtra por status quando fornecido', async () => {
    db.prisma.page.findMany.mockResolvedValue([]);

    await listPages({ status: PublishStatus.PUBLICADO });
    expect(db.prisma.page.findMany).toHaveBeenCalledWith({
      where: { status: PublishStatus.PUBLICADO },
      orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
    });
  });
});
