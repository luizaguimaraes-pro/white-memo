// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import CollectionsPage, { generateMetadata } from '../page';
import { PublishStatus, CollectionKind } from '@/generated/prisma';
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
    collection: {
      findMany: vi.fn(),
      count: vi.fn(),
      groupBy: vi.fn(),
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
  CollectionsClient: vi.fn((props) => (
    <div
      data-testid="collections-client"
      data-props={JSON.stringify({
        total: props.total,
        currentStatus: props.currentStatus,
        currentGroupId: props.currentGroupId,
        currentFeatured: props.currentFeatured,
        currentKind: props.currentKind,
        currentSort: props.currentSort,
        currentQuery: props.currentQuery,
        currentViewMode: props.currentViewMode,
        currentPage: props.currentPage,
        pageSize: props.pageSize,
      })}
    />
  )),
}));

describe('CollectionsPage (Server Component)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireRole).mockResolvedValue({ id: 'u-admin', role: 'ADMIN' } as never);
    vi.mocked(getTenantVocabulary).mockResolvedValue(DEFAULT_VOCABULARY);
    vi.mocked(prisma.collection.findMany).mockResolvedValue([] as never);
    vi.mocked(prisma.collection.count).mockResolvedValue(0);
    vi.mocked(prisma.collection.groupBy).mockResolvedValue([
      { status: PublishStatus.PUBLICADO, _count: { _all: 5 } },
      { status: PublishStatus.RASCUNHO, _count: { _all: 1 } },
    ] as never);
    vi.mocked(prisma.group.findMany).mockResolvedValue([
      { id: 'grp-1', name: 'Grupo Teste' },
    ] as never);
  });

  it('gera metadados com título dinâmico de coleções', async () => {
    const meta = await generateMetadata();
    expect(meta.title).toContain('Coleções');
  });

  it('executa consultas Prisma com os filtros corretos a partir de searchParams', async () => {
    await CollectionsPage({
      searchParams: Promise.resolve({
        q: 'congresso',
        status: PublishStatus.PUBLICADO,
        groupId: 'grp-1',
        featured: 'true',
        kind: CollectionKind.PADRAO,
        sort: 'az',
        pagina: '2',
        itens: '12',
        modo: 'grade',
      }),
    });

    expect(requireRole).toHaveBeenCalledWith(CAN_EDIT, '/admin/colecoes');
    expect(prisma.collection.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: PublishStatus.PUBLICADO,
          groupId: 'grp-1',
          featured: true,
          kind: CollectionKind.PADRAO,
        }),
        orderBy: { title: 'asc' },
        skip: undefined,
        take: undefined,
      })
    );
  });

  it('utiliza ordenação por catálogo como padrão quando nenhum sort for fornecido', async () => {
    await CollectionsPage({
      searchParams: Promise.resolve({}),
    });

    expect(requireRole).toHaveBeenCalledWith(CAN_EDIT, '/admin/colecoes');
    expect(prisma.collection.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {},
        orderBy: [{ group: { position: 'asc' } }, { position: 'asc' }],
        skip: 0,
        take: 24,
      })
    );
  });
});
