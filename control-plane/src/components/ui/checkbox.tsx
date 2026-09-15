'use client';

import * as React from 'react';
import * as CheckboxPrimitive from '@radix-ui/react-checkbox';
import { HiCheck, HiOutlineExclamationTriangle } from 'react-icons/hi2';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

import type { ClassValue } from 'clsx';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface CheckboxProps
  extends React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root> {
  readonly label?: string;
  readonly description?: string;
  readonly error?: string;
}

export const Checkbox = React.forwardRef<
  React.ComponentRef<typeof CheckboxPrimitive.Root>,
  CheckboxProps
>(({ className, label, description, error, disabled, id, ...props }, ref) => {
  const generatedId = React.useId();
  const inputId = id ?? generatedId;

  return (
    <div className="flex flex-col gap-1">
      <label
        htmlFor={inputId}
        className={cn(
          'group flex items-start gap-3 cursor-pointer select-none',
          disabled && 'cursor-not-allowed opacity-50'
        )}
      >
        <CheckboxPrimitive.Root
          ref={ref}
          id={inputId}
          disabled={disabled}
          className={cn(
            'peer size-5 shrink-0 mt-0.5 rounded-lg border border-slate-700 bg-slate-900/90 shadow-sm transition-all duration-150 flex items-center justify-center cursor-pointer',
            'group-hover:border-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950',
            'data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600 data-[state=checked]:text-white data-[state=checked]:shadow-md data-[state=checked]:shadow-blue-600/25',
            error && 'border-rose-500/80 bg-rose-950/20',
            className
          )}
          {...props}
        >
          <CheckboxPrimitive.Indicator
            className="flex items-center justify-center text-current animate-in zoom-in-75 duration-100"
          >
            <HiCheck className="size-3.5 stroke-[2.5]" />
          </CheckboxPrimitive.Indicator>
        </CheckboxPrimitive.Root>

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
});
Checkbox.displayName = 'Checkbox';
