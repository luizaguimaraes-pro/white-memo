// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { PeopleTagInput } from '../people-tag-input';

describe('PeopleTagInput Component', () => {
  it('renderiza o campo vazio com o placeholder inicial', () => {
    render(<PeopleTagInput defaultValue="" />);

    expect(screen.getByText('Pessoas relacionadas')).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/informe o nome de uma pessoa e pressione enter ou vírgula/i)).toBeInTheDocument();
  });

  it('renderiza chips para valores iniciais passados por vírgula', () => {
    render(<PeopleTagInput defaultValue="Maria Silva, Carlos Santos" />);

    expect(screen.getByText('Maria Silva')).toBeInTheDocument();
    expect(screen.getByText('Carlos Santos')).toBeInTheDocument();
    expect(screen.getByText('2 pessoas vinculadas')).toBeInTheDocument();
  });

  it('adiciona uma nova pessoa ao pressionar Enter', () => {
    const handleChange = vi.fn();
    render(<PeopleTagInput defaultValue="" onChange={handleChange} />);

    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'Dr. Roberto Freire' } });
    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });

    expect(screen.getByText('Dr. Roberto Freire')).toBeInTheDocument();
    expect(handleChange).toHaveBeenCalledWith('Dr. Roberto Freire');
  });

  it('adiciona uma nova pessoa ao digitar vírgula', () => {
    const handleChange = vi.fn();
    render(<PeopleTagInput defaultValue="" onChange={handleChange} />);

    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'Ana Souza' } });
    fireEvent.keyDown(input, { key: ',', code: 'Comma' });

    expect(screen.getByText('Ana Souza')).toBeInTheDocument();
    expect(handleChange).toHaveBeenCalledWith('Ana Souza');
  });

  it('divide automaticamente listas coladas contendo vírgulas', () => {
    const handleChange = vi.fn();
    render(<PeopleTagInput defaultValue="" onChange={handleChange} />);

    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'Lúcio Costa, Oscar Niemeyer, Burle Marx' } });
    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });

    expect(screen.getByText('Lúcio Costa')).toBeInTheDocument();
    expect(screen.getByText('Oscar Niemeyer')).toBeInTheDocument();
    expect(screen.getByText('Burle Marx')).toBeInTheDocument();
    expect(handleChange).toHaveBeenCalledWith('Lúcio Costa, Oscar Niemeyer, Burle Marx');
  });

  it('evita inserção de nomes duplicados ignorando maiúsculas/minúsculas', () => {
    render(<PeopleTagInput defaultValue="Maria Silva" />);

    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'maria silva' } });
    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });

    const badges = screen.getAllByText('Maria Silva');
    expect(badges).toHaveLength(1);
  });

  it('remove uma tag ao clicar no botão de remover', () => {
    const handleChange = vi.fn();
    render(<PeopleTagInput defaultValue="Carlos Santos, Ana Souza" onChange={handleChange} />);

    const removeBtn = screen.getByRole('button', { name: /remover carlos santos/i });
    fireEvent.click(removeBtn);

    expect(screen.queryByText('Carlos Santos')).not.toBeInTheDocument();
    expect(screen.getByText('Ana Souza')).toBeInTheDocument();
    expect(handleChange).toHaveBeenCalledWith('Ana Souza');
  });

  it('remove a última tag com Backspace quando o input estiver vazio', () => {
    const handleChange = vi.fn();
    render(<PeopleTagInput defaultValue="Nome 1, Nome 2" onChange={handleChange} />);

    const input = screen.getByRole('textbox');
    expect((input as HTMLInputElement).value).toBe('');

    fireEvent.keyDown(input, { key: 'Backspace', code: 'Backspace' });

    expect(screen.queryByText('Nome 2')).not.toBeInTheDocument();
    expect(screen.getByText('Nome 1')).toBeInTheDocument();
    expect(handleChange).toHaveBeenCalledWith('Nome 1');
  });
});
