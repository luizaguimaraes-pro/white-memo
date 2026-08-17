// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import type { HomeSection } from '@/lib/brand/contract';
import type { HomeRepository } from '@/lib/home/repository';

/* ── Despachante ──────────────────────────────────────────────────────── */

/**
 * O registro real traz seções assíncronas (consultam o acervo). O despachante
 * é testado contra dublês síncronos: o que interessa aqui é a escolha do
 * renderizador, o contexto entregue e o silêncio diante de tipo desconhecido.
 */
vi.mock('@/components/home/registry', async (importarOriginal) => {
  const original = await importarOriginal<typeof import('@/components/home/registry')>();
  return {
    ...original,
    SECTIONS: {
      intro: ({ section, ctx }: { section: { body?: string }; ctx: { first: boolean } }) => (
        <div data-testid="intro" data-primeira={String(ctx.first)}>
          {section.body}
        </div>
      ),
      search: ({ ctx }: { ctx: { first: boolean } }) => (
        <div data-testid="search" data-primeira={String(ctx.first)} />
      ),
    },
  };
});

const { HomeSections } = await import('@/components/home/home-sections');

const repositorio = {
  featuredCollections: vi.fn(),
  collectionsOfGroup: vi.fn(),
  collectionRows: vi.fn(),
  recentItems: vi.fn(),
} as unknown as HomeRepository;

describe('HomeSections — despachante', () => {
  it('renderiza as seções na ordem declarada na configuração', () => {
    const secoes: HomeSection[] = [
      { type: 'intro', body: 'Primeiro' },
      { type: 'search' },
    ];
    const { container } = render(<HomeSections sections={secoes} repo={repositorio} />);

    const filhos = [...container.querySelectorAll('[data-testid]')].map((n) => n.getAttribute('data-testid'));
    expect(filhos).toEqual(['intro', 'search']);
  });

  it('marca só a primeira seção como primeira — muda o respiro e o foco', () => {
    render(
      <HomeSections
        sections={[{ type: 'intro', body: 'a' }, { type: 'search' }]}
        repo={repositorio}
      />,
    );
    expect(screen.getByTestId('intro')).toHaveAttribute('data-primeira', 'true');
    expect(screen.getByTestId('search')).toHaveAttribute('data-primeira', 'false');
  });

  it('ignora em silêncio um tipo sem renderizador, em vez de derrubar a home', () => {
    const secoes = [
      { type: 'intro', body: 'sobrevive' },
      { type: 'timeline', title: 'Linha do tempo', groupSlug: 'x' },
    ] as HomeSection[];

    expect(() => render(<HomeSections sections={secoes} repo={repositorio} />)).not.toThrow();
    expect(screen.getByTestId('intro')).toBeInTheDocument();
  });

  it('tipo inventado na configuração também é ignorado', () => {
    const secoes = [{ type: 'não-existe' }] as unknown as HomeSection[];
    const { container } = render(<HomeSections sections={secoes} repo={repositorio} />);
    expect(container.querySelectorAll('[data-testid]')).toHaveLength(0);
  });

  it('home vazia renderiza o container sem conteúdo, sem erro', () => {
    const { container } = render(<HomeSections sections={[]} repo={repositorio} />);
    expect(container.firstChild).toBeTruthy();
    expect(container.querySelectorAll('[data-testid]')).toHaveLength(0);
  });

  it('duas seções do mesmo tipo coexistem — a chave inclui o índice', () => {
    render(
      <HomeSections
        sections={[{ type: 'intro', body: 'um' }, { type: 'intro', body: 'dois' }]}
        repo={repositorio}
      />,
    );
    expect(screen.getAllByTestId('intro')).toHaveLength(2);
  });
});
