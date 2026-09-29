// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import CollectionPage from '../page';

vi.mock('next/navigation', () => ({
  useRouter: vi.fn(() => ({ push: vi.fn(), replace: vi.fn() })),
  usePathname: vi.fn(() => '/c/59-congresso-2-dia-paineis'),
  useSearchParams: vi.fn(() => new URLSearchParams()),
  notFound: vi.fn(),
}));

vi.mock('@/lib/brand/tenant', () => ({
  getTenantConfig: vi.fn().mockResolvedValue({
    institution: { name: 'Acervo Histórico', url: 'https://memoria.exemplo.org' },
  }),
  getTenantSkin: vi.fn().mockResolvedValue({
    id: 'institucional-moderno',
    layout: { itemDisplay: 'grid', proseWidth: 65 },
  }),
  getTenantVocabulary: vi.fn().mockResolvedValue({
    person: { one: 'Personalidade', many: 'Personalidades' },
  }),
}));

vi.mock('@/components/acervo', () => ({
  Breadcrumbs: ({ trail }: { trail: Array<{ label: string }> }) => (
    <nav data-testid="breadcrumbs">{trail.map((t) => t.label).join(' > ')}</nav>
  ),
  Eyebrow: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  EmptyState: ({ title }: { title: string }) => <div>{title}</div>,
  ItemCard: ({ title }: { title: string }) => <div data-testid="item-card">{title}</div>,
  Pagination: ({ ariaLabel }: { ariaLabel?: string }) => (
    <nav aria-label={ariaLabel}>Paginação</nav>
  ),
}));

vi.mock('@/lib/queries', () => ({
  getCollectionWithPaginatedItems: vi.fn().mockResolvedValue({
    collection: {
      id: 'col-1',
      slug: '59-congresso-2-dia-paineis',
      title: '2º Dia — Painéis Técnicos e Palestras',
      description: 'Cobertura do segundo dia de atividades.',
      eyebrow: '2º DIA',
      group: { name: '59º Congresso Nacional de Memória', slug: '59-congresso-nacional-de-memoria' },
      people: [],
    },
    items: [
      {
        item: {
          id: 'item-1',
          slug: 'foto-001',
          title: 'Foto 001',
          description: 'Painel de abertura',
          type: 'IMAGEM',
          datePrecision: 'DIA',
          dateStart: new Date('2026-06-11T09:00:00.000Z'),
          dateEnd: null,
          files: [{ url: 'https://example.com/foto1.jpg', thumbnailUrl: null }],
        },
      },
    ],
    total: 732,
    page: 1,
    perPage: 24,
    pages: 31,
    typeCounts: { IMAGEM: 732, DOCUMENTO: 0, VIDEO: 0, AUDIO: 0 },
  }),
}));

describe('CollectionPage (Página de Coleção Paginada e com Filtros)', () => {
  it('renderiza título, filtros em dropdown de tipo e ordenação, busca e paginação', async () => {
    const pageComponent = await CollectionPage({
      params: Promise.resolve({ slug: '59-congresso-2-dia-paineis' }),
      searchParams: Promise.resolve({}),
    });

    render(pageComponent);

    expect(screen.getByText('2º Dia — Painéis Técnicos e Palestras')).toBeDefined();
    expect(screen.getByText(/Exibindo 1–24 de 732 itens/i)).toBeDefined();
    expect(screen.getByRole('search')).toBeDefined();

    // Botões dos dropdowns ao lado da barra de busca
    const typeBtn = screen.getByRole('button', { name: /Filtrar tipo de mídia/i });
    expect(typeBtn).toBeDefined();

    const sortBtn = screen.getByRole('button', { name: /Ordenar acervo/i });
    expect(sortBtn).toBeDefined();

    // Ao clicar no dropdown de Tipo, exibe as opções
    fireEvent.click(typeBtn);
    expect(screen.getByRole('link', { name: /Imagens/i })).toBeDefined();

    // Ao clicar no dropdown de Ordenação, exibe as opções
    fireEvent.click(sortBtn);
    expect(screen.getByRole('link', { name: /Mais recentes/i })).toBeDefined();

    expect(screen.getByRole('navigation', { name: /Paginação da coleção/i })).toBeDefined();
  });
});
