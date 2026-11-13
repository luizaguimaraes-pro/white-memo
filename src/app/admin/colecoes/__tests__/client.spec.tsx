// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CollectionsClient, type CollectionsClientProps } from '../client';
import { PublishStatus, CollectionKind } from '@/generated/prisma';
import { DEFAULT_VOCABULARY } from '@/lib/brand/vocabulary';

const mockPush = vi.fn();
let mockSearchParams = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  useSearchParams: () => mockSearchParams,
}));

vi.mock('@/app/admin/actions', () => ({
  deleteCollection: vi.fn(),
  getCollectionsForReorder: vi.fn().mockResolvedValue([]),
  reorderCollections: vi.fn().mockResolvedValue(undefined),
}));

const mockStats = {
  all: 7,
  rascunho: 1,
  emRevisao: 1,
  aprovado: 1,
  publicado: 4,
  arquivado: 0,
};

const mockCollections = [
  {
    id: 'col-1',
    slug: '1-dia-abertura',
    title: '1º Dia — Abertura e Solenidades',
    description: 'Sessão solene de abertura',
    coverUrl: '/cover1.jpg',
    eyebrow: 'DESTAQUE',
    featured: true,
    kind: CollectionKind.PADRAO,
    status: PublishStatus.PUBLICADO,
    position: 0,
    updatedAt: new Date('2026-09-07T10:00:00Z'),
    group: { id: 'grp-1', name: 'Congresso Nacional Institucional' },
    _count: { items: 461 },
  },
  {
    id: 'col-2',
    slug: 'regimes-proprios',
    title: 'REGIMES PRÓPRIOS - Aspectos Relevantes',
    description: 'Biblioteca e Publicações',
    coverUrl: '/cover2.jpg',
    eyebrow: null,
    featured: false,
    kind: CollectionKind.PADRAO,
    status: PublishStatus.PUBLICADO,
    position: 1,
    updatedAt: new Date('2026-09-06T10:00:00Z'),
    group: { id: 'grp-2', name: 'Biblioteca e Publicações Técnicas' },
    _count: { items: 19 },
  },
];

const defaultProps: CollectionsClientProps = {
  initialCollections: mockCollections,
  total: 2,
  currentPage: 1,
  pageSize: 24,
  currentStatus: '',
  currentGroupId: '',
  currentFeatured: '',
  currentKind: '',
  currentSort: 'posicao',
  currentQuery: '',
  currentViewMode: 'lista',
  stats: mockStats,
  groups: [
    { id: 'grp-1', name: 'Congresso Nacional Institucional' },
    { id: 'grp-2', name: 'Biblioteca e Publicações Técnicas' },
  ],
  vocabulary: DEFAULT_VOCABULARY,
};

describe('CollectionsClient', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchParams = new URLSearchParams();
  });

  it('renderiza título, contador total e cards de status', () => {
    render(<CollectionsClient {...defaultProps} />);

    expect(screen.getByText('Coleções')).toBeInTheDocument();
    expect(screen.getByText(/2 coleções registradas/i)).toBeInTheDocument();

    // KPI Cards
    expect(screen.getByText('7')).toBeInTheDocument(); // Total
    expect(screen.getByText('4')).toBeInTheDocument(); // Publicados
    expect(screen.queryByText('Arquivados')).not.toBeInTheDocument();
  });

  it('navega ao clicar no KPI card de status', () => {
    render(<CollectionsClient {...defaultProps} />);

    const publicadosBtn = screen.getByText('Visíveis no acervo').closest('button');
    expect(publicadosBtn).not.toBeNull();
    fireEvent.click(publicadosBtn!);

    expect(mockPush).toHaveBeenCalledWith('/admin/colecoes?status=PUBLICADO');
  });

  it('navega ao submeter termo de busca no input', () => {
    render(<CollectionsClient {...defaultProps} />);

    const searchInput = screen.getByPlaceholderText(/informe o título ou termo para buscar/i);
    fireEvent.change(searchInput, { target: { value: 'Institucional' } });
    fireEvent.keyDown(searchInput, { key: 'Enter', code: 'Enter' });

    expect(mockPush).toHaveBeenCalledWith('/admin/colecoes?q=Institucional');
  });

  it('alterna para modo grade ao clicar no botão de Grade', () => {
    render(<CollectionsClient {...defaultProps} />);

    const gradeBtn = screen.getByTitle(/visualização em grade/i);
    fireEvent.click(gradeBtn);

    expect(mockPush).toHaveBeenCalledWith('/admin/colecoes?modo=grade');
  });

  it('limpa todos os filtros ao clicar no botão Limpar quando houver filtro ativo', () => {
    mockSearchParams = new URLSearchParams('status=PUBLICADO&q=teste');
    render(
      <CollectionsClient
        {...defaultProps}
        currentStatus="PUBLICADO"
        currentQuery="teste"
      />
    );

    const clearBtn = screen.getByTitle(/limpar todos os filtros/i);
    expect(clearBtn).toBeInTheDocument();
    fireEvent.click(clearBtn);

    expect(mockPush).toHaveBeenCalledWith('/admin/colecoes');
  });

  it('exibe o estado vazio amigável quando nenhuma coleção for encontrada', () => {
    render(<CollectionsClient {...defaultProps} initialCollections={[]} total={0} />);

    expect(screen.getByText(/nenhuma coleção encontrada/i)).toBeInTheDocument();
  });
});
