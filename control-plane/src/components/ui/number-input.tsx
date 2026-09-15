'use client';

import * as React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { HiOutlineExclamationTriangle } from 'react-icons/hi2';

import type { ClassValue } from 'clsx';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const NUMBER_INPUT_CLASSES =
  'w-full rounded-xl border border-slate-700/80 bg-slate-900/90 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 hover:border-slate-600 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/25 focus:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-50 transition-all shadow-sm font-normal';

export type NumberInputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'>;

export const NumberInput = React.forwardRef<HTMLInputElement, NumberInputProps>(
  ({ className, onChange, ...props }, ref) => {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const rawValue = e.target.value;
      const numericValue = rawValue.replace(/\D/g, '');
      e.target.value = numericValue;

      if (onChange) {
        onChange(e);
      }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (
        !/^[0-9]$/.test(e.key) &&
        !['Backspace', 'ArrowLeft', 'ArrowRight', 'Delete', 'Tab', 'Enter', 'Escape'].includes(e.key) &&
        !e.ctrlKey &&
        !e.metaKey
      ) {
        e.preventDefault();
      }
    };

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
        className={cn(NUMBER_INPUT_CLASSES, className)}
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
NumberInput.displayName = 'NumberInput';

export interface NumberFieldProps extends NumberInputProps {
  readonly label: string;
  readonly error?: string;
  readonly help?: string;
  readonly icon?: React.ReactNode;
  readonly badge?: React.ReactNode;
}

export const NumberField = React.forwardRef<HTMLInputElement, NumberFieldProps>(
  ({ label, id, name, required, error, help, icon, badge, className, ...props }, ref) => {
    const inputId = id ?? name ?? '';

    return (
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between min-h-[1.25rem]">
          <label
            htmlFor={inputId}
            title={label}
            className={cn('text-xs font-bold tracking-wider uppercase select-none cursor-pointer truncate', error ? 'text-rose-400' : 'text-slate-300')}
          >
            {label} {required && <span className="text-rose-400 font-bold">*</span>}
          </label>
          {badge}
        </div>

        <div className="relative">
          {icon && (
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
              {icon}
            </div>
          )}

          <NumberInput
            id={inputId}
            name={name}
            ref={ref}
            required={required}
            className={cn(
              icon && 'pl-10',
              error && 'border-rose-500/80 focus:border-rose-500 focus:ring-rose-500/20 bg-rose-950/10',
              className
            )}
            aria-invalid={!!error}
            {...props}
          />
        </div>

        {error ? (
          <span role="alert" className="flex items-center gap-1.5 text-xs font-semibold text-rose-400 animate-in fade-in-50">
            <HiOutlineExclamationTriangle className="size-3.5 shrink-0" />
            {error}
          </span>
        ) : help ? (
          <span className="text-[11px] text-slate-400 leading-relaxed">{help}</span>
        ) : null}
      </div>
    );
  }
);
NumberField.displayName = 'NumberField';
