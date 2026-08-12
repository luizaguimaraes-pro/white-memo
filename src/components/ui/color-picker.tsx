"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

export interface ColorPickerProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "onChange"> {
  value?: string
  onChange?: (value: string) => void
}

const ColorPicker = React.forwardRef<HTMLInputElement, ColorPickerProps>(
  ({ className, value, defaultValue, onChange, name, disabled, ...props }, ref) => {
    const [internalValue, setInternalValue] = React.useState(value || defaultValue || "#000000")

    // Sync if controlled
    React.useEffect(() => {
      if (value !== undefined) {
        setInternalValue(value)
      }
    }, [value])

    const handleColorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const newValue = e.target.value
      setInternalValue(newValue)
      onChange?.(newValue)
    }

    const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      let newValue = e.target.value
      if (!newValue.startsWith("#")) {
        newValue = "#" + newValue
      }
      
      setInternalValue(newValue)

      // Only trigger onChange if it's a valid hex color
      if (/^#[0-9A-F]{6}$/i.test(newValue)) {
        onChange?.(newValue)
      }
    }

    return (
      <div
        className={cn(
          "flex h-10 w-full items-center gap-2 rounded-sm border border-line bg-page px-3 py-1.5 focus-within:border-action focus-within:ring-1 focus-within:ring-action/20 transition-colors",
          disabled && "cursor-not-allowed opacity-50",
          className
        )}
      >
        {/* Hidden input for form submission if uncontrolled */}
        {name && <input type="hidden" name={name} value={internalValue} />}
        
        <div className="relative size-6 shrink-0 overflow-hidden rounded-sm border border-line-subtle shadow-sm">
          <input
            type="color"
            value={internalValue}
            onChange={handleColorChange}
            disabled={disabled}
            className="absolute -inset-2 size-10 cursor-pointer appearance-none bg-transparent outline-none"
            tabIndex={-1}
          />
        </div>

        <input
          type="text"
          ref={ref}
          value={internalValue}
          onChange={handleTextChange}
          disabled={disabled}
          maxLength={7}
          spellCheck={false}
          className="flex-1 bg-transparent text-sm font-mono uppercase text-ink outline-none placeholder:text-ink-muted"
          {...props}
        />
      </div>
    )
  }
)
ColorPicker.displayName = "ColorPicker"

export { ColorPicker }
