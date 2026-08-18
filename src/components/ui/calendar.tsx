"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { DayPicker } from "react-day-picker"
import { ptBR } from 'date-fns/locale'

import { cn } from "@/lib/utils"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select"

export type CalendarProps = React.ComponentProps<typeof DayPicker>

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
        className="h-7 w-auto gap-1.5 rounded-pill border border-line-subtle bg-surface-2 px-2.5 py-0.5 text-xs font-bold text-ink shadow-2xs hover:bg-surface-2-hover hover:border-line focus:border-action focus:ring-1 focus:ring-action/20 focus:outline-none cursor-pointer capitalize"
      >
        <span className="capitalize">{selectedOption?.label ?? currentValue}</span>
      </SelectTrigger>
      <SelectContent className="max-h-60 min-w-[7.5rem] overflow-y-auto rounded-card border border-line-subtle bg-page p-1 shadow-xl z-[100]">
        {options?.map((opt) => (
          <SelectItem
            key={opt.value}
            value={String(opt.value)}
            disabled={opt.disabled}
            className="text-xs font-medium cursor-pointer rounded-xs py-1.5 pl-7 pr-2 capitalize hover:bg-surface-2 focus:bg-surface-2 focus:text-ink"
          >
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  captionLayout = "dropdown",
  startMonth = new Date(1800, 0),
  endMonth = new Date(2050, 11),
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      locale={ptBR}
      showOutsideDays={showOutsideDays}
      captionLayout={captionLayout}
      startMonth={startMonth}
      endMonth={endMonth}
      className={cn("p-3 bg-page rounded-card border border-line select-none", className)}
      classNames={{
        months: "flex flex-col sm:flex-row gap-4 relative",
        month: "flex flex-col gap-3 w-full",
        month_caption: "flex justify-center pt-1 relative items-center h-8 font-bold text-sm text-ink",
        caption_label: "text-sm font-bold text-ink capitalize tracking-tight",
        dropdowns: "flex justify-center items-center gap-1.5 z-10",
        nav: "flex items-center gap-1",
        button_previous: "h-7 w-7 bg-surface-2/70 p-0 opacity-80 hover:opacity-100 flex items-center justify-center rounded-pill hover:bg-surface-2 border border-line-subtle cursor-pointer transition-all active:scale-95 absolute left-1 top-1 z-20",
        button_next: "h-7 w-7 bg-surface-2/70 p-0 opacity-80 hover:opacity-100 flex items-center justify-center rounded-pill hover:bg-surface-2 border border-line-subtle cursor-pointer transition-all active:scale-95 absolute right-1 top-1 z-20",
        chevron: "size-4 text-ink fill-current",
        month_grid: "w-full border-collapse",
        weekdays: "grid grid-cols-7 w-full mb-1.5 border-b border-line-subtle pb-1",
        weekday: "text-ink-muted font-semibold text-[0.72rem] uppercase tracking-wider text-center flex items-center justify-center h-8",
        weeks: "flex flex-col gap-1 w-full mt-1",
        week: "grid grid-cols-7 w-full",
        day: "h-8 text-center text-sm p-0 relative flex items-center justify-center",
        day_button: "size-8 p-0 text-xs font-medium flex items-center justify-center rounded-full hover:bg-surface-2 hover:text-ink transition-colors cursor-pointer border border-transparent select-none",
        selected: "!bg-action !text-on-action hover:!bg-action hover:!text-on-action font-bold shadow-xs scale-105",
        today: "bg-surface-2 text-action font-bold border border-action/40",
        outside: "text-ink-muted/30 opacity-35",
        disabled: "text-ink-muted/20 opacity-20 cursor-not-allowed",
        hidden: "invisible",
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation }) =>
          orientation === "left" ? (
            <ChevronLeft className="h-4 w-4 text-ink" />
          ) : (
            <ChevronRight className="h-4 w-4 text-ink" />
          ),
        Dropdown: CustomDropdown,
      }}
      {...props}
    />
  )
}
Calendar.displayName = "Calendar"

export { Calendar }
