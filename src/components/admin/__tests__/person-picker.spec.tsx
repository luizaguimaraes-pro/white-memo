// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { PersonPicker } from '../person-picker';

const mockPeople = [
  { id: 'p1', name: 'João Carlos Figueiredo', role: 'Presidente' },
  { id: 'p2', name: 'Maria Helena Souza', role: 'Diretora Cultural' },
  { id: 'p3', name: 'Carlos Drummond de Andrade', role: 'Escritor' },
];

describe('PersonPicker Component', () => {
  it('renderiza o estado vazio quando não há pessoas cadastradas', () => {
    render(<PersonPicker people={[]} selected={[]} />);

    expect(screen.getByText(/nenhuma personalidade cadastrada/i)).toBeInTheDocument();
  });

  it('renderiza as personalidades como cartões com monograma e badges de cargo', () => {
    const peopleWithCover = [
      ...mockPeople,
      { id: 'p4', name: 'Darcy Ribeiro', role: 'Antropólogo', coverUrl: 'https://exemplo.org/darcy.jpg' },
    ];
    render(<PersonPicker people={peopleWithCover} selected={['p1']} />);

    expect(screen.getAllByText('João Carlos Figueiredo').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Presidente')).toBeInTheDocument();
    expect(screen.getByText('Maria Helena Souza')).toBeInTheDocument();
    expect(screen.getByText('Diretora Cultural')).toBeInTheDocument();
    expect(screen.getAllByText('JF').length).toBeGreaterThanOrEqual(1); // Monograma de João Figueiredo
    
    // Foto oficial da personalidade com coverUrl
    const photo = screen.getByAltText('Darcy Ribeiro');
    expect(photo).toBeInTheDocument();
    expect(photo).toHaveAttribute('src', 'https://exemplo.org/darcy.jpg');
  });

  it('exibe chips com botão de remoção para as personalidades selecionadas', () => {
    render(<PersonPicker people={mockPeople} selected={['p1']} />);

    expect(screen.getByText(/Vinculadas/)).toBeInTheDocument();
    const removeBtn = screen.getByTitle('Desvincular João Carlos Figueiredo');
    expect(removeBtn).toBeInTheDocument();

    fireEvent.click(removeBtn);
    expect(screen.queryByTitle('Desvincular João Carlos Figueiredo')).not.toBeInTheDocument();
  });

  it('permite selecionar e desselecionar ao clicar no cartão', () => {
    render(<PersonPicker people={mockPeople} selected={[]} />);

    expect(screen.getByText('Nenhuma selecionada')).toBeInTheDocument();

    const personCard = screen.getByText('Carlos Drummond de Andrade').closest('label');
    expect(personCard).toBeInTheDocument();

    if (personCard) {
      fireEvent.click(personCard);
    }

    expect(screen.getByText('1 selecionada')).toBeInTheDocument();
  });

  it('filtra as personalidades pelo nome ou cargo na busca', () => {
    const manyPeople = [
      ...mockPeople,
      { id: 'p4', name: 'Darcy Ribeiro', role: 'Antropólogo' },
    ];
    render(<PersonPicker people={manyPeople} selected={[]} />);

    const searchInput = screen.getByPlaceholderText(/buscar.*por nome ou cargo/i);
    fireEvent.change(searchInput, { target: { value: 'Presidente' } });

    expect(screen.getByText('João Carlos Figueiredo')).toBeInTheDocument();
    expect(screen.queryByText('Maria Helena Souza')).not.toBeInTheDocument();
    expect(screen.queryByText('Carlos Drummond de Andrade')).not.toBeInTheDocument();
  });

  it('permite marcar todas e desmarcar todas quando há múltiplas opções', () => {
    render(<PersonPicker people={mockPeople} selected={[]} />);

    const selectAllBtn = screen.getByText('Marcar todas');
    fireEvent.click(selectAllBtn);

    expect(screen.getByText(/3\s+selecionadas/)).toBeInTheDocument();

    const deselectAllBtn = screen.getByText('Desmarcar todas');
    fireEvent.click(deselectAllBtn);

    expect(screen.getByText('Nenhuma selecionada')).toBeInTheDocument();
  });
});
