'use client';

import * as React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { HiOutlineCalendarDays, HiOutlineExclamationTriangle } from 'react-icons/hi2';

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

export interface DatePickerProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  readonly label: string;
  readonly error?: string;
  readonly help?: string;
  readonly badge?: React.ReactNode;
}

export const DatePicker = React.forwardRef<HTMLInputElement, DatePickerProps>(
  ({ label, id, name, required, error, help, badge, className, disabled, ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id ?? name ?? generatedId;
    const inputRef = React.useRef<HTMLInputElement | null>(null);

    const handleIconClick = () => {
      if (disabled) return;
      if (inputRef.current) {
        try {
          if ('showPicker' in HTMLInputElement.prototype) {
            inputRef.current.showPicker();
          } else {
            inputRef.current.focus();
          }
        } catch {
          inputRef.current.focus();
        }
      }
    };

    return (
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between min-h-[1.25rem]">
          <label
            htmlFor={inputId}
            title={label}
            className={cn(
              'text-xs font-bold tracking-wider uppercase select-none cursor-pointer truncate',
              error ? 'text-rose-400' : 'text-slate-300'
            )}
          >
            {label} {required && <span className="text-rose-400 font-bold">*</span>}
          </label>
          {badge}
        </div>

        <div className="relative flex items-center">
          <input
            id={inputId}
            name={name}
            type="date"
            ref={(node) => {
              inputRef.current = node;
              if (typeof ref === 'function') {
                ref(node);
              } else if (ref) {
                ref.current = node;
              }
            }}
            disabled={disabled}
            required={required}
            className={cn(
              'w-full rounded-xl border border-slate-700/80 bg-slate-900/90 px-3.5 py-2.5 pr-10 text-sm text-slate-100 placeholder:text-slate-500 hover:border-slate-600 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/25 focus:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-50 transition-all cursor-pointer shadow-sm font-normal',
              error && 'border-rose-500/80 focus:border-rose-500 focus:ring-rose-500/20 bg-rose-950/10',
              className
            )}
            aria-invalid={!!error}
            {...props}
          />

          <button
            type="button"
            tabIndex={-1}
            disabled={disabled}
            onClick={handleIconClick}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-blue-400 transition-colors cursor-pointer disabled:cursor-not-allowed"
            title="Abrir calendário"
            aria-label="Abrir calendário"
          >
            <HiOutlineCalendarDays className="size-5 shrink-0" />
          </button>
        </div>

        {error ? (
          <span
            role="alert"
            className="flex items-center gap-1.5 text-xs font-semibold text-rose-400 animate-in fade-in-50"
          >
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
DatePicker.displayName = 'DatePicker';
