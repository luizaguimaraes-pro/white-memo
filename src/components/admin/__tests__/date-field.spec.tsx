// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DateField } from '../date-field';
import { DatePrecision } from '@/generated/prisma';
import { DATE_PERIOD_TYPE } from '@/lib/schemas/item';

describe('DateField Component', () => {
  it('renderiza o MonthPicker quando a precisão é MES', () => {
    render(
      <DateField
        value={{
          precision: DatePrecision.MES,
          month: '2024-03',
          day: null,
          year: null,
          yearEnd: null,
        }}
      />
    );

    // O input do MonthPicker deve ter o valor 03/2024 formatado
    const input = screen.getByRole('textbox') as HTMLInputElement;
    expect(input.value).toBe('03/2024');

    // Botão com ícone do calendário para abrir o popover
    expect(screen.getByLabelText('Abrir seletor de mês e ano')).toBeDefined();

    // Input oculto para submissão do formulário
    const hiddenInput = document.querySelector('input[type="hidden"][name="dateMonth"]') as HTMLInputElement;
    expect(hiddenInput).toBeDefined();
    expect(hiddenInput.value).toBe('2024-03');
  });

  it('renderiza o seletor de tipo de período quando a precisão é PERIODO (padrão ANO)', () => {
    render(
      <DateField
        value={{
          precision: DatePrecision.PERIODO,
          year: '1970',
          yearEnd: '1979',
          day: null,
          month: null,
        }}
      />
    );

    expect(screen.getByText('Tipo de período')).toBeDefined();

    // Deve ter os NumberInputs de ano inicial e final
    const inputsAno = document.querySelectorAll('input[name="dateYearStart"], input[name="dateYearEnd"]');
    expect(inputsAno.length).toBe(2);
  });

  it('renderiza campos MonthPicker quando o tipo de período é MES', () => {
    render(
      <DateField
        value={{
          precision: DatePrecision.PERIODO,
          periodType: DATE_PERIOD_TYPE.MES,
          monthStart: '2024-03',
          monthEnd: '2024-08',
          day: null,
          month: null,
          year: null,
          yearEnd: null,
        }}
      />
    );

    const hiddenStart = document.querySelector('input[type="hidden"][name="dateMonthStart"]') as HTMLInputElement;
    const hiddenEnd = document.querySelector('input[type="hidden"][name="dateMonthEnd"]') as HTMLInputElement;
    expect(hiddenStart).toBeDefined();
    expect(hiddenStart.value).toBe('2024-03');
    expect(hiddenEnd).toBeDefined();
    expect(hiddenEnd.value).toBe('2024-08');
  });

  it('renderiza campos DatePicker quando o tipo de período é DIA', () => {
    render(
      <DateField
        value={{
          precision: DatePrecision.PERIODO,
          periodType: DATE_PERIOD_TYPE.DIA,
          dayStart: '2026-06-10',
          dayEnd: '2026-06-15',
          day: null,
          month: null,
          year: null,
          yearEnd: null,
        }}
      />
    );

    const hiddenStart = document.querySelector('input[type="hidden"][name="dateDayStart"]') as HTMLInputElement;
    const hiddenEnd = document.querySelector('input[type="hidden"][name="dateDayEnd"]') as HTMLInputElement;
    expect(hiddenStart).toBeDefined();
    expect(hiddenStart.value).toBe('2026-06-10');
    expect(hiddenEnd).toBeDefined();
    expect(hiddenEnd.value).toBe('2026-06-15');
  });

  it('exibe mensagens de erro de validação repassadas', () => {
    render(
      <DateField
        value={{
          precision: DatePrecision.PERIODO,
          periodType: DATE_PERIOD_TYPE.ANO,
          day: null,
          month: null,
          year: null,
          yearEnd: null,
        }}
        errors={{
          dateYearStart: 'Informe o ano inicial do período.',
        }}
      />
    );

    expect(screen.getByText('Informe o ano inicial do período.')).toBeDefined();
  });
});
