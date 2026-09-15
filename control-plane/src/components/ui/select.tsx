import * as React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { HiOutlineExclamationTriangle, HiChevronDown } from 'react-icons/hi2';

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

const SELECT_CLASSES =
  'w-full appearance-none rounded-xl border border-slate-700/80 bg-slate-900/90 px-3.5 py-2.5 pr-10 text-sm text-slate-100 placeholder:text-slate-500 hover:border-slate-600 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/25 focus:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-50 transition-all cursor-pointer shadow-sm font-normal';

export interface SelectOption {
  readonly value: string;
  readonly label: string;
}

export interface SelectFieldProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  readonly label: string;
  readonly options: readonly SelectOption[];
  readonly error?: string;
  readonly help?: string;
}

export const SelectField = React.forwardRef<HTMLSelectElement, SelectFieldProps>(
  ({ label, id, name, required, error, help, options, className, ...props }, ref) => {
    const selectId = id ?? name ?? '';

    return (
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={selectId}
          className={cn('text-xs font-bold tracking-wider uppercase select-none cursor-pointer', error ? 'text-rose-400' : 'text-slate-300')}
        >
          {label} {required && <span className="text-rose-400 font-bold">*</span>}
        </label>

        <div className="relative">
          <select
            id={selectId}
            name={name}
            ref={ref}
            required={required}
            className={cn(
              SELECT_CLASSES,
              error && 'border-rose-500/80 focus:border-rose-500 focus:ring-rose-500/20 bg-rose-950/10',
              className
            )}
            aria-invalid={!!error}
            {...props}
          >
            {options.map((option) => (
              <option key={option.value} value={option.value} className="bg-slate-900 text-slate-100 py-1.5">
                {option.label}
              </option>
            ))}
          </select>

          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400">
            <HiChevronDown className="size-4 shrink-0" />
          </div>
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
SelectField.displayName = 'SelectField';
