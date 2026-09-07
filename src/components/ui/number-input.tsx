"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

export type NumberInputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'>

const NumberInput = React.forwardRef<HTMLInputElement, NumberInputProps>(
  ({ className, onChange, ...props }, ref) => {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      // Remove all non-numeric characters before updating the value
      const rawValue = e.target.value
      const numericValue = rawValue.replace(/\D/g, '')
      
      // Update the input value immediately to prevent flash of letters
      e.target.value = numericValue
      
      if (onChange) {
        onChange(e)
      }
    }

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      // Prevent typing non-numeric characters (except navigation and control keys)
      if (
        !/^[0-9]$/.test(e.key) &&
        !['Backspace', 'ArrowLeft', 'ArrowRight', 'Delete', 'Tab', 'Enter', 'Escape'].includes(e.key) &&
        !e.ctrlKey &&
        !e.metaKey
      ) {
        e.preventDefault()
      }
    }

    const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
      const pasteText = e.clipboardData.getData('text');
      if (/\D/.test(pasteText)) {
        e.preventDefault();
        const numeric = pasteText.replace(/\D/g, '');
        const target = e.currentTarget;
        const start = target.selectionStart ?? target.value.length;
        const end = target.selectionEnd ?? target.value.length;
        const nextValue = target.value.slice(0, start) + numeric + target.value.slice(end);
        target.value = nextValue;
        if (onChange) {
          const syntheticEvent = Object.create(e, {
            target: { value: target },
            currentTarget: { value: target },
          }) as React.ChangeEvent<HTMLInputElement>;
          syntheticEvent.target.value = nextValue;
          onChange(syntheticEvent);
        }
      }
    };

    const safeValue =
      props.value !== undefined ? (props.value === null ? '' : String(props.value)) : undefined;

    return (
      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        className={cn(
          "flex h-10 w-full rounded-sm border border-line bg-page px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-action focus:ring-1 focus:ring-action/20 disabled:cursor-not-allowed disabled:opacity-50 transition-colors",
          className
        )}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        ref={ref}
        {...props}
        {...(safeValue !== undefined ? { value: safeValue } : {})}
      />
    );
  }
);
NumberInput.displayName = "NumberInput";

export { NumberInput };
