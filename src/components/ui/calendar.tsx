"use client"

import * as React from "react"
import { HiChevronLeft, HiChevronRight } from "react-icons/hi2"
import { DayPicker } from "react-day-picker"
import { ptBR } from 'date-fns/locale'

import { cn } from "@/lib/utils"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select"

import type { CustomComponents } from "react-day-picker"

export type CalendarProps = React.ComponentProps<typeof DayPicker> & {
  onClear?: () => void
  onSelectToday?: () => void
}

interface CustomDropdownProps {
  options?: Array<{ value: number | string; label: string; disabled?: boolean }>
  value?: string | number | readonly string[] | undefined
  onChange?: React.ChangeEventHandler<HTMLSelectElement>
  disabled?: boolean
  'aria-label'?: string
}

function CustomDropdown({ options, value, onChange, disabled, 'aria-label': ariaLabel }: CustomDropdownProps) {
  const currentValue = value !== undefined ? String(value) : ''
  const selectedOption = options?.find((opt) => String(opt.value) === currentValue)

  const handleValueChange = (val: string) => {
    if (onChange) {
      const syntheticEvent = {
        target: { value: val },
        currentTarget: { value: val },
      } as unknown as React.ChangeEvent<HTMLSelectElement>
      onChange(syntheticEvent)
    }
  }

  return (
    <Select
      value={currentValue}
      onValueChange={handleValueChange}
      disabled={disabled}
    >
      <SelectTrigger
        aria-label={ariaLabel}
        className="h-7.5 w-auto gap-1.5 rounded-pill border border-line-subtle bg-surface px-3 py-1 text-xs font-semibold text-ink shadow-2xs hover:bg-surface-2 hover:border-line focus:border-action focus:ring-1 focus:ring-action/20 focus:outline-none transition-all cursor-pointer capitalize"
      >
        <span className="capitalize">{selectedOption?.label ?? currentValue}</span>
      </SelectTrigger>
      <SelectContent className="max-h-60 min-w-[7.5rem] overflow-y-auto rounded-card border border-line-subtle bg-page p-1 shadow-xl z-[100]">
        {options?.map((opt) => (
          <SelectItem
            key={opt.value}
            value={String(opt.value)}
            disabled={opt.disabled}
            className="text-xs font-medium cursor-pointer rounded-xs py-1.5 pl-7 pr-2 capitalize hover:bg-surface-2 focus:bg-surface-2 focus:text-ink transition-colors"
          >
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/**
 * Componente customizado do botão de dia para garantir visual circular e preenchimento sólido de marca.
 */
const CustomDayButton: CustomComponents['DayButton'] = (props) => {
  const { modifiers, className, day, ...buttonProps } = props
  const isSelected = modifiers?.selected
  const isToday = modifiers?.today
  const isOutside = modifiers?.outside

  return (
    <button
      type="button"
      className={cn(
        "size-8.5 rounded-full text-xs font-semibold flex items-center justify-center transition-all cursor-pointer border border-transparent select-none outline-none",
        "text-ink hover:bg-surface-2 hover:text-ink",
        isToday && !isSelected && "border-2 border-action/80 text-action font-bold bg-action/5",
        isSelected && "!bg-action !text-on-action !font-bold shadow-xs scale-105 hover:!bg-action-hover",
        isOutside && "text-ink-muted/30 opacity-30 hover:opacity-100",
        modifiers?.disabled && "cursor-not-allowed opacity-20 hover:bg-transparent",
        className
      )}
      {...buttonProps}
    />
  )
}

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  captionLayout = "dropdown",
  startMonth = new Date(1800, 0),
  endMonth = new Date(2050, 11),
  onClear,
  onSelectToday,
  ...props
}: CalendarProps) {
  return (
    <div className={cn("p-4 bg-page rounded-card border border-line-subtle shadow-xl select-none", className)}>
      <DayPicker
        locale={ptBR}
        showOutsideDays={showOutsideDays}
        captionLayout={captionLayout}
        startMonth={startMonth}
        endMonth={endMonth}
        className="w-auto"
        classNames={{
          months: "flex flex-col sm:flex-row gap-4 relative",
          month: "flex flex-col gap-3 w-full",
          month_caption: "flex justify-center items-center h-8 relative",
          caption_label: "text-sm font-bold text-ink capitalize tracking-tight",
          dropdowns: "flex justify-center items-center gap-2 z-10",
          nav: "flex items-center gap-1",
          button_previous: "size-7.5 bg-surface hover:bg-surface-2 text-ink border border-line-subtle rounded-full flex items-center justify-center shadow-2xs transition-all active:scale-95 absolute left-0 top-0.5 z-20 cursor-pointer",
          button_next: "size-7.5 bg-surface hover:bg-surface-2 text-ink border border-line-subtle rounded-full flex items-center justify-center shadow-2xs transition-all active:scale-95 absolute right-0 top-0.5 z-20 cursor-pointer",
          chevron: "size-4 text-ink fill-current",
          month_grid: "w-full border-collapse",
          weekdays: "grid grid-cols-7 w-full border-b border-line-subtle/70 pb-1.5 mb-1.5",
          weekday: "text-ink-muted font-bold text-[10px] uppercase tracking-wider text-center flex items-center justify-center h-7 select-none",
          weeks: "flex flex-col gap-1 w-full",
          week: "grid grid-cols-7 w-full",
          day: "h-9 w-9 p-0 text-center relative flex items-center justify-center border-none",
          day_button: "size-8.5 rounded-full",
          selected: "!bg-transparent !border-none",
          today: "!bg-transparent !border-none",
          outside: "!border-none",
          disabled: "!border-none cursor-not-allowed",
          hidden: "invisible",
          ...classNames,
        }}
        components={{
          Chevron: ({ orientation }) =>
            orientation === "left" ? (
              <HiChevronLeft className="size-4 text-ink" />
            ) : (
              <HiChevronRight className="size-4 text-ink" />
            ),
          Dropdown: CustomDropdown,
          DayButton: CustomDayButton,
        }}
        {...props}
      />

      {/* ── Barra de Atalhos Rápidos no Rodapé ── */}
      {(onClear || onSelectToday) && (
        <div className="mt-3 pt-2.5 border-t border-line-subtle flex items-center justify-between gap-2 text-xs">
          {onClear ? (
            <button
              type="button"
              onClick={onClear}
              className="font-medium text-ink-muted hover:text-danger-ink transition-colors cursor-pointer py-1 px-2 rounded-sm hover:bg-surface-2"
            >
              Limpar data
            </button>
          ) : <span />}

          {onSelectToday && (
            <button
              type="button"
              onClick={onSelectToday}
              className="font-semibold text-action hover:text-action-hover transition-colors cursor-pointer py-1 px-2.5 rounded-pill bg-action/10 hover:bg-action/20"
            >
              Selecionar hoje
            </button>
          )}
        </div>
      )}
    </div>
  )
}
Calendar.displayName = "Calendar"

export { Calendar }
