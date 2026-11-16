// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Columns } from '../columns';
import type { SectionContext } from '@/components/home/types';

const mockCtx = {
  first: false,
  isDraft: false,
  repo: {} as SectionContext['repo'],
};

describe('Columns section (Colunas Lado a Lado)', () => {
  it('renderiza 2 colunas lado a lado com título, texto, imagem e botão de ação', () => {
    render(
      <Columns
        ctx={mockCtx}
        section={{
          type: 'columns',
          title: 'Seção Bipartida',
          subtitle: 'Subtítulo explicativo',
          ratio: '50-50',
          cardStyle: 'card',
          items: [
            {
              title: 'Coluna Esquerda',
              body: '<p>Texto da esquerda</p>',
              image: { src: '/api/media/home/foto1.jpg', alt: 'Foto 1' },
              button: { label: 'Ver acervo', href: '/busca' },
            },
            {
              title: 'Coluna Direita',
              body: '<p>Texto da direita</p>',
            },
          ],
        }}
      />,
    );

    expect(screen.getByText('Seção Bipartida')).toBeDefined();
    expect(screen.getByText('Subtítulo explicativo')).toBeDefined();
    expect(screen.getByText('Coluna Esquerda')).toBeDefined();
    expect(screen.getByText('Coluna Direita')).toBeDefined();
    expect(screen.getByRole('link', { name: 'Ver acervo' })).toBeDefined();
  });

  it('renderiza 3 colunas quando ratio é 33-33-33', () => {
    render(
      <Columns
        ctx={mockCtx}
        section={{
          type: 'columns',
          ratio: '33-33-33',
          items: [
            { title: 'Col 1', body: '<p>A</p>' },
            { title: 'Col 2', body: '<p>B</p>' },
            { title: 'Col 3', body: '<p>C</p>' },
          ],
        }}
      />,
    );

    expect(screen.getByText('Col 1')).toBeDefined();
    expect(screen.getByText('Col 2')).toBeDefined();
    expect(screen.getByText('Col 3')).toBeDefined();
  });
});

