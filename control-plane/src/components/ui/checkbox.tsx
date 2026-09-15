'use client';

import * as React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { HiCheck, HiOutlineExclamationTriangle } from 'react-icons/hi2';

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

export interface CheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  readonly label?: string;
  readonly description?: string;
  readonly error?: string;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ id, name, label, description, error, className, disabled, checked, defaultChecked, onChange, ...props }, ref) => {
    const inputId = id ?? name ?? React.useId();
    const [isChecked, setIsChecked] = React.useState<boolean>(Boolean(checked ?? defaultChecked ?? false));

    React.useEffect(() => {
      if (checked !== undefined) {
        setIsChecked(Boolean(checked));
      }
    }, [checked]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (checked === undefined) {
        setIsChecked(e.target.checked);
      }
      onChange?.(e);
    };

    return (
      <div className={cn('flex flex-col gap-1', className)}>
        <label
          htmlFor={inputId}
          className={cn(
            'group flex items-start gap-3 cursor-pointer select-none',
            disabled && 'cursor-not-allowed opacity-50'
          )}
        >
          <div className="relative flex items-center justify-center mt-0.5 shrink-0">
            <input
              id={inputId}
              name={name}
              type="checkbox"
              ref={ref}
              disabled={disabled}
              checked={checked}
              defaultChecked={defaultChecked}
              onChange={handleChange}
              className="peer sr-only"
              {...props}
            />
            <div
              className={cn(
                'size-5 rounded-lg border border-slate-700 bg-slate-900/90 transition-all duration-150 flex items-center justify-center shadow-sm',
                'group-hover:border-slate-500 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500/40 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-slate-950',
                isChecked
                  ? 'bg-blue-600 border-blue-600 text-white shadow-md shadow-blue-600/25'
                  : 'text-transparent',
                error && 'border-rose-500/80 bg-rose-950/20'
              )}
            >
              <HiCheck className={cn('size-3.5 stroke-[2.5] transition-transform duration-150', isChecked ? 'scale-100' : 'scale-0')} />
            </div>
          </div>

          {(label || description) && (
            <div className="flex flex-col text-left">
              {label && (
                <span className="text-sm font-medium text-slate-200 group-hover:text-slate-100 transition-colors">
                  {label}
                </span>
              )}
              {description && (
                <span className="text-xs text-slate-400 leading-relaxed">{description}</span>
              )}
            </div>
          )}
        </label>

        {error && (
          <span role="alert" className="flex items-center gap-1.5 text-xs font-semibold text-rose-400 animate-in fade-in-50 pl-8">
            <HiOutlineExclamationTriangle className="size-3.5 shrink-0" />
            {error}
          </span>
        )}
      </div>
    );
  }
);
Checkbox.displayName = 'Checkbox';
