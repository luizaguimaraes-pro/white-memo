'use client';

import { RichTextEditor } from '@/components/admin/rich-text-editor';

/**
 * Campos do painel de propriedades.
 *
 * Ficam aqui e não em `components/admin/ui.tsx` porque são controlados: o
 * editor da home mantém a seção em estado para desenhar a prévia a cada
 * tecla, enquanto os formulários do acervo são `defaultValue` + `FormData`.
 * Misturar os dois modelos no mesmo módulo confunde qual usar.
 */

const INPUT =
  'flex w-full rounded-sm border border-line-subtle bg-surface px-3 py-2 text-sm placeholder:text-ink-muted focus:border-link focus:ring-1 focus:ring-link focus:outline-none';

const LABEL = 'mb-1.5 block text-xs font-semibold text-ink-2';

function Help({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return <p className="mt-1 text-[10px] text-ink-muted">{children}</p>;
}

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  help,
}: {
  label: string;
  value: string | undefined;
  onChange: (value: string) => void;
  placeholder?: string;
  help?: React.ReactNode;
}) {
  return (
    <div>
      <label className={LABEL}>{label}</label>
      <input
        type="text"
        className={INPUT}
        value={value ?? ''}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
      <Help>{help}</Help>
    </div>
  );
}

export function AreaField({
  label,
  value,
  onChange,
  rows = 2,
  help,
}: {
  label: string;
  value: string | undefined;
  onChange: (value: string) => void;
  rows?: number;
  help?: React.ReactNode;
}) {
  return (
    <div>
      <label className={LABEL}>{label}</label>
      <textarea
        className={INPUT}
        rows={rows}
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value)}
      />
      <Help>{help}</Help>
    </div>
  );
}

/**
 * Número opcional.
 *
 * Devolve `undefined` quando o campo é esvaziado, e não `0` nem `NaN`: um
 * limite `0` esconderia a seção inteira, e `NaN` vaza para o JSON salvo.
 */
export function NumberField({
  label,
  value,
  onChange,
  help,
}: {
  label: string;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  help?: React.ReactNode;
}) {
  return (
    <div>
      <label className={LABEL}>{label}</label>
      <input
        type="number"
        min={1}
        className={INPUT}
        value={value ?? ''}
        onChange={(event) => {
          const parsed = Number.parseInt(event.target.value, 10);
          onChange(Number.isFinite(parsed) && parsed > 0 ? parsed : undefined);
        }}
      />
      <Help>{help}</Help>
    </div>
  );
}

export function SelectField<T extends string>({
  label,
  value,
  onChange,
  options,
  help,
}: {
  label: string;
  value: T | undefined;
  onChange: (value: T) => void;
  options: Array<{ value: T; label: string }>;
  help?: React.ReactNode;
}) {
  return (
    <div>
      <label className={LABEL}>{label}</label>
      <select
        className={INPUT}
        value={value ?? options[0].value}
        onChange={(event) => onChange(event.target.value as T)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <Help>{help}</Help>
    </div>
  );
}

/** Alinhamento do cabeçalho. Comum a quase todo bloco, daí o atalho. */
export function AlignField({
  value,
  onChange,
}: {
  value: 'left' | 'center' | undefined;
  onChange: (value: 'left' | 'center') => void;
}) {
  return (
    <SelectField
      label="Alinhamento"
      value={value ?? 'left'}
      onChange={onChange}
      options={[
        { value: 'left', label: 'Esquerda' },
        { value: 'center', label: 'Centralizado' },
      ]}
    />
  );
}

/**
 * Texto formatado.
 *
 * Só existe para seção da home, que é texto de configuração escrito pela
 * curadoria. Descrição de coleção e de item continuam texto puro — HTML ali
 * quebraria cartão, `line-clamp` e o índice de busca.
 */
export function RichField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string | undefined;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label className={LABEL}>{label}</label>
      <RichTextEditor value={value ?? ''} onChange={onChange} />
    </div>
  );
}
