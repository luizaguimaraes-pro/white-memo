// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SectionBadge } from '../section-badge';

describe('SectionBadge — componente de etiqueta destacado', () => {
  it('renderiza o texto e o pontinho padrão quando nenhum ícone for passado', () => {
    const { container } = render(<SectionBadge text="Personalidades" />);

    expect(screen.getByText('Personalidades')).toBeInTheDocument();
    // Pontinho luminoso
    expect(container.querySelector('span.rounded-full')).toBeInTheDocument();
  });

  it('renderiza variantes visuais subtle, brand e solid', () => {
    const { rerender } = render(<SectionBadge text="Sutil" variant="subtle" />);
    expect(screen.getByText('Sutil').parentElement).toHaveClass('bg-surface-2/80');

    rerender(<SectionBadge text="Marca" variant="brand" />);
    expect(screen.getByText('Marca').parentElement).toHaveClass('bg-action/10');

    rerender(<SectionBadge text="Sólido" variant="solid" />);
    expect(screen.getByText('Sólido').parentElement).toHaveClass('bg-action');
  });

  it('renderiza ícones temáticos corretos', () => {
    const { container, rerender } = render(<SectionBadge text="Usuários" icon="users" />);
    expect(container.querySelector('svg')).toBeInTheDocument();

    rerender(<SectionBadge text="Prêmio" icon="award" />);
    expect(container.querySelector('svg')).toBeInTheDocument();

    rerender(<SectionBadge text="Brilho" icon="sparkles" />);
    expect(container.querySelector('svg')).toBeInTheDocument();

    rerender(<SectionBadge text="Livro" icon="book" />);
    expect(container.querySelector('svg')).toBeInTheDocument();

    rerender(<SectionBadge text="História" icon="history" />);
    expect(container.querySelector('svg')).toBeInTheDocument();
  });

  it('renderiza como link quando href for informado', () => {
    render(<SectionBadge text="Ver todas" href="/p" />);

    const link = screen.getByRole('link', { name: /Ver todas/ });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', '/p');
  });
});
