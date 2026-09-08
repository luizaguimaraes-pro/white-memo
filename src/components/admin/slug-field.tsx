'use client';

import * as React from 'react';
import { useState } from 'react';
import {
  HiOutlineExclamationTriangle,
  HiOutlineLink,
  HiOutlineLockClosed,
  HiOutlineLockOpen,
  HiOutlineClipboardDocument,
  HiOutlineCheck,
} from 'react-icons/hi2';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

export interface SlugFieldProps {
  readonly id?: string;
  readonly name?: string;
  readonly value: string;
  readonly onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  readonly isManual: boolean;
  readonly onManualChange: (manual: boolean) => void;
  readonly label?: string;
  readonly help?: string;
  readonly placeholder?: string;
  readonly manualPlaceholder?: string;
  readonly error?: string;
  readonly className?: string;
  readonly prefix?: string;
}

/**
 * Campo de Endereço (slug) profissional com prefixo de rota,
 * indicador de modo automático/manual e cópia rápida.
 */
export function SlugField({
  id = 'slug-input',
  name = 'slug',
  value,
  onChange,
  isManual,
  onManualChange,
  label = 'Endereço (slug)',
  help = 'Informe o identificador único permanente na URL para acesso direto a esta página.',
  placeholder = 'Informe o identificador gerado automaticamente do título',
  manualPlaceholder = 'Informe o identificador exclusivo na URL',
  error,
  className,
  prefix = '/item/',
}: SlugFieldProps): React.JSX.Element {
  const [copied, setCopied] = useState(false);
  const checkboxId = `${id}-manual-toggle`;
  const activePlaceholder = isManual ? manualPlaceholder : placeholder;

  const handleCopy = async () => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success('Slug copiado para a área de transferência!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Não foi possível copiar o slug.');
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="text-sm font-semibold text-ink-2">
          {label}
        </label>

        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-pill px-2 py-0.5 text-[11px] font-semibold transition-colors select-none',
            isManual
              ? 'bg-action/10 text-action border border-action/20'
              : 'bg-surface-2 text-ink-muted border border-line-subtle'
          )}
        >
          {isManual ? (
            <>
              <HiOutlineLockOpen className="size-3 text-action" />
              <span>Manual</span>
            </>
          ) : (
            <>
              <HiOutlineLockClosed className="size-3 text-ink-muted" />
              <span>Automático</span>
            </>
          )}
        </span>
      </div>

      {/* Input Group with Prefix & Actions */}
      <div
        className={cn(
          'relative flex h-10 w-full items-stretch rounded-sm border border-line bg-page overflow-hidden transition-colors',
          !isManual && 'bg-surface-1/50',
          error
            ? 'border-danger-ink focus-within:border-danger-ink focus-within:ring-1 focus-within:ring-danger-ink/20'
            : 'focus-within:border-action focus-within:ring-1 focus-within:ring-action/20',
          className
        )}
        style={{ borderWidth: 'var(--t-border-width)' }}
      >
        {prefix && (
          <div className="flex items-center gap-1.5 border-r border-line bg-surface-2 px-3 text-xs font-mono font-medium text-ink-muted select-none shrink-0">
            <HiOutlineLink className="size-3.5 text-ink-muted" />
            <span>{prefix}</span>
          </div>
        )}

        <input
          id={id}
          name={name}
          type="text"
          value={value}
          onChange={onChange}
          disabled={!isManual}
          placeholder={activePlaceholder}
          className={cn(
            'w-full bg-transparent px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:outline-none transition-colors font-mono',
            !isManual && 'text-ink-muted cursor-not-allowed select-none opacity-80'
          )}
          aria-invalid={!!error}
        />

        {!isManual && <input type="hidden" name={name} value={value} />}

        {value && (
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center justify-center px-2.5 text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink cursor-pointer shrink-0"
            title="Copiar slug"
            aria-label="Copiar slug"
          >
            {copied ? (
              <HiOutlineCheck className="size-4 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <HiOutlineClipboardDocument className="size-4" />
            )}
          </button>
        )}
      </div>

      {/* Manual toggle control & helper */}
      <div className="mt-0.5 flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor={checkboxId}
          className="inline-flex items-center gap-2 text-xs font-medium text-ink-muted hover:text-ink cursor-pointer select-none transition-colors"
        >
          <input
            type="checkbox"
            id={checkboxId}
            checked={isManual}
            onChange={(e) => onManualChange(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-line text-action accent-action focus:ring-action cursor-pointer"
          />
          <span>Definir manualmente o slug</span>
        </label>

        {copied && (
          <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 animate-in fade-in-50">
            Copiado!
          </span>
        )}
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
        <span className="text-xs text-ink-muted leading-relaxed">{help}</span>
      ) : null}
    </div>
  );
}
