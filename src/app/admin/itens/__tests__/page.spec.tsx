// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import ItemsPage, { generateMetadata } from '../page';
import { PublishStatus, MediaType, Role } from '@/generated/prisma';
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
    item: {
      findMany: vi.fn(),
      count: vi.fn(),
      groupBy: vi.fn(),
    },
    collection: {
      findMany: vi.fn(),
    },
    group: {
      findMany: vi.fn(),
    },
  },
}));

vi.mock('@/lib/brand/tenant', () => ({
  getTenantVocabulary: vi.fn(),
}));

vi.mock('../client', () => ({
  ItemsClient: vi.fn((props) => <div data-testid="items-client" data-props={JSON.stringify({
    total: props.total,
    currentStatus: props.currentStatus,
    currentType: props.currentType,
    currentCollectionId: props.currentCollectionId,
    currentGroupId: props.currentGroupId,
    currentSort: props.currentSort,
    currentQuery: props.currentQuery,
    currentViewMode: props.currentViewMode,
    currentPage: props.currentPage,
    pageSize: props.pageSize,
  })} />),
}));

describe('ItemsPage (Server Component)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireRole).mockResolvedValue({ id: 'u-admin', role: Role.ADMIN } as never);
    vi.mocked(getTenantVocabulary).mockResolvedValue(DEFAULT_VOCABULARY);
    vi.mocked(prisma.item.findMany).mockResolvedValue([] as never);
    vi.mocked(prisma.item.count).mockResolvedValue(0);
    vi.mocked(prisma.item.groupBy).mockResolvedValue([
      { status: PublishStatus.PUBLICADO, _count: { _all: 10 } },
      { status: PublishStatus.RASCUNHO, _count: { _all: 2 } },
    ] as never);
    vi.mocked(prisma.collection.findMany).mockResolvedValue([
      { id: 'col-1', title: 'Coleção Teste', groupId: 'grp-1' },
    ] as never);
    vi.mocked(prisma.group.findMany).mockResolvedValue([
      { id: 'grp-1', name: 'Grupo Teste' },
    ] as never);
  });

  it('gera metadados com título dinâmico do vocabulário', async () => {
    const meta = await generateMetadata();
    expect(meta.title).toContain('Itens do acervo');
  });

  it('executa consultas Prisma com os filtros corretos a partir de searchParams', async () => {
    await ItemsPage({
      searchParams: Promise.resolve({
        q: 'documento',
        status: PublishStatus.PUBLICADO,
        type: MediaType.DOCUMENTO,
        collectionId: 'col-1',
        groupId: 'grp-1',
        sort: 'az',
        pagina: '2',
        itens: '12',
        modo: 'grade',
      }),
    });

    expect(prisma.item.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: PublishStatus.PUBLICADO,
          type: MediaType.DOCUMENTO,
          collections: {
            some: {
              collectionId: 'col-1',
              collection: { groupId: 'grp-1' },
            },
          },
        }),
        orderBy: { title: 'asc' },
        skip: undefined,
        take: undefined,
      })
    );
  });

  it('utiliza defaults seguros quando nenhum searchParam for fornecido e valida RBAC CAN_EDIT', async () => {
    await ItemsPage({
      searchParams: Promise.resolve({}),
    });

    expect(requireRole).toHaveBeenCalledWith(CAN_EDIT, '/admin/itens');
    expect(prisma.item.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {},
        orderBy: { createdAt: 'desc' },
        skip: 0,
        take: 24,
      })
    );
  });
});
