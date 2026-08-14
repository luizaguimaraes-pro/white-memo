"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { DayPicker } from "react-day-picker"
import { ptBR } from 'date-fns/locale'

import { cn } from "@/lib/utils"

export type CalendarProps = React.ComponentProps<typeof DayPicker>

interface CustomDropdownProps {
  value?: string | number
  onChange?: React.ChangeEventHandler<HTMLSelectElement>
  children?: React.ReactNode
  name?: string
  'aria-label'?: string
}

function CustomDropdown({ value, onChange, children, 'aria-label': ariaLabel }: CustomDropdownProps) {
  return (
    <div className="relative inline-flex items-center">
      <select
        value={value}
        onChange={onChange}
        aria-label={ariaLabel}
        className="appearance-none rounded-pill border border-line-subtle bg-surface-2/80 py-1.5 pl-3 pr-7 text-xs font-semibold text-ink shadow-2xs transition-all hover:bg-surface-2 hover:border-line focus:border-action focus:ring-1 focus:ring-action/20 focus:outline-none cursor-pointer capitalize"
      >
        {children}
      </select>
      <div className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 opacity-60">
        <svg className="size-3 text-ink" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </div>
    </div>
  )
}

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  captionLayout = "dropdown-buttons",
  fromYear = 1800,
  toYear = 2050,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      locale={ptBR}
      showOutsideDays={showOutsideDays}
      captionLayout={captionLayout}
      fromYear={fromYear}
      toYear={toYear}
      className={cn("p-3.5", className)}
      classNames={{
        months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
        month: "space-y-3",
        caption: "flex justify-center pt-0.5 relative items-center gap-1.5",
        caption_label: "hidden",
        caption_dropdowns: "flex justify-center items-center gap-2 z-10 w-full px-8",
        dropdown_month: "flex-1",
        dropdown_year: "w-auto",
        dropdown: "hidden", // CustomDropdown handles this
        nav: "flex items-center gap-1",
        nav_button: cn(
          "h-7 w-7 bg-surface-2/60 p-0 opacity-70 hover:opacity-100 flex items-center justify-center rounded-pill hover:bg-surface-2 border border-line-subtle cursor-pointer transition-all active:scale-95"
        ),
        nav_button_previous: "absolute left-0",
        nav_button_next: "absolute right-0",
        table: "w-full border-collapse space-y-1 mt-1",
        head_row: "flex justify-between",
        head_cell:
          "text-ink-muted rounded-md w-8 font-medium text-[0.75rem] uppercase tracking-wider text-center",
        row: "flex w-full justify-between mt-1",
        cell: "h-8 w-8 text-center text-sm p-0 relative focus-within:relative focus-within:z-20",
        day: cn(
          "h-8 w-8 p-0 text-xs font-medium aria-selected:opacity-100 flex items-center justify-center rounded-full hover:bg-surface-2 hover:text-ink transition-colors cursor-pointer"
        ),
        day_range_end: "day-range-end",
        day_selected:
          "bg-action text-on-action hover:bg-action hover:text-on-action focus:bg-action focus:text-on-action shadow-xs font-bold",
        day_today: "bg-surface-2/70 text-action font-bold border border-action/30",
        day_outside:
          "day-outside text-ink-muted/40 opacity-40 aria-selected:bg-surface/50 aria-selected:text-ink-muted aria-selected:opacity-30",
        day_disabled: "text-ink-muted/30 opacity-30 cursor-not-allowed",
        day_range_middle:
          "aria-selected:bg-surface aria-selected:text-ink",
        day_hidden: "invisible",
        ...classNames,
      }}
      components={{
        IconLeft: () => <ChevronLeft className="h-3.5 w-3.5 text-ink" />,
        IconRight: () => <ChevronRight className="h-3.5 w-3.5 text-ink" />,
        Dropdown: CustomDropdown,
      }}
      {...props}
    />
  )
}
Calendar.displayName = "Calendar"

export { Calendar }
