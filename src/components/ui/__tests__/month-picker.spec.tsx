// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MonthPicker } from '../month-picker';

describe('MonthPicker Component', () => {
  it('renderiza com valor inicial formatado MM/AAAA', () => {
    render(<MonthPicker defaultValue="1988-10" name="dateMonth" />);
    const input = screen.getByRole('textbox') as HTMLInputElement;
    expect(input.value).toBe('10/1988');

    // Verifica se o input oculto para o formulário existe e tem formato ISO
    const hidden = document.querySelector('input[type="hidden"][name="dateMonth"]') as HTMLInputElement;
    expect(hidden).toBeDefined();
    expect(hidden.value).toBe('1988-10');
  });

  it('aplica máscara durante a digitação e aciona onChange com ISO quando válido', () => {
    const handleChange = vi.fn();
    render(<MonthPicker onChange={handleChange} />);
    const input = screen.getByRole('textbox') as HTMLInputElement;

    // Digita "052024"
    fireEvent.change(input, { target: { value: '052024' } });
    expect(input.value).toBe('05/2024');
    expect(handleChange).toHaveBeenCalledWith('2024-05');
  });

  it('abre o popover e permite selecionar um mês', () => {
    const handleChange = vi.fn();
    render(<MonthPicker defaultValue="2024-01" onChange={handleChange} />);

    // Clica no botão de abrir popover
    const openBtn = screen.getByLabelText('Abrir seletor de mês e ano');
    fireEvent.click(openBtn);

    // Clica no botão de "Março de 2024"
    const marcoBtn = screen.getByLabelText('Março de 2024');
    expect(marcoBtn).toBeDefined();
    fireEvent.click(marcoBtn);

    const input = screen.getByRole('textbox') as HTMLInputElement;
    expect(input.value).toBe('03/2024');
    expect(handleChange).toHaveBeenCalledWith('2024-03');
  });

  it('limpa o valor ao acionar o botão Limpar no popover', () => {
    const handleChange = vi.fn();
    render(<MonthPicker defaultValue="2024-05" onChange={handleChange} />);

    const openBtn = screen.getByLabelText('Abrir seletor de mês e ano');
    fireEvent.click(openBtn);

    const clearBtn = screen.getByText('Limpar');
    fireEvent.click(clearBtn);

    const input = screen.getByRole('textbox') as HTMLInputElement;
    expect(input.value).toBe('');
    expect(handleChange).toHaveBeenCalledWith('');
  });

  it('seleciona o mês atual ao clicar em "Este mês"', () => {
    const handleChange = vi.fn();
    render(<MonthPicker onChange={handleChange} />);

    const openBtn = screen.getByLabelText('Abrir seletor de mês e ano');
    fireEvent.click(openBtn);

    const todayBtn = screen.getByText('Este mês');
    fireEvent.click(todayBtn);

    const today = new Date();
    const expectedMonth = String(today.getMonth() + 1).padStart(2, '0');
    const expectedIso = `${today.getFullYear()}-${expectedMonth}`;

    expect(handleChange).toHaveBeenCalledWith(expectedIso);
  });
});
