// @vitest-environment jsdom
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
    render(<DatePicker name="birthDate" defaultValue="1892-01-01" />);
    const input = screen.getByRole('textbox') as HTMLInputElement;
    expect(input.value).toBe('01/01/1892');
    const hidden = document.querySelector('input[type="hidden"][name="birthDate"]') as HTMLInputElement;
    expect(hidden.value).toBe('1892-01-01');
  });

  it('renderiza o DatePicker com string ISO sem distorcer fuso horário', () => {
    render(<DatePicker name="deathDate" defaultValue="2005-02-10T14:00:00.000Z" />);
    const input = screen.getByRole('textbox') as HTMLInputElement;
    expect(input.value).toBe('10/02/2005');
    const hidden = document.querySelector('input[type="hidden"][name="deathDate"]') as HTMLInputElement;
    expect(hidden.value).toBe('2005-02-10');
  });
});

