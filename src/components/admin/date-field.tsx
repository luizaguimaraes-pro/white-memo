'use client';

import { useState } from 'react';
import { DATE_PRECISION_LABEL } from '@/lib/acervo';
import type { DatePrecision } from '@/generated/prisma';

const INPUT =
  'w-full rounded-sm border border-line bg-page px-3 py-2 text-sm text-ink placeholder:text-ink-muted';

export interface DateFieldValue {
  precision: DatePrecision | null;
  day: string | null; // AAAA-MM-DD
  month: string | null; // AAAA-MM
  year: string | null;
  yearEnd: string | null;
}

/**
 * Datação do item.
 *
 * Só aparece o campo compatível com a precisão escolhida. A alternativa —
 * mostrar dia, mês e ano sempre e deixar em branco o que não se sabe — produz
 * registros meio preenchidos que nenhuma consulta consegue interpretar: "1950"
 * e "01/01/1950" viram indistinguíveis no banco.
 */
export function DateField({ value }: { value: DateFieldValue }) {
  const [precision, setPrecision] = useState<string>(value.precision ?? '');

  return (
    <div className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold text-ink-2">Data do item</span>
        <select
          name="datePrecision"
          value={precision}
          onChange={(event) => setPrecision(event.target.value)}
          className={INPUT}
          style={{ borderWidth: 'var(--t-border-width)' }}
        >
          <option value="">Sem data conhecida</option>
          {(Object.keys(DATE_PRECISION_LABEL) as DatePrecision[]).map((key) => (
            <option key={key} value={key}>
              {DATE_PRECISION_LABEL[key]}
            </option>
          ))}
        </select>
      </label>

      {precision === 'DIA' && (
        <Wrapper label="Dia">
          <input type="date" name="dateDay" defaultValue={value.day ?? ''} className={INPUT} />
        </Wrapper>
      )}

      {precision === 'MES' && (
        <Wrapper label="Mês e ano">
          <input type="month" name="dateMonth" defaultValue={value.month ?? ''} className={INPUT} />
        </Wrapper>
      )}

      {precision === 'ANO' && (
        <Wrapper label="Ano">
          <input
            type="number"
            name="dateYear"
            min={1000}
            max={2999}
            placeholder="1962"
            defaultValue={value.year ?? ''}
            className={INPUT}
          />
        </Wrapper>
      )}

      {precision === 'PERIODO' && (
        <div className="grid grid-cols-2 gap-3">
          <Wrapper label="De">
            <input
              type="number"
              name="dateYearStart"
              min={1000}
              max={2999}
              placeholder="1950"
              defaultValue={value.year ?? ''}
              className={INPUT}
            />
          </Wrapper>
          <Wrapper label="Até">
            <input
              type="number"
              name="dateYearEnd"
              min={1000}
              max={2999}
              placeholder="1959"
              defaultValue={value.yearEnd ?? ''}
              className={INPUT}
            />
          </Wrapper>
        </div>
      )}
    </div>
  );
}

function Wrapper({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-semibold text-ink-muted">{label}</span>
      {children}
    </label>
  );
}
