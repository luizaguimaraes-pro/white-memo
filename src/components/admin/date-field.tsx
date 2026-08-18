'use client';

import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { DATE_PRECISION_LABEL } from '@/lib/acervo';
import type { DatePrecision } from '@/generated/prisma';
import { DatePicker } from '@/components/ui/date-picker';
import { NumberInput } from '@/components/ui/number-input';
import { SmartSelect } from '@/components/ui/smart-select';

const INPUT =
  'w-full rounded-sm border border-line bg-page px-3 py-2 text-sm text-ink placeholder:text-ink-muted';

export interface DateFieldValue {
  precision: DatePrecision | null;
  day: string | null; // AAAA-MM-DD
  month: string | null; // AAAA-MM
  year: string | null;
  yearEnd: string | null;
}

export interface DateFieldErrors {
  datePrecision?: string;
  dateDay?: string;
  dateMonth?: string;
  dateYear?: string;
  dateYearStart?: string;
  dateYearEnd?: string;
}

/**
 * Datação do item.
 *
 * Só aparece o campo compatível com a precisão escolhida. A alternativa —
 * mostrar dia, mês e ano sempre e deixar em branco o que não se sabe — produz
 * registros meio preenchidos que nenhuma consulta consegue interpretar: "1950"
 * e "01/01/1950" viram indistinguíveis no banco.
 */
export function DateField({
  value,
  errors,
}: {
  value: DateFieldValue;
  errors?: DateFieldErrors;
}) {
  const [precision, setPrecision] = useState<string>(value.precision ?? '');

  return (
    <div className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold text-ink-2">Data do item</span>
        <SmartSelect
          name="datePrecision"
          value={precision}
          onValueChange={setPrecision}
          options={[
            { value: "", label: "Sem data conhecida" },
            ...(Object.keys(DATE_PRECISION_LABEL) as DatePrecision[]).map((key) => ({
              value: key,
              label: DATE_PRECISION_LABEL[key]
            }))
          ]}
        />
        {errors?.datePrecision && (
          <span role="alert" className="flex items-center gap-1.5 text-xs font-semibold text-danger-ink">
            <AlertCircle size={13} className="shrink-0" />
            {errors.datePrecision}
          </span>
        )}
      </label>

      {precision === 'DIA' && (
        <Wrapper label="Dia" error={errors?.dateDay}>
          <DatePicker name="dateDay" defaultValue={value.day ?? undefined} />
        </Wrapper>
      )}

      {precision === 'MES' && (
        <Wrapper label="Mês e ano" error={errors?.dateMonth}>
          <input type="month" name="dateMonth" defaultValue={value.month ?? ''} className={INPUT} />
        </Wrapper>
      )}

      {precision === 'ANO' && (
        <Wrapper label="Ano" error={errors?.dateYear}>
          <NumberInput
            name="dateYear"
            min={1000}
            max={2999}
            placeholder="ex.: 1980"
            defaultValue={value.year ?? ''}
          />
        </Wrapper>
      )}

      {precision === 'PERIODO' && (
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-2 gap-3">
            <Wrapper label="De" error={errors?.dateYearStart}>
              <NumberInput
                name="dateYearStart"
                min={1000}
                max={2999}
                placeholder="ex.: 1970"
                defaultValue={value.year ?? ''}
              />
            </Wrapper>
            <Wrapper label="Até" error={errors?.dateYearEnd}>
              <NumberInput
                name="dateYearEnd"
                min={1000}
                max={2999}
                placeholder="ex.: 1979"
                defaultValue={value.yearEnd ?? ''}
              />
            </Wrapper>
          </div>
        </div>
      )}
    </div>
  );
}

function Wrapper({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-semibold text-ink-muted">{label}</span>
      {children}
      {error && (
        <span role="alert" className="flex items-center gap-1.5 text-xs font-semibold text-danger-ink">
          <AlertCircle size={13} className="shrink-0" />
          {error}
        </span>
      )}
    </label>
  );
}
