'use client';

import * as React from 'react';
import { HiOutlineExclamationTriangle } from 'react-icons/hi2';
import { cn } from '@/lib/utils';

const INPUT =
  'w-full rounded-sm border border-line bg-page px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-action focus:ring-1 focus:ring-action/20 disabled:cursor-not-allowed disabled:opacity-50 transition-colors';

export interface SlugFieldProps {
  id?: string;
  name?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  isManual: boolean;
  onManualChange: (manual: boolean) => void;
  label?: string;
  help?: string;
  placeholder?: string;
  manualPlaceholder?: string;
  error?: string;
  className?: string;
}

export function SlugField({
  id = 'slug-input',
  name = 'slug',
  value,
  onChange,
  isManual,
  onManualChange,
  label = 'Endereço (slug)',
  help = 'Identificador único na URL (ex.: identificador-do-registro).',
  placeholder = 'Gerado automaticamente a partir do nome',
  manualPlaceholder = 'ex.: identificador-personalizado',
  error,
  className,
}: SlugFieldProps) {
  const checkboxId = `${id}-manual-toggle`;
  const activePlaceholder = isManual ? manualPlaceholder : placeholder;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-ink-2">
        {label}
      </label>

      <div className="relative">
        <input
          id={id}
          name={name}
          type="text"
          value={value}
          onChange={onChange}
          disabled={!isManual}
          placeholder={activePlaceholder}
          className={cn(
            INPUT,
            'h-10 transition-colors',
            !isManual && 'bg-surface-2 text-ink-muted cursor-not-allowed opacity-80 select-none',
            error && 'border-danger-ink text-ink focus:border-danger-ink focus:ring-danger-ink/20',
            className
          )}
          style={{ borderWidth: 'var(--t-border-width)' }}
          aria-invalid={!!error}
        />
        {!isManual && <input type="hidden" name={name} value={value} />}
      </div>

      <div className="mt-1 flex items-center gap-2">
        <input
          type="checkbox"
          id={checkboxId}
          checked={isManual}
          onChange={(e) => onManualChange(e.target.checked)}
          className="h-4 w-4 rounded border-line text-action accent-action focus:ring-action cursor-pointer"
        />
        <label
          htmlFor={checkboxId}
          className="text-xs font-medium text-ink-muted hover:text-ink cursor-pointer select-none transition-colors"
        >
          Definir manualmente o slug
        </label>
      </div>

      {error ? (
        <span
          role="alert"
          className="flex items-center gap-1.5 text-xs font-semibold text-danger-ink animate-in fade-in-50 duration-150"
        >
          <HiOutlineExclamationTriangle size={14} className="shrink-0" />
          {error}
        </span>
      ) : help ? (
        <span className="text-xs text-ink-muted">{help}</span>
      ) : null}
    </div>
  );
}
