// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Timeline } from '../timeline';
import type { HomeRepository, TimelineEvent } from '@/lib/home/repository';

const mockEvents: TimelineEvent[] = [
  {
    id: 'col-1',
    slug: 'fundacao-1970',
    title: 'Fundação Institucional',
    description: 'Ata de instalação e primeiros registros dos membros fundadores.',
    eyebrow: 'MARCO HISTÓRICO',
    coverUrl: '/api/media/cover1.jpg',
    referenceDate: new Date('1970-05-15T00:00:00Z'),
    year: 1970,
    dateLabel: 'mai. de 1970',
    itemCount: 15,
    groupName: 'Origens',
  },
  {
    id: 'col-2',
    slug: 'primeiro-congresso-1985',
    title: 'I Congresso Nacional',
    description: 'Encontro com delegações estaduais e aprovação das primeiras diretrizes.',
    eyebrow: 'EVENTO',
    coverUrl: null,
    referenceDate: new Date('1985-11-20T00:00:00Z'),
    year: 1985,
    dateLabel: 'nov. de 1985',
    itemCount: 42,
    groupName: 'Congressos',
  },
];

describe('Timeline Section — renderizador público', () => {
  it('renderiza os marcos cronológicos com anos, títulos e links', async () => {
    const repoMock = {
      timeline: vi.fn().mockResolvedValue(mockEvents),
    } as unknown as HomeRepository;

    const Component = await Timeline({
      section: {
        type: 'timeline',
        id: 'linha-do-tempo',
        title: 'Trajetória da Instituição',
        description: 'Principais marcos históricos',
        order: 'asc',
      },
      ctx: {
        first: false,
        repo: repoMock,
      },
    });

    render(Component as React.ReactElement);

    expect(screen.getByRole('heading', { level: 2, name: 'Trajetória da Instituição' })).toBeInTheDocument();
    expect(screen.getByText('Principais marcos históricos')).toBeInTheDocument();

    // Valida itens renderizados
    expect(screen.getByText('Fundação Institucional')).toBeInTheDocument();
    expect(screen.getByText('I Congresso Nacional')).toBeInTheDocument();

    // Valida links das coleções
    const linkFundacao = screen.getByRole('link', { name: /Fundação Institucional/i });
    expect(linkFundacao).toHaveAttribute('href', '/c/fundacao-1970');

    // Valida badges de contagem
    expect(screen.getByText('15 itens')).toBeInTheDocument();
    expect(screen.getByText('42 itens')).toBeInTheDocument();

    // Valida presença da âncora linha-do-tempo
    const sectionElement = document.getElementById('linha-do-tempo');
    expect(sectionElement).toBeInTheDocument();
  });

  it('renderiza estado vazio amigável quando não há eventos datados', async () => {
    const repoMock = {
      timeline: vi.fn().mockResolvedValue([]),
    } as unknown as HomeRepository;

    const Component = await Timeline({
      section: {
        type: 'timeline',
        id: 'linha-do-tempo',
        title: 'Trajetória',
      },
      ctx: {
        first: false,
        repo: repoMock,
      },
    });

    render(Component as React.ReactElement);

    expect(screen.getByText('Nenhum marco cronológico encontrado')).toBeInTheDocument();
  });
});
