import * as React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { HiOutlineExclamationTriangle } from 'react-icons/hi2';

import type { ClassValue } from 'clsx';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const INPUT_CLASSES =
  'w-full rounded-xl border border-slate-700/80 bg-slate-900/90 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 hover:border-slate-600 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/25 focus:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-50 transition-all shadow-sm font-normal';

export interface FieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  readonly label: string;
  readonly error?: string;
  readonly help?: string;
  readonly icon?: React.ReactNode;
  readonly badge?: React.ReactNode;
}

export const Field = React.forwardRef<HTMLInputElement, FieldProps>(
  ({ label, id, name, required, error, help, icon, badge, className, type, ...props }, ref) => {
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

          <input
            id={inputId}
            name={name}
            type={type}
            ref={ref}
            required={required}
            className={cn(
              INPUT_CLASSES,
              icon && 'pl-10',
              type === 'date' && 'cursor-pointer',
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
Field.displayName = 'Field';

export interface TextAreaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  readonly label: string;
  readonly error?: string;
  readonly help?: string;
  readonly badge?: React.ReactNode;
}

export const TextArea = React.forwardRef<HTMLTextAreaElement, TextAreaProps>(
  ({ label, id, name, required, error, help, badge, rows = 3, className, ...props }, ref) => {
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

        <textarea
          id={inputId}
          name={name}
          ref={ref}
          rows={rows}
          required={required}
          className={cn(
            INPUT_CLASSES,
            'resize-y scrollbar-thin',
            error && 'border-rose-500/80 focus:border-rose-500 focus:ring-rose-500/20 bg-rose-950/10',
            className
          )}
          aria-invalid={!!error}
          {...props}
        />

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
TextArea.displayName = 'TextArea';

export { NumberInput, NumberField } from './number-input';
export type { NumberInputProps, NumberFieldProps } from './number-input';
