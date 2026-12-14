// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { GroupsClient, type GroupsClientProps } from '../client';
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
  deleteGroup: vi.fn(),
  getGroupsForReorder: vi.fn().mockResolvedValue([]),
  reorderGroups: vi.fn().mockResolvedValue(undefined),
}));

const mockStats = {
  all: 42,
  featured: 18,
  notFeatured: 24,
  withCollections: 35,
  empty: 7,
};

const mockGroups = [
  {
    id: 'grp-1',
    slug: 'congresso-nacional-institucional',
    name: 'Congresso Nacional Institucional',
    description: 'Documentos do congresso',
    coverUrl: '/cover1.jpg',
    eyebrow: 'CONGRESSO',
    position: 0,
    featured: true,
    updatedAt: new Date('2026-09-07T10:00:00Z'),
    _count: { collections: 3 },
  },
  {
    id: 'grp-2',
    slug: 'biblioteca-e-publicacoes-tecnicas',
    name: 'Biblioteca e Publicações Técnicas',
    description: 'Publicações previdenciárias',
    coverUrl: '/cover2.jpg',
    eyebrow: 'PUBLICACOES',
    position: 2,
    featured: true,
    updatedAt: new Date('2026-09-06T10:00:00Z'),
    _count: { collections: 3 },
  },
  {
    id: 'grp-3',
    slug: 'institucional-e-certidoes',
    name: 'Institucional e Certidões',
    description: 'Documentos cadastrais',
    coverUrl: '/cover3.jpg',
    eyebrow: null,
    position: 3,
    featured: false,
    updatedAt: new Date('2026-09-05T10:00:00Z'),
    _count: { collections: 1 },
  },
];

const defaultProps: GroupsClientProps = {
  initialGroups: mockGroups,
  total: 3,
  currentPage: 1,
  pageSize: 24,
  currentFeatured: '',
  currentHasCollections: '',
  currentSort: 'recentes',
  currentQuery: '',
  currentViewMode: 'lista',
  stats: mockStats,
  vocabulary: DEFAULT_VOCABULARY,
};

describe('GroupsClient', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchParams = new URLSearchParams();
  });

  it('renderiza título, contador total e cards de status/KPI', () => {
    render(<GroupsClient {...defaultProps} />);

    expect(screen.getByText('Grupos')).toBeInTheDocument();
    expect(screen.getByText(/3 grupos registrados/i)).toBeInTheDocument();

    // KPI Cards
    expect(screen.getByText('42')).toBeInTheDocument(); // Total
    expect(screen.getByText('18')).toBeInTheDocument(); // Destaques
    expect(screen.getByText('24')).toBeInTheDocument(); // Padrão
    expect(screen.getByText('35')).toBeInTheDocument(); // Ativos
    expect(screen.getByText('7')).toBeInTheDocument(); // Vazios
  });

  it('navega ao clicar no KPI card de Destaque', () => {
    render(<GroupsClient {...defaultProps} />);

    const destaqueBtn = screen.getByText('Com selo de destaque').closest('button');
    expect(destaqueBtn).not.toBeNull();
    fireEvent.click(destaqueBtn!);

    expect(mockPush).toHaveBeenCalledWith('/admin/grupos?featured=true');
  });

  it('navega ao submeter termo de busca no input', () => {
    render(<GroupsClient {...defaultProps} />);

    const searchInput = screen.getByPlaceholderText(/informe o nome ou termo para filtrar/i);
    fireEvent.change(searchInput, { target: { value: 'Institucional' } });
    fireEvent.keyDown(searchInput, { key: 'Enter', code: 'Enter' });

    expect(mockPush).toHaveBeenCalledWith('/admin/grupos?q=Institucional');
  });

  it('alterna para modo grade ao clicar no botão de Grade', () => {
    render(<GroupsClient {...defaultProps} />);

    const gradeBtn = screen.getByTitle(/visualização em grade/i);
    fireEvent.click(gradeBtn);

    expect(mockPush).toHaveBeenCalledWith('/admin/grupos?modo=grade');
  });

  it('limpa todos os filtros ao clicar no botão Limpar quando houver filtro ativo', () => {
    mockSearchParams = new URLSearchParams('featured=true&q=teste');
    render(
      <GroupsClient
        {...defaultProps}
        currentFeatured="true"
        currentQuery="teste"
      />
    );

    const clearBtn = screen.getByTitle(/limpar todos os filtros/i);
    expect(clearBtn).toBeInTheDocument();
    fireEvent.click(clearBtn);

    expect(mockPush).toHaveBeenCalledWith('/admin/grupos');
  });

  it('exibe o estado vazio amigável quando nenhum grupo for encontrado', () => {
    render(<GroupsClient {...defaultProps} initialGroups={[]} total={0} />);

    expect(screen.getByText(/nenhum grupo encontrado/i)).toBeInTheDocument();
  });
});
