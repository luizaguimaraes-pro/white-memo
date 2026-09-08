// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { timelineBlock } from '../timeline';
import type { SectionOf } from '@/components/home/types';

describe('timelineBlock — bloco administrativo da Home', () => {
  it('cria uma seção padrão válida com id linha-do-tempo', () => {
    const section = timelineBlock.create();
    expect(section.type).toBe('timeline');
    expect(section.id).toBe('linha-do-tempo');
    expect(section.title).toBe('Linha do Tempo');
    expect(section.order).toBe('asc');
  });

  it('renderiza o editor com os campos necessários', () => {
    const section = timelineBlock.create();
    const onChange = vi.fn();

    render(<timelineBlock.Editor section={section as SectionOf<'timeline'>} onChange={onChange} />);

    expect(screen.getByText('Título da seção')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Linha do Tempo')).toBeInTheDocument();
    expect(screen.getByDisplayValue('linha-do-tempo')).toBeInTheDocument();
  });

  it('renderiza a prévia do bloco no editor', () => {
    const section = timelineBlock.create();

    render(<timelineBlock.Preview section={section as SectionOf<'timeline'>} />);

    expect(screen.getByText('Linha do Tempo')).toBeInTheDocument();
  });
});
