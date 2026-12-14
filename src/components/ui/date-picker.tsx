"use client"

import * as React from "react"
import { format, parse, isValid } from "date-fns"
import { HiOutlineCalendarDays as CalendarIcon } from "react-icons/hi2"

import { cn } from "@/lib/utils"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

interface DatePickerProps {
  id?: string
  date?: Date
  setDate?: (date?: Date) => void
  name?: string
  defaultValue?: string | Date
  placeholder?: string
  className?: string
  disabled?: boolean
}

/**
 * Converte qualquer valor inicial (string 'YYYY-MM-DD', 'YYYY-MM-DDTHH:mm...', ou Date) para Date válido.
 */
function parseInitialDate(val?: string | Date): Date | undefined {
  if (!val) return undefined;
  if (val instanceof Date) return isNaN(val.getTime()) ? undefined : val;
  if (typeof val === 'string') {
    // Se vier ISO como '2005-02-10T14:00:00.000Z', pega a parte da data '2005-02-10'
    const datePart = val.includes('T') ? val.split('T')[0].trim() : val.trim();
    // Formato 'YYYY-MM-DD'
    const parts = datePart.split('-');
    if (parts.length === 3) {
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      const d = new Date(year, month, day);
      return isNaN(d.getTime()) ? undefined : d;
    }
    const parsed = new Date(val);
    return isNaN(parsed.getTime()) ? undefined : parsed;
  }
  return undefined;
}

/**
 * Formata um objeto Date para DD/MM/AAAA.
 */
function formatDateToInput(d?: Date): string {
  if (!d || isNaN(d.getTime())) return "";
  return format(d, "dd/MM/yyyy");
}

/**
 * Converte texto digitado nos formatos:
 * - DD/MM/AAAA (ex: 15/08/1990)
 * - DDMMAAAA (ex: 15081990)
 * - AAAA-MM-DD (ex: 1990-08-15)
 * para um objeto Date válido.
 */
function parseTypedDate(text: string): Date | null {
  const clean = text.trim();
  if (!clean) return null;

  // 1. Tentar DD/MM/AAAA
  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(clean)) {
    const parsed = parse(clean, "dd/MM/yyyy", new Date());
    if (isValid(parsed) && parsed.getFullYear() >= 1000 && parsed.getFullYear() <= 2999) {
      return parsed;
    }
  }

  // 2. Tentar DDMMAAAA (sem barras)
  if (/^\d{8}$/.test(clean)) {
    const day = parseInt(clean.slice(0, 2), 10);
    const month = parseInt(clean.slice(2, 4), 10) - 1;
    const year = parseInt(clean.slice(4, 8), 10);
    const parsed = new Date(year, month, day);
    if (isValid(parsed) && parsed.getDate() === day && parsed.getMonth() === month) {
      return parsed;
    }
  }

  // 3. Tentar AAAA-MM-DD
  if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(clean)) {
    const parsed = parse(clean, "yyyy-MM-dd", new Date());
    if (isValid(parsed)) return parsed;
  }

  return null;
}

/**
 * Aplica máscara de digitação automática DD/MM/AAAA.
 */
function maskDateInput(val: string): string {
  const digits = val.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export function DatePicker({
  id,
  date: controlledDate,
  setDate: setControlledDate,
  name,
  defaultValue,
  placeholder = "DD/MM/AAAA",
  className,
  disabled = false,
}: DatePickerProps) {
  const [uncontrolledDate, setUncontrolledDate] = React.useState<Date | undefined>(() =>
    parseInitialDate(defaultValue)
  );
  const [isOpen, setIsOpen] = React.useState(false);

  const isControlled = controlledDate !== undefined;
  const date = isControlled ? controlledDate : uncontrolledDate;
  const setDate = isControlled && setControlledDate ? setControlledDate : setUncontrolledDate;

  // Texto digitável visível no input
  const [inputValue, setInputValue] = React.useState<string>(() => formatDateToInput(date));
  const [prevDate, setPrevDate] = React.useState<Date | undefined>(date);

  // Sincronizar input quando a data mudar externamente ou via calendário sem efeito síncrono
  if (prevDate !== date) {
    setPrevDate(date);
    setInputValue(formatDateToInput(date));
  }

  // Sincronizar defaultValue quando mudar externamente em modo descontrolado
  const [prevDefaultValue, setPrevDefaultValue] = React.useState(defaultValue);
  if (defaultValue !== prevDefaultValue) {
    setPrevDefaultValue(defaultValue);
    if (!isControlled && defaultValue !== undefined) {
      const parsed = parseInitialDate(defaultValue);
      setUncontrolledDate(parsed);
      setInputValue(formatDateToInput(parsed));
    }
  }

  // Tratar digitação do usuário
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value;
    const masked = maskDateInput(rawVal);
    setInputValue(masked);

    const parsed = parseTypedDate(masked);
    if (parsed) {
      setDate(parsed);
    } else if (masked === "") {
      setDate(undefined);
    }
  };

  // Ao perder o foco, se o texto for inválido, restaura para a última data válida ou limpa
  const handleBlur = () => {
    const parsed = parseTypedDate(inputValue);
    if (parsed) {
      setDate(parsed);
      setInputValue(formatDateToInput(parsed));
    } else if (!inputValue.trim()) {
      setDate(undefined);
      setInputValue("");
    } else {
      // Se digitou algo incompleto/inválido, restaura o que estava selecionado
      setInputValue(formatDateToInput(date));
    }
  };

  // Valor no formato ISO YYYY-MM-DD para formulários HTML / Server Actions
  const hiddenInputValue = date ? format(date, "yyyy-MM-dd") : "";

  const handleClear = () => {
    setDate(undefined);
    setInputValue("");
    setIsOpen(false);
  };

  const handleSelectToday = () => {
    const today = new Date();
    setDate(today);
    setInputValue(formatDateToInput(today));
    setIsOpen(false);
  };

  return (
    <div className={cn("relative flex items-center", className)}>
      {name && <input type="hidden" name={name} value={hiddenInputValue} />}
      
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
          "w-full h-10 rounded-sm border border-line bg-page px-3 py-2 text-sm text-ink font-normal placeholder:text-ink-muted transition-colors hover:border-action focus:border-action focus:ring-1 focus:ring-action/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 pr-10 shadow-2xs",
        )}
      />

      {/* Botão de Ícone do Calendário com Popover */}
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            disabled={disabled}
            aria-label="Abrir calendário"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-ink-muted hover:text-action hover:bg-surface-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <CalendarIcon className="size-4" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0 border-none bg-transparent shadow-none" align="end">
          <Calendar
            mode="single"
            selected={date}
            onSelect={(d) => {
              setDate(d);
              if (d) {
                setInputValue(formatDateToInput(d));
                setIsOpen(false);
              }
            }}
            onClear={date ? handleClear : undefined}
            onSelectToday={handleSelectToday}
            autoFocus
          />
        </PopoverContent>
      </Popover>
    </div>
  )
}
