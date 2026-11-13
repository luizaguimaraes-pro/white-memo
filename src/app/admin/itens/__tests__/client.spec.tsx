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
    createdAt: new Date('2026-09-07T10:00:00Z'),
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
    createdAt: new Date('2026-09-06T10:00:00Z'),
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

  it('renderiza título, contador total e tabs de status (sem números confusos)', () => {
    render(<ItemsClient {...defaultProps} />);

    expect(screen.getByText('Itens do acervo')).toBeInTheDocument();
    expect(screen.getByText(/2 itens registrados no acervo/i)).toBeInTheDocument();

    // Tabs de status (Todos, Rascunhos, Revisão, Aprovados, Publicados)
    expect(screen.getByRole('button', { name: 'Todos' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Rascunhos' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Revisão' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Aprovados' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Publicados' })).toBeInTheDocument();

    // Garante que não há contadores numéricos soltos confundindo o usuário
    expect(screen.queryByText('1705')).not.toBeInTheDocument();
    expect(screen.queryByText('Em análise editorial')).not.toBeInTheDocument();
  });

  it('navega ao clicar na tab de status', () => {
    render(<ItemsClient {...defaultProps} />);

    const emRevisaoBtn = screen.getByRole('button', { name: 'Revisão' });
    expect(emRevisaoBtn).not.toBeNull();
    fireEvent.click(emRevisaoBtn);

    expect(mockPush).toHaveBeenCalledWith('/admin/itens?status=EM_REVISAO');
  });

  it('navega ao submeter termo de busca no input', () => {
    render(<ItemsClient {...defaultProps} />);

    const searchInput = screen.getByPlaceholderText(/buscar por título ou descrição/i);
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
