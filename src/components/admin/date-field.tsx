'use client';

import { useState } from 'react';
import { HiOutlineExclamationTriangle } from 'react-icons/hi2';
import { DatePrecision } from '@/generated/prisma';
import {
  DATE_PRECISION_OPTIONS,
  DATE_PERIOD_TYPE,
  DATE_PERIOD_TYPES,
  type DatePeriodType,
  DATE_PERIOD_TYPE_LABELS,
} from '@/lib/acervo';
import { DatePicker } from '@/components/ui/date-picker';
import { MonthPicker } from '@/components/ui/month-picker';
import { NumberInput } from '@/components/ui/number-input';
import { SmartSelect } from '@/components/ui/smart-select';

export interface DateFieldValue {
  readonly precision: DatePrecision | null;
  readonly periodType?: DatePeriodType | null;
  readonly day: string | null; // AAAA-MM-DD
  readonly month: string | null; // AAAA-MM
  readonly year: string | null;
  readonly yearEnd: string | null;
  readonly monthStart?: string | null;
  readonly monthEnd?: string | null;
  readonly dayStart?: string | null;
  readonly dayEnd?: string | null;
}

export interface DateFieldErrors {
  readonly datePrecision?: string;
  readonly datePeriodType?: string;
  readonly dateDay?: string;
  readonly dateMonth?: string;
  readonly dateYear?: string;
  readonly dateYearStart?: string;
  readonly dateYearEnd?: string;
  readonly dateMonthStart?: string;
  readonly dateMonthEnd?: string;
  readonly dateDayStart?: string;
  readonly dateDayEnd?: string;
}

