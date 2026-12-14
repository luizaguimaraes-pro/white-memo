// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import GroupsPage, { generateMetadata } from '../page';
import { prisma } from '@/lib/db';
import { requireRole, CAN_EDIT } from '@/lib/auth';
import { getTenantVocabulary } from '@/lib/brand/tenant';
import { DEFAULT_VOCABULARY } from '@/lib/brand/vocabulary';

vi.mock('@/lib/auth', () => ({
  requireRole: vi.fn(),
  CAN_EDIT: ['ADMIN', 'CURADOR', 'COLABORADOR'],
}));

vi.mock('@/lib/db', () => ({
  prisma: {
    group: {
      findMany: vi.fn(),
      count: vi.fn(),
    },
  },
}));

vi.mock('@/lib/brand/tenant', () => ({
  getTenantVocabulary: vi.fn(),
}));

vi.mock('../client', () => ({
  GroupsClient: vi.fn((props) => (
    <div
      data-testid="groups-client"
      data-props={JSON.stringify({
        total: props.total,
        currentFeatured: props.currentFeatured,
        currentHasCollections: props.currentHasCollections,
        currentSort: props.currentSort,
        currentQuery: props.currentQuery,
        currentViewMode: props.currentViewMode,
        currentPage: props.currentPage,
        pageSize: props.pageSize,
      })}
    />
  )),
}));

describe('GroupsPage (Server Component)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireRole).mockResolvedValue({ id: 'u-admin', role: 'ADMIN' } as never);
    vi.mocked(getTenantVocabulary).mockResolvedValue(DEFAULT_VOCABULARY);
    vi.mocked(prisma.group.findMany).mockResolvedValue([] as never);
    vi.mocked(prisma.group.count).mockResolvedValue(0);
  });

  it('gera metadados com título dinâmico de grupos', async () => {
    const meta = await generateMetadata();
    expect(meta.title).toContain('Grupos');
  });

  it('executa consultas Prisma com os filtros corretos a partir de searchParams', async () => {
    await GroupsPage({
      searchParams: Promise.resolve({
        q: 'congresso',
        featured: 'true',
        hasCollections: 'true',
        sort: 'az',
        pagina: '2',
        itens: '12',
        modo: 'grade',
      }),
    });

    expect(requireRole).toHaveBeenCalledWith(CAN_EDIT, '/admin/grupos');
    expect(prisma.group.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          AND: expect.arrayContaining([
            { featured: true },
            {
              OR: [
                { collections: { some: {} } },
                { items: { some: {} } },
                { children: { some: {} } },
              ],
            },
          ]),
        }),
        orderBy: { name: 'asc' },
        skip: undefined,
        take: undefined,
      })
    );
  });

  it('utiliza ordenação por criação (mais recentes) como padrão quando nenhum sort for fornecido', async () => {
    await GroupsPage({
      searchParams: Promise.resolve({}),
    });

    expect(requireRole).toHaveBeenCalledWith(CAN_EDIT, '/admin/grupos');
    expect(prisma.group.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {},
        orderBy: { createdAt: 'desc' },
        skip: 0,
        take: 24,
      })
    );
  });
});
