'use client';

import * as React from 'react';
import { useState, useRef, useCallback } from 'react';
import { HiOutlineUser, HiOutlinePlus, HiXMark } from 'react-icons/hi2';
import { cn } from '@/lib/utils';

export interface PeopleTagInputProps {
  readonly name?: string;
  readonly defaultValue?: string | null;
  readonly value?: string;
  readonly onChange?: (val: string) => void;
  readonly disabled?: boolean;
  readonly error?: string;
  readonly placeholder?: string;
  readonly help?: string;
  readonly className?: string;
}

function parseTags(raw?: string | null): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean);
}

export function PeopleTagInput({
  name = 'people',
  defaultValue,
  value: controlledValue,
  onChange,
  disabled = false,
  error,
  placeholder = 'Informe o nome de uma pessoa e pressione Enter ou vírgula',
  help = 'Informe os nomes de personalidades, autoridades ou participantes citados no registro. Pressione Enter ou vírgula após cada nome.',
  className,
}: PeopleTagInputProps): React.JSX.Element {
  const isControlled = controlledValue !== undefined;
  const [uncontrolledTags, setUncontrolledTags] = useState<string[]>(() => parseTags(defaultValue));
  const [inputValue, setInputValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const tags = isControlled ? parseTags(controlledValue) : uncontrolledTags;

  const updateTags = useCallback(
    (newTags: string[]) => {
      if (!isControlled) {
        setUncontrolledTags(newTags);
      }
      onChange?.(newTags.join(', '));
    },
    [isControlled, onChange]
  );

  const addName = useCallback(
    (rawName: string) => {
      const candidates = rawName
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      if (candidates.length === 0) return;

      const updated = [...tags];
      for (const candidate of candidates) {
        if (!updated.some((t) => t.toLowerCase() === candidate.toLowerCase())) {
          updated.push(candidate);
        }
      }

      updateTags(updated);
      setInputValue('');
    },
    [tags, updateTags]
  );

  const removeTag = useCallback(
    (indexToRemove: number) => {
      const updated = tags.filter((_, idx) => idx !== indexToRemove);
      updateTags(updated);
      inputRef.current?.focus();
    },
    [tags, updateTags]
  );

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      addName(inputValue);
    } else if (event.key === 'Backspace' && inputValue === '' && tags.length > 0) {
      event.preventDefault();
      removeTag(tags.length - 1);
    }
  };

  const handleBlur = () => {
    if (inputValue.trim()) {
      addName(inputValue);
    }
  };

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <input type="hidden" name={name} value={tags.join(', ')} />

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`field-${name}`} className="flex items-center justify-between text-sm font-semibold text-ink-2">
          <span>Pessoas relacionadas</span>
          {tags.length > 0 && (
            <span className="text-xs font-normal text-ink-muted">
              {tags.length} {tags.length === 1 ? 'pessoa vinculada' : 'pessoas vinculadas'}
            </span>
          )}
        </label>

        <div
          className={cn(
            'flex items-center gap-2 rounded-sm border border-line bg-page px-3 py-1.5 transition-colors focus-within:border-action focus-within:ring-1 focus-within:ring-action/20',
            disabled && 'opacity-60 cursor-not-allowed bg-surface-2',
            error && 'border-danger-ink focus-within:border-danger-ink focus-within:ring-danger-ink/20'
          )}
          style={{ borderWidth: 'var(--t-border-width)' }}
          onClick={() => inputRef.current?.focus()}
        >
          <HiOutlineUser className="size-4 shrink-0 text-ink-muted" />

          <input
            id={`field-${name}`}
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={handleBlur}
            disabled={disabled}
            placeholder={tags.length === 0 ? placeholder : 'Informe outra pessoa e pressione Enter'}
            className="w-full bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none disabled:cursor-not-allowed"
          />

          {inputValue.trim() && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                addName(inputValue);
              }}
              className="flex items-center gap-1 rounded-pill bg-action/10 px-2.5 py-1 text-xs font-semibold text-action transition-all hover:bg-action hover:text-on-action cursor-pointer"
            >
              <HiOutlinePlus className="size-3" />
              <span>Adicionar</span>
            </button>
          )}
        </div>
      </div>

      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1" aria-label="Lista de pessoas adicionadas">
          {tags.map((tag, index) => (
            <span
              key={`${tag}-${index}`}
              className="group inline-flex items-center gap-1.5 rounded-pill border border-line bg-surface-2 px-2.5 py-1 text-xs font-medium text-ink shadow-2xs transition-colors hover:border-line-strong hover:bg-surface-2-hover"
            >
              <HiOutlineUser className="size-3 text-ink-muted" />
              <span>{tag}</span>
              <button
                type="button"
                onClick={() => removeTag(index)}
                disabled={disabled}
                className="rounded-full p-0.5 text-ink-muted transition-colors hover:bg-danger-ink/10 hover:text-danger-ink cursor-pointer focus:outline-none focus:ring-1 focus:ring-danger-ink"
                title={`Remover ${tag}`}
                aria-label={`Remover ${tag}`}
              >
                <HiXMark className="size-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}

      {error ? (
        <span role="alert" className="text-xs font-semibold text-danger-ink">
          {error}
        </span>
      ) : help ? (
        <p className="text-xs text-ink-muted leading-relaxed">{help}</p>
      ) : null}
    </div>
  );
}
