"use client"

import * as React from "react"
import { HiCheck, HiChevronDown, HiOutlineCheckCircle, HiOutlineExclamationTriangle } from "react-icons/hi2"
import { cn } from "@/lib/utils"

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

interface Option {
  value: string
  label: string
}

interface SmartSelectProps {
  name?: string
  options: Option[]
  defaultValue?: string
  value?: string
  onValueChange?: (value: string) => void
  placeholder?: string
  threshold?: number
  disabled?: boolean
  className?: string
  error?: boolean | string
  valid?: boolean
}

export function SmartSelect({
  name,
  options,
  defaultValue,
  placeholder = "Selecione...",
  threshold = 10,
  disabled = false,
  className,
  error,
  valid,
  value: controlledValue,
  onValueChange: setControlledValue,
}: SmartSelectProps) {
  const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue || "")
  
  const isControlled = controlledValue !== undefined
  const value = isControlled ? controlledValue : uncontrolledValue
  
  const setValue = React.useCallback((newValue: string) => {
    if (!isControlled) {
      setUncontrolledValue(newValue)
    }
    setControlledValue?.(newValue)
  }, [isControlled, setControlledValue])
  const [open, setOpen] = React.useState(false)

  const isSearchable = options.length > threshold

  // Hidden input para funcionar em formulários nativos do React (Server Actions)
  const hiddenInput = name ? (
    <input type="hidden" name={name} value={value} />
  ) : null

  const selectedOption = options.find((opt) => opt.value === value)
  
  return (
    <div className="relative w-full">
      {hiddenInput}
      <Popover open={open} onOpenChange={setOpen} modal={false}>
        <PopoverTrigger asChild>
          <button
            type="button"
            disabled={disabled}
            className={cn(
              "flex h-10 w-full cursor-pointer items-center justify-between rounded-sm border border-line bg-page px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-action/20 disabled:cursor-not-allowed disabled:opacity-50 transition-colors",
              !value && "text-ink-muted",
              error && "border-danger-ink text-ink focus:border-danger-ink focus:ring-danger-ink/20 bg-danger-bg/5",
              valid && !error && "border-emerald-500/70 focus:border-emerald-600 focus:ring-emerald-500/20 bg-emerald-500/[0.02]",
              className
            )}
            aria-invalid={!!error}
          >
            <span className="line-clamp-1 text-left">
              {selectedOption ? selectedOption.label : placeholder}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              {valid && !error && (
                <HiOutlineCheckCircle className="size-4 text-emerald-600 dark:text-emerald-400" />
              )}
              {error && (
                <HiOutlineExclamationTriangle className="size-4 text-danger-ink" />
              )}
              <HiChevronDown className="h-4 w-4 opacity-50" />
            </div>
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
          <Command>
            {isSearchable && <CommandInput placeholder="Buscar..." />}
            <CommandList>
              <CommandEmpty>Nenhum resultado encontrado.</CommandEmpty>
              <CommandGroup>
                {options.map((opt) => (
                  <CommandItem
                    key={opt.value}
                    value={opt.label}
                    onSelect={() => {
                      setValue(opt.value)
                      setOpen(false)
                    }}
                  >
                    <HiCheck
                      className={cn(
                        "mr-2 h-4 w-4",
                        value === opt.value ? "opacity-100" : "opacity-0"
                      )}
                    />
                    {opt.label}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  )
}
