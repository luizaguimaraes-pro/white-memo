// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { peopleGridBlock } from '../people-grid';
import type { SectionOf } from '@/components/home/types';

vi.mock('../../actions', () => ({
  getDistinctPersonRoleTitles: vi.fn().mockResolvedValue([]),
  searchPeople: vi.fn().mockResolvedValue([]),
  getPeopleBySlugs: vi.fn().mockResolvedValue([]),
}));

describe('peopleGridBlock — bloco administrativo da Grade de Pessoas', () => {
  it('cria uma seção com campos de badge e showBadge', () => {
    const section = peopleGridBlock.create();
    expect(section.type).toBe('people-grid');
    expect(section.title).toBe('Galeria de Personalidades');
    expect(section.badge).toBe('');
    expect(section.showBadge).toBe(false);
  });

  it('renderiza os campos de etiqueta no editor', async () => {
    const section = peopleGridBlock.create();
    const onChange = vi.fn();

    let renderResult!: ReturnType<typeof render>;
    await act(async () => {
      renderResult = render(
        <peopleGridBlock.Editor section={section as SectionOf<'people-grid'>} onChange={onChange} />
      );
    });

    expect(screen.getByText('Exibir etiqueta no início')).toBeInTheDocument();

    const sectionWithBadge = {
      ...section,
      showBadge: true,
      badge: 'Personalidades em Destaque',
    };

    await act(async () => {
      renderResult.rerender(
        <peopleGridBlock.Editor section={sectionWithBadge as SectionOf<'people-grid'>} onChange={onChange} />
      );
    });

    expect(screen.getByText('Texto da etiqueta')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Personalidades em Destaque')).toBeInTheDocument();
    expect(screen.getByText('Sugestões rápidas:')).toBeInTheDocument();
    expect(screen.getByText('Patronos')).toBeInTheDocument();
    expect(screen.getByText('Ícone decorativo')).toBeInTheDocument();
    expect(screen.getByText('Estilo visual')).toBeInTheDocument();
    expect(screen.getByText('Link de destino da etiqueta (opcional)')).toBeInTheDocument();
  });

  it('permite selecionar sugestão rápida de etiqueta com um clique', async () => {
    const section = {
      ...peopleGridBlock.create(),
      showBadge: true,
    };
    const onChange = vi.fn();

    await act(async () => {
      render(
        <peopleGridBlock.Editor section={section as SectionOf<'people-grid'>} onChange={onChange} />
      );
    });

    const chip = screen.getByRole('button', { name: 'Patronos' });
    chip.click();

    expect(onChange).toHaveBeenCalledWith({ badge: 'Patronos', showBadge: true });
  });

  it('renderiza a etiqueta na prévia do bloco com ícone, variante e link quando configurados', () => {
    const section = {
      ...peopleGridBlock.create(),
      badge: 'Galeria Notável',
      showBadge: true,
      badgeIcon: 'award' as const,
      badgeVariant: 'brand' as const,
      badgeHref: '/p/destaques',
    };

    render(<peopleGridBlock.Preview section={section as SectionOf<'people-grid'>} />);

    const badgeLink = screen.getByRole('link', { name: /Galeria Notável/ });
    expect(badgeLink).toBeInTheDocument();
    expect(badgeLink).toHaveAttribute('href', '/p/destaques');
    expect(screen.getByText('Galeria de Personalidades')).toBeInTheDocument();
  });

  it('não renderiza a etiqueta na prévia quando showBadge for false', () => {
    const section = {
      ...peopleGridBlock.create(),
      badge: 'Galeria Notável',
      showBadge: false,
    };

    render(<peopleGridBlock.Preview section={section as SectionOf<'people-grid'>} />);

    expect(screen.queryByText('Galeria Notável')).not.toBeInTheDocument();
  });

  it('permite configurar e exibe os campos de link de ação (CTA) no editor', async () => {
    const section = peopleGridBlock.create();
    const onChange = vi.fn();

    let renderResult!: ReturnType<typeof render>;
    await act(async () => {
      renderResult = render(
        <peopleGridBlock.Editor section={section as SectionOf<'people-grid'>} onChange={onChange} />
      );
    });

    expect(screen.getByText('Exibir link de ação no cabeçalho')).toBeInTheDocument();

    const sectionWithAction = {
      ...section,
      action: {
        label: 'Ver todos os patronos',
        href: '/p',
      },
    };

    await act(async () => {
      renderResult.rerender(
        <peopleGridBlock.Editor section={sectionWithAction as SectionOf<'people-grid'>} onChange={onChange} />
      );
    });

    expect(screen.getByText('Texto do link')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Ver todos os patronos')).toBeInTheDocument();
    expect(screen.getByText('Destino (URL ou rota)')).toBeInTheDocument();
    expect(screen.getByDisplayValue('/p')).toBeInTheDocument();
  });

  it('renderiza o link de ação no cabeçalho da prévia quando configurado', () => {
    const section = {
      ...peopleGridBlock.create(),
      action: {
        label: 'Conheça todas as personalidades',
        href: '/p',
      },
    };

    render(<peopleGridBlock.Preview section={section as SectionOf<'people-grid'>} />);

    expect(screen.getByText(/Conheça todas as personalidades/)).toBeInTheDocument();
  });

  it('exibe opção de Estilo do Cartão no editor', async () => {
    const section = peopleGridBlock.create();
    const onChange = vi.fn();

    await act(async () => {
      render(
        <peopleGridBlock.Editor section={section as SectionOf<'people-grid'>} onChange={onChange} />
      );
    });

    expect(screen.getByText('Estilo do Cartão')).toBeInTheDocument();
    expect(screen.getByText('Cartão padrão (vertical)')).toBeInTheDocument();
  });

  it('renderiza prévia com cartões horizontais quando cardStyle é horizontal', async () => {
    const { getPeopleBySlugs } = await import('../../actions');
    vi.mocked(getPeopleBySlugs).mockResolvedValueOnce([
      {
        id: '1',
        slug: 'ronaldo-lessa',
        name: 'Ronaldo Lessa',
        coverUrl: '/uploads/ronaldo.jpg',
        role: 'Governador',
        roles: [{ id: 'r1', title: 'Governador', period: '1999 a 2006' }],
      } as never,
    ]);

    const section = {
      ...peopleGridBlock.create(),
      cardStyle: 'horizontal' as const,
      slugs: ['ronaldo-lessa'],
    };

    await act(async () => {
      render(<peopleGridBlock.Preview section={section as SectionOf<'people-grid'>} />);
    });

    expect(await screen.findByText('Ronaldo Lessa')).toBeInTheDocument();
    expect(screen.getByText('Governador')).toBeInTheDocument();
    expect(screen.getByText('1999 a 2006')).toBeInTheDocument();
  });

  it('permite configurar exibição de cargos e reflete o modo atual no seletor', async () => {
    const section = peopleGridBlock.create();
    const onChange = vi.fn();

    let renderResult!: ReturnType<typeof render>;
    await act(async () => {
      renderResult = render(
        <peopleGridBlock.Editor section={section as SectionOf<'people-grid'>} onChange={onChange} />
      );
    });

    expect(screen.getByText('Exibição do Cargo e Mandato')).toBeInTheDocument();
    expect(screen.getByText('Apenas cargo principal / mais recente')).toBeInTheDocument();
    expect(screen.getByText('Exibir período / mandato')).toBeInTheDocument();

    // Se a seção estiver configurada para 'all'
    const sectionAll = {
      ...section,
      rolesDisplay: 'all' as const,
    };

    await act(async () => {
      renderResult.rerender(
        <peopleGridBlock.Editor section={sectionAll as SectionOf<'people-grid'>} onChange={onChange} />
      );
    });

    expect(screen.getByText('Exibir todos os cargos')).toBeInTheDocument();

    // Se a seção estiver configurada para 'none' (showRole = false)
    const sectionNone = {
      ...section,
      showRole: false,
    };

    await act(async () => {
      renderResult.rerender(
        <peopleGridBlock.Editor section={sectionNone as SectionOf<'people-grid'>} onChange={onChange} />
      );
    });

    expect(screen.getByText('Não exibir cargo (ocultar)')).toBeInTheDocument();
  });

  it('ao escolher modo específico, renderiza o seletor de cargos com chips interativos', async () => {
    const { getDistinctPersonRoleTitles } = await import('../../actions');
    vi.mocked(getDistinctPersonRoleTitles).mockResolvedValueOnce([
      'Presidente Institucional',
      'Membro do Conselho',
      'Governador',
    ]);

    const section = {
      ...peopleGridBlock.create(),
      roleTitles: ['Presidente Institucional'],
    };
    const onChange = vi.fn();

    await act(async () => {
      render(
        <peopleGridBlock.Editor section={section as SectionOf<'people-grid'>} onChange={onChange} />
      );
    });

    expect(screen.getByText('Escolher quais cargos exibir (filtrar)')).toBeInTheDocument();
    expect(await screen.findByText('Selecione os cargos a exibir')).toBeInTheDocument();
    expect(await screen.findByText('Presidente Institucional')).toBeInTheDocument();
    expect(screen.getByText('Membro do Conselho')).toBeInTheDocument();
    expect(screen.getByText('Governador')).toBeInTheDocument();

    // Clicar em outro cargo adiciona à seleção
    const secondChip = screen.getByRole('button', { name: 'Membro do Conselho' });
    await act(async () => {
      secondChip.click();
    });

    expect(onChange).toHaveBeenCalledWith({
      roleTitles: ['Presidente Institucional', 'Membro do Conselho'],
    });

    // Clicar em limpar seleção
    const clearBtn = screen.getByRole('button', { name: /Limpar seleção/ });
    await act(async () => {
      clearBtn.click();
    });

    expect(onChange).toHaveBeenCalledWith({
      roleTitles: [],
    });
  });
});

