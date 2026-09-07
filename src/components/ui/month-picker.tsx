"use client";

import * as React from "react";
import { HiOutlineCalendarDays as CalendarIcon, HiChevronLeft, HiChevronRight } from "react-icons/hi2";
import { cn } from "@/lib/utils";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface MonthPickerProps {
  id?: string;
  name?: string;
  value?: string; // Formato ISO: 'YYYY-MM'
  defaultValue?: string; // Formato ISO: 'YYYY-MM'
  onChange?: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

const MONTHS_SHORT = [
  "Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
  "Jul", "Ago", "Set", "Out", "Nov", "Dez",
] as const;

const MONTHS_FULL = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
] as const;

/**
 * Normaliza qualquer valor inicial (YYYY-MM, Date, etc.) para [year, monthIndex] (0-11) ou null.
 */
function parseInitialMonth(val?: string): { year: number; month: number } | null {
  if (!val || typeof val !== "string") return null;
  const parts = val.trim().split("-");
  if (parts.length >= 2) {
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    if (!isNaN(year) && !isNaN(month) && month >= 0 && month <= 11) {
      return { year, month };
    }
  }
  return null;
}

/**
 * Formata [year, monthIndex] para formato de input "MM/AAAA".
 */
function formatMonthToInput(parsed: { year: number; month: number } | null): string {
  if (!parsed) return "";
  const monthStr = String(parsed.month + 1).padStart(2, "0");
  return `${monthStr}/${parsed.year}`;
}

/**
 * Formata [year, monthIndex] para ISO "YYYY-MM".
 */
function formatMonthToIso(parsed: { year: number; month: number } | null): string {
  if (!parsed) return "";
  const monthStr = String(parsed.month + 1).padStart(2, "0");
  return `${parsed.year}-${monthStr}`;
}

/**
 * Tenta converter texto digitado pelo usuário (MM/AAAA, MMAAAA, AAAA-MM) em [year, monthIndex].
 */
function parseTypedMonth(text: string): { year: number; month: number } | null {
  const clean = text.trim();
  if (!clean) return null;

  // 1. Formato MM/AAAA
  if (/^\d{1,2}\/\d{4}$/.test(clean)) {
    const [mStr, yStr] = clean.split("/");
    const month = parseInt(mStr, 10) - 1;
    const year = parseInt(yStr, 10);
    if (month >= 0 && month <= 11 && year >= 1000 && year <= 2999) {
      return { year, month };
    }
  }

  // 2. Formato MMAAAA (sem barra)
  if (/^\d{6}$/.test(clean)) {
    const month = parseInt(clean.slice(0, 2), 10) - 1;
    const year = parseInt(clean.slice(2, 6), 10);
    if (month >= 0 && month <= 11 && year >= 1000 && year <= 2999) {
      return { year, month };
    }
  }

  // 3. Formato AAAA-MM (ISO)
  if (/^\d{4}-\d{1,2}$/.test(clean)) {
    const [yStr, mStr] = clean.split("-");
    const year = parseInt(yStr, 10);
    const month = parseInt(mStr, 10) - 1;
    if (month >= 0 && month <= 11 && year >= 1000 && year <= 2999) {
      return { year, month };
    }
  }

  return null;
}

/**
 * Máscara automática para digitação no formato MM/AAAA.
 */
