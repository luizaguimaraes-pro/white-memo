'use client';

import { useState, useRef } from 'react';
import { Upload, Trash2, Image as ImageIcon, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { RichTextEditor } from '@/components/admin/rich-text-editor';
import { SmartSelect } from '@/components/ui/smart-select';
import { uploadHomeImageAction, deleteHomeImageAction } from '../actions';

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
      <SmartSelect
        value={value ?? options[0].value}
        onValueChange={(val: string) => onChange(val as T)}
        options={options.map(opt => ({ value: String(opt.value), label: opt.label }))}
      />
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

export function ImageUploadField({
  label,
  value,
  onChange,
  help,
}: {
  label: string;
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  help?: React.ReactNode;
}) {
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const toastId = toast.loading('Enviando imagem para MinIO (pasta home/)...');

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await uploadHomeImageAction(formData);
      if (res.success && res.url) {
        toast.success('Imagem salva no MinIO e registrada no banco!', { id: toastId });
        onChange(res.url);
      } else {
        toast.error('Erro ao enviar imagem', { id: toastId });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao enviar imagem', { id: toastId });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemove = async () => {
    if (!value) return;
    setUploading(true);
    const toastId = toast.loading('Removendo imagem do MinIO e do banco de dados...');
    try {
      await deleteHomeImageAction(value);
      toast.success('Imagem removida do MinIO e do banco de dados com sucesso!', { id: toastId });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao remover imagem', { id: toastId });
    } finally {
      setUploading(false);
      onChange(undefined);
    }
  };

  return (
    <div>
      <label className={LABEL}>{label}</label>
      {value ? (
        <div className="relative group overflow-hidden rounded-md border border-line-subtle bg-surface p-2">
          <div className="relative aspect-video w-full overflow-hidden rounded bg-ink/5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value} alt="Prévia" className="size-full object-cover" />
            <div className="absolute inset-0 bg-ink/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="inline-flex items-center gap-1.5 rounded-pill bg-white px-3 py-1.5 text-xs font-semibold text-ink shadow hover:bg-surface cursor-pointer disabled:opacity-50"
              >
                <Upload size={14} />
                Trocar
              </button>
              <button
                type="button"
                onClick={handleRemove}
                disabled={uploading}
                className="inline-flex items-center gap-1.5 rounded-pill bg-red-600 px-3 py-1.5 text-xs font-semibold text-white shadow hover:bg-red-700 cursor-pointer disabled:opacity-50"
              >
                <Trash2 size={14} />
                Remover
              </button>
            </div>
          </div>
          <p className="mt-1.5 truncate text-[11px] font-mono text-ink-muted px-1">{value}</p>
        </div>
      ) : (
        <div
          onClick={() => fileInputRef.current?.click()}
          className="flex flex-col items-center justify-center cursor-pointer rounded-md border-2 border-dashed border-line-subtle bg-surface p-5 text-center transition hover:border-action hover:bg-surface-hover"
        >
          {uploading ? (
            <div className="flex flex-col items-center gap-2 py-2">
              <Loader2 className="animate-spin text-action" size={24} />
              <span className="text-xs text-ink-2 font-medium">Processando...</span>
            </div>
          ) : (
            <>
              <div className="mb-2 rounded-full bg-action/10 p-2.5 text-action">
                <ImageIcon size={18} />
              </div>
              <span className="text-xs font-semibold text-ink">Fazer upload de imagem</span>
              <span className="mt-0.5 text-[11px] text-ink-muted">Clique para escolher imagem (salva em home/ no MinIO)</span>
            </>
          )}
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />
      <Help>{help}</Help>
    </div>
  );
}

