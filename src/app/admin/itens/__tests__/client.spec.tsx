// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ItemsClient, type ItemsClientProps } from '../client';
import { PublishStatus, MediaType } from '@/generated/prisma';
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
  deleteItem: vi.fn(),
}));

const mockVocabulary = DEFAULT_VOCABULARY;

const mockStats = {
  all: 1705,
  rascunho: 10,
  emRevisao: 5,
  aprovado: 25,
  publicado: 1650,
  arquivado: 15,
};

const mockItems = [
  {
    id: 'item-1',
    slug: 'declaracao-de-exclusividade',
    title: 'Declaração de Exclusividade',
    description: 'Certidão oficial',
    type: MediaType.DOCUMENTO,
    status: PublishStatus.PUBLICADO,
    updatedAt: new Date('2026-09-07T10:00:00Z'),
    collections: [
      {
        collection: {
          id: 'col-1',
          title: 'Certidões e Regularidade',
          groupId: 'grp-1',
          group: { id: 'grp-1', name: 'Gestão 2024–2026' },
        },
      },
    ],
    files: [
      {
        thumbnailUrl: '/thumb1.jpg',
        url: '/file1.pdf',
        mimeType: 'application/pdf',
      },
    ],
  },
  {
    id: 'item-2',
    slug: 'registro-fotografico',
    title: 'Registro Fotográfico Oficial',
    description: 'Fotos do encerramento',
    type: MediaType.IMAGEM,
    status: PublishStatus.EM_REVISAO,
    updatedAt: new Date('2026-09-06T10:00:00Z'),
    collections: [
      {
        collection: {
          id: 'col-2',
          title: 'Congressos',
          groupId: null,
          group: null,
        },
      },
    ],
    files: [
      {
        thumbnailUrl: '/thumb2.jpg',
        url: '/photo.jpg',
        mimeType: 'image/jpeg',
      },
    ],
  },
];

const defaultProps: ItemsClientProps = {
  initialItems: mockItems,
  total: 2,
  currentPage: 1,
  pageSize: 24,
  currentStatus: '',
  currentType: '',
  currentCollectionId: '',
  currentGroupId: '',
  currentSort: 'recentes',
  currentQuery: '',
  currentViewMode: 'lista',
  stats: mockStats,
  collections: [
    { id: 'col-1', title: 'Certidões e Regularidade', groupId: 'grp-1' },
    { id: 'col-2', title: 'Congressos', groupId: null },
  ],
  groups: [{ id: 'grp-1', name: 'Gestão 2024–2026' }],
  vocabulary: mockVocabulary,
};

describe('ItemsClient', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchParams = new URLSearchParams();
  });

  it('renderiza título, contador total e cards de status', () => {
    render(<ItemsClient {...defaultProps} />);

    expect(screen.getByText('Itens do acervo')).toBeInTheDocument();
    expect(screen.getByText(/2 itens registrados no acervo/i)).toBeInTheDocument();

    // KPI Cards
    expect(screen.getByText('1705')).toBeInTheDocument(); // Total
    expect(screen.getByText('10')).toBeInTheDocument(); // Incompletos
    expect(screen.getByText('5')).toBeInTheDocument(); // Em revisão
    expect(screen.getByText('25')).toBeInTheDocument(); // Aprovados
    expect(screen.getByText('1650')).toBeInTheDocument(); // Publicados
    expect(screen.getByText('15')).toBeInTheDocument(); // Arquivados
  });

  it('navega ao clicar no KPI card de status', () => {
    render(<ItemsClient {...defaultProps} />);

    const emRevisaoBtn = screen.getByText('Em análise editorial').closest('button');
    expect(emRevisaoBtn).not.toBeNull();
    fireEvent.click(emRevisaoBtn!);

    expect(mockPush).toHaveBeenCalledWith('/admin/itens?status=EM_REVISAO');
  });

  it('navega ao submeter termo de busca no input', () => {
    render(<ItemsClient {...defaultProps} />);

    const searchInput = screen.getByPlaceholderText(/informe o título ou termo para buscar no acervo/i);
    fireEvent.change(searchInput, { target: { value: 'Exclusividade' } });
    fireEvent.keyDown(searchInput, { key: 'Enter', code: 'Enter' });

    expect(mockPush).toHaveBeenCalledWith('/admin/itens?q=Exclusividade');
  });

  it('alterna para modo grade ao clicar no botão de Grade', () => {
    render(<ItemsClient {...defaultProps} />);

    const gradeBtn = screen.getByTitle(/visualização em grade/i);
    fireEvent.click(gradeBtn);

    expect(mockPush).toHaveBeenCalledWith('/admin/itens?modo=grade');
  });

  it('limpa todos os filtros ao clicar no botão Limpar quando houver filtro ativo', () => {
    mockSearchParams = new URLSearchParams('status=PUBLICADO&q=teste');
    render(
      <ItemsClient
        {...defaultProps}
        currentStatus="PUBLICADO"
        currentQuery="teste"
      />
    );

    const clearBtn = screen.getByTitle(/limpar todos os filtros/i);
    expect(clearBtn).toBeInTheDocument();
    fireEvent.click(clearBtn);

    expect(mockPush).toHaveBeenCalledWith('/admin/itens');
  });

  it('exibe o estado vazio amigável quando nenhum item for encontrado', () => {
    render(<ItemsClient {...defaultProps} initialItems={[]} total={0} />);

    expect(screen.getByText(/nenhum item encontrado/i)).toBeInTheDocument();
  });
});
