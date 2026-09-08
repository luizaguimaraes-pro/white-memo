// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { StatePicker } from '../state-picker';

describe('StatePicker Component', () => {
  it('renderiza o estado inicial sem seleção com placeholder padrão', () => {
    render(<StatePicker selected={null} />);

    expect(screen.getByText('Estado')).toBeInTheDocument();
    expect(screen.getByText(/informe seu estado/i)).toBeInTheDocument();
    expect(screen.getByText(/sem o estado, a cidade não é gravada/i)).toBeInTheDocument();
  });

  it('renderiza estado selecionado com badge de UF e nome por extenso', () => {
    render(<StatePicker selected="SP" />);

    expect(screen.getByText('SP')).toBeInTheDocument();
    expect(screen.getByText('São Paulo')).toBeInTheDocument();
    expect(screen.getByText(/unidade federativa selecionada: são paulo \(sp\)/i)).toBeInTheDocument();
  });

  it('abre o menu popover com a lista de estados ao clicar no trigger', () => {
    render(<StatePicker selected={null} />);

    const trigger = screen.getByRole('button', { name: /informe seu estado/i });
    fireEvent.click(trigger);

    expect(screen.getByPlaceholderText(/informe o estado ou a sigla da uf/i)).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /não informado/i })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /rj.*rio de janeiro/i })).toBeInTheDocument();
  });

  it('filtra estados pelo nome e pela sigla ignorando acentuação', () => {
    render(<StatePicker selected={null} />);

    const trigger = screen.getByRole('button', { name: /informe seu estado/i });
    fireEvent.click(trigger);

    const searchInput = screen.getByPlaceholderText(/informe o estado ou a sigla da uf/i);

    // Busca por nome sem acento
    fireEvent.change(searchInput, { target: { value: 'para' } });
    expect(screen.getByText('Pará')).toBeInTheDocument();
    expect(screen.getByText('Paraíba')).toBeInTheDocument();
    expect(screen.getByText('Paraná')).toBeInTheDocument();
    expect(screen.queryByText('São Paulo')).not.toBeInTheDocument();

    // Busca por UF
    fireEvent.change(searchInput, { target: { value: 'MG' } });
    expect(screen.getByText('Minas Gerais')).toBeInTheDocument();
    expect(screen.queryByText('Pará')).not.toBeInTheDocument();
  });

  it('dispara onValueChange e atualiza o estado ao selecionar uma opção', () => {
    const handleValueChange = vi.fn();
    render(<StatePicker selected={null} onValueChange={handleValueChange} />);

    const trigger = screen.getByRole('button', { name: /informe seu estado/i });
    fireEvent.click(trigger);

    const optionMG = screen.getByRole('option', { name: /mg.*minas gerais/i });
    fireEvent.click(optionMG);

    expect(handleValueChange).toHaveBeenCalledWith('MG');
  });

  it('permite limpar a seleção através do botão de limpar', () => {
    const handleValueChange = vi.fn();
    render(<StatePicker selected="BA" onValueChange={handleValueChange} />);

    const clearButton = screen.getByTitle(/limpar seleção de estado/i);
    expect(clearButton).toBeInTheDocument();
    fireEvent.click(clearButton);

    expect(handleValueChange).toHaveBeenCalledWith('');
  });
});