function maskMonthInput(val: string): string {
  const digits = val.replace(/\D/g, "").slice(0, 6);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function MonthPicker({
  id,
  name,
  value: controlledValue,
  defaultValue,
  onChange,
  placeholder = "MM/AAAA",
  className,
  disabled = false,
}: MonthPickerProps) {
  const [uncontrolledParsed, setUncontrolledParsed] = React.useState<{ year: number; month: number } | null>(() =>
    parseInitialMonth(defaultValue)
  );
  const [isOpen, setIsOpen] = React.useState(false);

  const isControlled = controlledValue !== undefined;
  const parsedValue = isControlled ? parseInitialMonth(controlledValue) : uncontrolledParsed;

  const currentRealYear = new Date().getFullYear();
  const currentRealMonth = new Date().getMonth();

  // Ano atualmente exibido no popover
  const [viewYear, setViewYear] = React.useState<number>(
    () => parsedValue?.year ?? currentRealYear
  );

  const [inputValue, setInputValue] = React.useState<string>(() => formatMonthToInput(parsedValue));
  const [prevParsed, setPrevParsed] = React.useState<{ year: number; month: number } | null>(parsedValue);

  if (
    prevParsed?.year !== parsedValue?.year ||
    prevParsed?.month !== parsedValue?.month
  ) {
    setPrevParsed(parsedValue);
    setInputValue(formatMonthToInput(parsedValue));
    if (parsedValue) {
      setViewYear(parsedValue.year);
    }
  }

  const updateSelection = (newParsed: { year: number; month: number } | null) => {
    if (!isControlled) {
      setUncontrolledParsed(newParsed);
    }
    const iso = formatMonthToIso(newParsed);
    setInputValue(formatMonthToInput(newParsed));
    onChange?.(iso);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const masked = maskMonthInput(e.target.value);
    setInputValue(masked);

    const parsed = parseTypedMonth(masked);
    if (parsed) {
      updateSelection(parsed);
      setViewYear(parsed.year);
    } else if (masked === "") {
      updateSelection(null);
    }
  };

  const handleBlur = () => {
    const parsed = parseTypedMonth(inputValue);
    if (parsed) {
      updateSelection(parsed);
    } else if (!inputValue.trim()) {
      updateSelection(null);
    } else {
      setInputValue(formatMonthToInput(parsedValue));
    }
  };

  const handleSelectMonth = (monthIndex: number) => {
    const newSelected = { year: viewYear, month: monthIndex };
    updateSelection(newSelected);
    setIsOpen(false);
  };

  const handleClear = () => {
    updateSelection(null);
    setIsOpen(false);
  };

  const handleSelectCurrentMonth = () => {
    const today = { year: currentRealYear, month: currentRealMonth };
    setViewYear(currentRealYear);
    updateSelection(today);
    setIsOpen(false);
  };

  const isoValue = formatMonthToIso(parsedValue);

  // Lista de anos para seleção rápida (1850 a 2050)
  const yearsList = React.useMemo(() => {
    const start = 1850;
    const end = Math.max(2050, viewYear + 5);
    const list: number[] = [];
    for (let y = end; y >= start; y--) {
      list.push(y);
    }
    return list;
  }, [viewYear]);

  return (
    <div className={cn("relative flex items-center", className)}>
      {name && <input type="hidden" name={name} value={isoValue} />}

      {/* Campo de texto livre para digitação direta */}
      <input
        id={id}
        type="text"
        inputMode="numeric"
        disabled={disabled}
        placeholder={placeholder}
        value={inputValue}
        onChange={handleInputChange}
        onBlur={handleBlur}
        className={cn(
          "w-full h-10 rounded-sm border border-line bg-page px-3 py-2 text-sm text-ink font-normal placeholder:text-ink-muted transition-colors hover:border-action focus:border-action focus:ring-1 focus:ring-action/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 pr-10 shadow-2xs"
        )}
      />

      {/* Botão de Ícone do Calendário com Popover */}
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            disabled={disabled}
            aria-label="Abrir seletor de mês e ano"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-ink-muted hover:text-action hover:bg-surface-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <CalendarIcon className="size-4" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-4 bg-page rounded-card border border-line-subtle shadow-xl select-none z-[100]" align="end">
          {/* Cabeçalho com Navegação de Ano */}
          <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-line-subtle/70">
            <button
              type="button"
              onClick={() => setViewYear((y) => y - 1)}
              aria-label="Ano anterior"
              className="size-7.5 bg-surface hover:bg-surface-2 text-ink border border-line-subtle rounded-full flex items-center justify-center shadow-2xs transition-all active:scale-95 cursor-pointer"
            >
              <HiChevronLeft className="size-4" />
            </button>

            {/* Dropdown de Ano com estilo elegante */}
            <Select
              value={String(viewYear)}
              onValueChange={(val) => setViewYear(parseInt(val, 10))}
            >
              <SelectTrigger
                aria-label="Selecionar ano"
                className="h-7.5 w-auto gap-1.5 rounded-pill border border-line-subtle bg-surface px-3 py-1 text-xs font-bold text-ink shadow-2xs hover:bg-surface-2 hover:border-line focus:border-action focus:ring-1 focus:ring-action/20 focus:outline-none transition-all cursor-pointer"
              >
                <SelectValue>{viewYear}</SelectValue>
              </SelectTrigger>
              <SelectContent className="max-h-60 min-w-[6.5rem] overflow-y-auto rounded-card border border-line-subtle bg-page p-1 shadow-xl z-[110]">
                {yearsList.map((yearOption) => (
                  <SelectItem
                    key={yearOption}
                    value={String(yearOption)}
                    className="text-xs font-semibold cursor-pointer rounded-xs py-1.5 pl-7 pr-2 hover:bg-surface-2 focus:bg-surface-2 focus:text-ink transition-colors"
                  >
                    {yearOption}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <button
              type="button"
              onClick={() => setViewYear((y) => y + 1)}
              aria-label="Próximo ano"
              className="size-7.5 bg-surface hover:bg-surface-2 text-ink border border-line-subtle rounded-full flex items-center justify-center shadow-2xs transition-all active:scale-95 cursor-pointer"
            >
              <HiChevronRight className="size-4" />
            </button>
          </div>

          {/* Grid 3x4 dos 12 Meses */}
          <div className="grid grid-cols-3 gap-2 w-64" role="grid" aria-label="Meses do ano">
            {MONTHS_SHORT.map((shortName, idx) => {
              const isSelected = parsedValue?.year === viewYear && parsedValue?.month === idx;
              const isCurrent = currentRealYear === viewYear && currentRealMonth === idx;
              const fullName = MONTHS_FULL[idx];

              return (
                <button
                  key={shortName}
                  type="button"
                  title={fullName}
                  aria-label={`${fullName} de ${viewYear}`}
                  aria-selected={isSelected}
                  onClick={() => handleSelectMonth(idx)}
                  className={cn(
                    "py-2 px-2 rounded-sm text-xs font-semibold transition-all cursor-pointer border border-transparent select-none outline-none text-center",
                    "text-ink hover:bg-surface-2 hover:text-ink",
                    isCurrent && !isSelected && "border-action/80 text-action font-bold bg-action/5",
                    isSelected && "!bg-action !text-on-action !font-bold shadow-xs scale-102 hover:!bg-action-hover"
                  )}
                >
                  {shortName}
                </button>
              );
            })}
          </div>

          {/* Rodapé com Atalhos Rápidos */}
          <div className="mt-3 pt-2.5 border-t border-line-subtle flex items-center justify-between gap-2 text-xs">
            {parsedValue ? (
              <button
                type="button"
                onClick={handleClear}
                className="font-medium text-ink-muted hover:text-danger-ink transition-colors cursor-pointer py-1 px-2 rounded-sm hover:bg-surface-2"
              >
                Limpar
              </button>
            ) : (
              <span />
            )}

            <button
              type="button"
              onClick={handleSelectCurrentMonth}
              className="font-semibold text-action hover:text-action-hover transition-colors cursor-pointer py-1 px-2.5 rounded-pill bg-action/10 hover:bg-action/20"
            >
              Este mês
            </button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
