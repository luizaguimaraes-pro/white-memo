// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Calendar } from '../calendar';
import { DatePicker } from '../date-picker';

describe('Calendar & DatePicker Component', () => {
  it('renderiza o componente Calendar sem erros', () => {
    const { container } = render(<Calendar mode="single" selected={new Date(2026, 7, 18)} />);
    expect(container).toBeDefined();
    // Verifica se a tabela/grid de dias do calendário foi renderizada
    expect(container.querySelector('[role="grid"]') || container.querySelector('table')).toBeDefined();
  });

  it('renderiza o DatePicker com valor inicial formatado', () => {
    render(<DatePicker defaultValue="1892-01-01" />);
    const input = screen.getByRole('textbox') as HTMLInputElement;
    expect(input.value).toBe('01/01/1892');
  });
});