export interface DateFieldProps {
  readonly value: DateFieldValue;
  readonly errors?: DateFieldErrors;
  readonly compact?: boolean;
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
  compact = false,
}: DateFieldProps): React.JSX.Element {
  const [precision, setPrecision] = useState<string>(value.precision ?? '');
  const [periodType, setPeriodType] = useState<DatePeriodType>(() => {
    if (value.periodType && DATE_PERIOD_TYPES.includes(value.periodType)) {
      return value.periodType;
    }
    if (value.monthStart || value.monthEnd) return DATE_PERIOD_TYPE.MES;
    if (value.dayStart || value.dayEnd) return DATE_PERIOD_TYPE.DIA;
    return DATE_PERIOD_TYPE.ANO;
  });

  return (
    <div className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold text-ink-2">Precisão da data</span>
        <SmartSelect
          name="datePrecision"
          value={precision}
          onValueChange={setPrecision}
          options={[
            { value: "", label: "Sem data conhecida" },
            ...DATE_PRECISION_OPTIONS,
          ]}
        />
        {errors?.datePrecision ? (
          <span role="alert" className="flex items-center gap-1.5 text-xs font-semibold text-danger-ink animate-in fade-in-50 duration-150">
            <HiOutlineExclamationTriangle size={14} className="shrink-0" />
            {errors.datePrecision}
          </span>
        ) : !compact ? (
          <span className="text-xs text-ink-muted leading-relaxed">
            Informe a precisão temporal conhecida do registro para exibir os campos de datação adequados.
          </span>
        ) : null}
      </label>

      {precision === DatePrecision.DIA && (
        <Wrapper
          label="Dia exato"
          error={errors?.dateDay}
          help={compact ? undefined : 'Informe o dia, mês e ano em que o documento foi produzido ou registrado.'}
        >
          <DatePicker name="dateDay" defaultValue={value.day ?? undefined} placeholder="Selecione a data" />
        </Wrapper>
      )}

      {precision === DatePrecision.MES && (
        <Wrapper
          label="Mês e ano"
          error={errors?.dateMonth}
          help={compact ? undefined : 'Informe o mês e o ano de referência do registro histórico.'}
        >
          <MonthPicker name="dateMonth" defaultValue={value.month ?? ''} placeholder="Ex: 03/1988" />
        </Wrapper>
      )}

      {precision === DatePrecision.ANO && (
        <Wrapper
          label="Ano de referência"
          error={errors?.dateYear}
          help={compact ? undefined : 'Informe o ano com 4 dígitos em que o item histórico foi elaborado.'}
        >
          <NumberInput
            name="dateYear"
            min={1000}
            max={2999}
            placeholder="Ex: 1988"
            defaultValue={value.year ?? ''}
          />
        </Wrapper>
      )}

      {precision === DatePrecision.PERIODO && (
        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-ink-muted">Tipo de período</span>
            <SmartSelect
              name="datePeriodType"
              value={periodType}
              onValueChange={(val) => setPeriodType(val as DatePeriodType)}
              options={DATE_PERIOD_TYPES.map((type) => ({
                value: type,
                label: DATE_PERIOD_TYPE_LABELS[type],
              }))}
            />
            {errors?.datePeriodType ? (
              <span role="alert" className="flex items-center gap-1.5 text-xs font-semibold text-danger-ink">
                <HiOutlineExclamationTriangle size={14} className="shrink-0" />
                {errors.datePeriodType}
              </span>
            ) : !compact ? (
              <span className="text-xs text-ink-muted leading-relaxed">
                Informe a unidade temporal para o intervalo histórico (anos, meses ou dias).
              </span>
            ) : null}
          </label>

          {periodType === DATE_PERIOD_TYPE.ANO && (
            <div className="grid grid-cols-2 gap-3">
              <Wrapper
                label="De"
                error={errors?.dateYearStart}
                help={compact ? undefined : 'Informe o ano de início do intervalo histórico.'}
              >
                <NumberInput
                  name="dateYearStart"
                  min={1000}
                  max={2999}
                  placeholder="Ex: 1980"
                  defaultValue={value.year ?? ''}
                />
              </Wrapper>
              <Wrapper
                label="Até"
                error={errors?.dateYearEnd}
                help={compact ? undefined : 'Informe o ano de término do intervalo histórico.'}
              >
                <NumberInput
                  name="dateYearEnd"
                  min={1000}
                  max={2999}
                  placeholder="Ex: 1989"
                  defaultValue={value.yearEnd ?? ''}
                />
              </Wrapper>
            </div>
          )}

          {periodType === DATE_PERIOD_TYPE.MES && (
            <div className="grid grid-cols-2 gap-3">
              <Wrapper
                label="De"
                error={errors?.dateMonthStart}
                help={compact ? undefined : 'Informe o mês e ano inicial.'}
              >
                <MonthPicker
                  name="dateMonthStart"
                  defaultValue={value.monthStart ?? value.month ?? ''}
                  placeholder="Ex: 01/1988"
                />
              </Wrapper>
              <Wrapper
                label="Até"
                error={errors?.dateMonthEnd}
                help={compact ? undefined : 'Informe o mês e ano de conclusão.'}
              >
                <MonthPicker
                  name="dateMonthEnd"
                  defaultValue={value.monthEnd ?? ''}
                  placeholder="Ex: 12/1988"
                />
              </Wrapper>
            </div>
          )}

          {periodType === DATE_PERIOD_TYPE.DIA && (
            <div className="grid grid-cols-2 gap-3">
              <Wrapper
                label="De"
                error={errors?.dateDayStart}
                help={compact ? undefined : 'Informe a data inicial exata.'}
              >
                <DatePicker
                  name="dateDayStart"
                  defaultValue={value.dayStart ?? value.day ?? undefined}
                  placeholder="Data inicial"
                />
              </Wrapper>
              <Wrapper
                label="Até"
                error={errors?.dateDayEnd}
                help={compact ? undefined : 'Informe a data final exata.'}
              >
                <DatePicker
                  name="dateDayEnd"
                  defaultValue={value.dayEnd ?? undefined}
                  placeholder="Data final"
                />
              </Wrapper>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Wrapper({
  label,
  error,
  help,
  children,
}: {
  label: string;
  error?: string;
  help?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-semibold text-ink-muted">{label}</span>
      {children}
      {error ? (
        <span role="alert" className="flex items-center gap-1.5 text-xs font-semibold text-danger-ink">
          <HiOutlineExclamationTriangle size={14} className="shrink-0" />
          {error}
        </span>
      ) : help ? (
        <span className="text-xs text-ink-muted leading-relaxed">{help}</span>
      ) : null}
    </label>
  );
}
