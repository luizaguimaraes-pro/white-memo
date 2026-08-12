"use client"

import * as React from "react"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { Calendar as CalendarIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

interface DatePickerProps {
  date?: Date
  setDate?: (date?: Date) => void
  name?: string
  defaultValue?: string | Date
  placeholder?: string
  className?: string
  disabled?: boolean
}

export function DatePicker({
  date: controlledDate,
  setDate: setControlledDate,
  name,
  defaultValue,
  placeholder = "Selecione uma data",
  className,
  disabled = false,
}: DatePickerProps) {
  const [uncontrolledDate, setUncontrolledDate] = React.useState<Date | undefined>(
    defaultValue && typeof defaultValue === 'string'
      ? new Date(defaultValue.includes('T') ? defaultValue : `${defaultValue}T12:00:00`)
      : defaultValue instanceof Date
      ? defaultValue
      : undefined
  )
  const [isOpen, setIsOpen] = React.useState(false)

  const isControlled = controlledDate !== undefined
  const date = isControlled ? controlledDate : uncontrolledDate
  const setDate = isControlled && setControlledDate ? setControlledDate : setUncontrolledDate

  // Format to YYYY-MM-DD for native form submission
  const hiddenInputValue = date ? format(date, "yyyy-MM-dd") : ""

  return (
    <div className="relative">
      {name && <input type="hidden" name={name} value={hiddenInputValue} />}
      <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          className={cn(
            "flex w-full cursor-pointer items-center justify-between rounded-sm border border-line-subtle bg-surface px-3 py-2 text-sm text-left font-normal transition-colors hover:border-action focus:border-action focus:ring-1 focus:ring-action/20 disabled:cursor-not-allowed disabled:opacity-50",
            !date && "text-ink-muted",
            className
          )}
        >
          {date ? format(date, "PPP", { locale: ptBR }) : <span>{placeholder}</span>}
          <CalendarIcon className="ml-2 h-4 w-4 opacity-50" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={date}
          onSelect={(d) => {
            setDate(d)
            if (d) setIsOpen(false)
          }}
          initialFocus
        />
      </PopoverContent>
    </Popover>
    </div>
  )
}
