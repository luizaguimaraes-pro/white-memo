'use client';

import { useState, useRef } from 'react';
import {
  LuUpload as Upload,
  LuTrash2 as Trash2,
  LuImage as ImageIcon,
  LuLoaderCircle as Loader2,
  LuAlignLeft as AlignLeft,
  LuAlignCenter as AlignCenter,
  LuAlignRight as AlignRight,
  LuCrosshair as Crosshair,
  LuRotateCcw as RotateCcw,
  LuLink as LinkIcon,
  LuCheck as Check,
  LuTriangleAlert as AlertTriangle,
  LuX as CloseIcon,
} from 'react-icons/lu';
import { toast } from 'sonner';
import { prepareImage, ImagePrepError, isHeicFile, PREPARABLE_ACCEPT } from '@/lib/admin/image-prep';
import type { SectionBadgeIcon, SectionBadgeVariant } from '@/lib/brand/contract';
import { RichTextEditor } from '@/components/admin/rich-text-editor';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { NumberInput } from '@/components/ui/number-input';
import { MediaFramingModal } from '@/components/admin/media-framing-modal';
import { uploadHomeImageAction, deleteHomeImageAction, importHomeImageByUrlAction } from '../actions';
import { useMediaScope } from '@/lib/page-sections/media-context';

/**
 * Design Tokens e Estilos dos Campos de Propriedades.
 */
const INPUT =
  'flex w-full min-w-0 rounded-lg border border-line bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/60 transition-all focus:border-action focus:ring-2 focus:ring-action/20 focus:bg-surface focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed hover:border-line-strong';

const LABEL = 'mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-ink-2';

function Help({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return <p className="mt-1 text-[11px] text-ink-muted leading-relaxed">{children}</p>;
}

/** Card de Agrupamento Visual de Campos */
export function FieldGroup({
  title,
  icon: Icon,
  description,
  children,
}: {
  title: string;
  icon?: React.ComponentType<{ size?: number; className?: string }>;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-3.5 rounded-xl border border-line-subtle bg-surface-2/50 p-4 shadow-2xs">
      <div className="flex items-center gap-2 border-b border-line-subtle pb-2.5">
        {Icon && (
          <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-action/10 text-action">
            <Icon size={13} />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <span className="block text-xs font-bold uppercase tracking-wider text-ink">
            {title}
          </span>
          {description && (
            <span className="block text-[11px] text-ink-muted truncate">
              {description}
            </span>
          )}
        </div>
      </div>
      <div className="space-y-3 pt-0.5">{children}</div>
    </div>
  );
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
  placeholder,
  rows = 2,
  help,
}: {
  label: string;
  value: string | undefined;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  help?: React.ReactNode;
}) {
  return (
    <div>
      <label className={LABEL}>{label}</label>
      <textarea
        className={`${INPUT} resize-y min-h-[70px]`}
        rows={rows}
        value={value ?? ''}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
      <Help>{help}</Help>
    </div>
  );
}

/**
 * Número opcional (input de texto customizado que aceita apenas dígitos numéricos).
 */
export function NumberField({
  label,
  value,
  onChange,
  placeholder,
  help,
}: {
  label: string;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  placeholder?: string;
  help?: React.ReactNode;
}) {
  return (
    <div>
      <label className={LABEL}>{label}</label>
      <NumberInput
        className={INPUT}
        value={value !== undefined ? String(value) : ''}
        placeholder={placeholder}
        onChange={(event) => {
          const val = event.target.value;
          if (val === '') {
            onChange(undefined);
          } else {
            const parsed = Number.parseInt(val, 10);
            onChange(Number.isFinite(parsed) ? parsed : undefined);
          }
        }}
      />
      <Help>{help}</Help>
    </div>
  );
}

/**
 * Controle deslizante numérico (Slider) com exibição de porcentagem/unidade e ticks.
 */
export function SliderField({
  label,
  value,
  min = 0,
  max = 100,
  step = 1,
  unit = '%',
  onChange,
  help,
  ticks,
}: {
  label: string;
  value: number | undefined;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
  help?: React.ReactNode;
  ticks?: { minLabel?: string; midLabel?: string; maxLabel?: string };
}) {
  const current = value ?? max;
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5 min-w-0">
        <label className={`${LABEL.replace('mb-1.5 ', '')} truncate mr-2`}>{label}</label>
        <span className="font-mono text-xs font-semibold text-action px-2 py-0.5 rounded bg-action/10 border border-action/20 shrink-0">
          {current}{unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={current}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-action cursor-pointer h-2 bg-line-strong rounded-lg transition-all"
      />
      {ticks && (
        <div className="flex justify-between items-center text-[10px] text-ink-muted mt-1 select-none font-medium px-0.5">
          <span className="truncate">{ticks.minLabel ?? `${min}${unit}`}</span>
          {ticks.midLabel && <span className="truncate text-center px-1">{ticks.midLabel}</span>}
          <span className="truncate text-right">{ticks.maxLabel ?? `${max}${unit}`}</span>
        </div>
      )}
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
  const currentValue = value ?? options[0]?.value;

  return (
    <div className="min-w-0">
      <label className={LABEL}>{label}</label>
      <Select
        value={currentValue}
        onValueChange={(val) => onChange(val as T)}
      >
        <SelectTrigger className="flex h-10 w-full min-w-0 cursor-pointer items-center justify-between rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink transition-all focus:border-action focus:ring-2 focus:ring-action/20 focus:outline-none hover:border-line-strong">
          <SelectValue className="truncate text-left" />
        </SelectTrigger>
        <SelectContent className="border border-line-subtle bg-surface text-ink shadow-md z-[100] max-w-[90vw]">
          {options.map((opt) => (
            <SelectItem key={opt.value} value={opt.value} className="cursor-pointer">
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Help>{help}</Help>
    </div>
  );
}

/** Alinhamento com seletor visual segmentado (Esquerda, Centralizado, Direita) */
export function AlignField({
  value,
  onChange,
  label = 'Alinhamento do Título',
}: {
  value: 'left' | 'center' | 'right' | undefined;
  onChange: (value: 'left' | 'center' | 'right') => void;
  label?: string;
}) {
  const current = value ?? 'left';
  return (
    <div>
      <label className={LABEL}>{label}</label>
      <div className="grid grid-cols-3 gap-1 sm:gap-1.5 rounded-lg border border-line bg-surface-2 p-1">
        <button
          type="button"
          onClick={() => onChange('left')}
          className={`flex min-w-0 items-center justify-center gap-1 sm:gap-1.5 rounded-md px-1.5 py-1.5 text-[11px] sm:text-xs font-semibold transition-all cursor-pointer ${
            current === 'left'
              ? 'bg-surface text-ink shadow-xs border border-line-subtle'
              : 'text-ink-muted hover:text-ink'
          }`}
        >
          <AlignLeft size={14} className="shrink-0" />
          <span className="truncate">Esquerda</span>
        </button>
        <button
          type="button"
          onClick={() => onChange('center')}
          className={`flex min-w-0 items-center justify-center gap-1 sm:gap-1.5 rounded-md px-1.5 py-1.5 text-[11px] sm:text-xs font-semibold transition-all cursor-pointer ${
            current === 'center'
              ? 'bg-surface text-ink shadow-xs border border-line-subtle'
              : 'text-ink-muted hover:text-ink'
          }`}
        >
          <AlignCenter size={14} className="shrink-0" />
          <span className="truncate">Centralizado</span>
        </button>
        <button
          type="button"
          onClick={() => onChange('right')}
          className={`flex min-w-0 items-center justify-center gap-1 sm:gap-1.5 rounded-md px-1.5 py-1.5 text-[11px] sm:text-xs font-semibold transition-all cursor-pointer ${
            current === 'right'
              ? 'bg-surface text-ink shadow-xs border border-line-subtle'
              : 'text-ink-muted hover:text-ink'
          }`}
        >
          <AlignRight size={14} className="shrink-0" />
          <span className="truncate">Direita</span>
        </button>
      </div>
    </div>
  );
}

/**
 * Toggle Switch Booleano Moderno
 */
export function BooleanField({
  label,
  value,
  onChange,
  help,
}: {
  label: string;
  value: boolean | undefined;
  onChange: (value: boolean) => void;
  help?: React.ReactNode;
}) {
  const checked = Boolean(value);
  return (
    <div className="flex items-center justify-between rounded-xl border border-line-subtle bg-surface p-3.5 shadow-xs transition-all hover:border-line">
      <div className="min-w-0 flex-1 pr-3">
        <label
          className="text-xs font-bold uppercase tracking-wider text-ink block cursor-pointer select-none"
          onClick={() => onChange(!checked)}
        >
          {label}
        </label>
        <Help>{help}</Help>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-action/30 ${
          checked ? 'bg-action' : 'bg-line-strong'
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

/**
 * Texto formatado.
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

/**
 * Upload de Imagens com suporte a Arquivo e URL direta, organizado por subpastas no MinIO
 */
export function ImageUploadField({
  label,
  value,
  onChange,
  subCategory = 'geral',
  help,
}: {
  label: string;
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  subCategory?: string;
  help?: React.ReactNode;
}) {
  const { mediaScope, uploadImage, importImageByUrl, deleteImage } = useMediaScope();
  const [uploading, setUploading] = useState(false);
  const [activeTab, setActiveTab] = useState<'upload' | 'url'>('upload');
  const [urlInput, setUrlInput] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0];
    if (!rawFile) return;

    setUploading(true);
    const toastId = toast.loading(
      isHeicFile(rawFile)
        ? 'Convertendo foto HEIC para JPEG e enviando...'
        : `Enviando imagem para pasta ${mediaScope}/${subCategory}...`,
    );

    try {
      const file = isHeicFile(rawFile)
        ? (await prepareImage(rawFile, { maxBytes: 25 * 1024 * 1024 })).file
        : rawFile;
      let res: { success: boolean; url?: string; fileName?: string };
      if (uploadImage) {
        res = await uploadImage(file, subCategory);
      } else if (mediaScope === 'home') {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('subCategory', subCategory);
        res = await uploadHomeImageAction(formData);
      } else {
        throw new Error(`Upload de imagem não configurado para o escopo "${mediaScope}".`);
      }

      if (res.success && res.url) {
        toast.success('Imagem salva no MinIO com sucesso!', { id: toastId });
        onChange(res.url);
      } else {
        toast.error('Erro ao enviar imagem', { id: toastId });
      }
    } catch (err) {
      toast.error(
        err instanceof ImagePrepError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Erro ao enviar imagem',
        { id: toastId },
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleUrlSubmit = async (e?: React.SyntheticEvent) => {
    if (e) e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) return;

    setUploading(true);
    const toastId = toast.loading(`Importando imagem para pasta ${mediaScope}/${subCategory}...`);

    try {
      let res: { success: boolean; url?: string; fileName?: string };
      if (importImageByUrl) {
        res = await importImageByUrl(trimmed, subCategory);
      } else if (mediaScope === 'home') {
        res = await importHomeImageByUrlAction(trimmed, subCategory);
      } else {
        throw new Error(`Importação de imagem não configurada para o escopo "${mediaScope}".`);
      }

      if (res.success && res.url) {
        toast.success('Imagem associada com sucesso!', { id: toastId });
        onChange(res.url);
        setUrlInput('');
      } else {
        toast.error('Erro ao processar URL', { id: toastId });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao processar URL', { id: toastId });
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = async () => {
    if (!value) return;
    setUploading(true);
    const toastId = toast.loading('Removendo imagem...');
    try {
      if (deleteImage) {
        await deleteImage(value);
      } else if (mediaScope === 'home' && value.startsWith('/api/media/home/')) {
        await deleteHomeImageAction(value);
      }
      toast.success('Imagem removida com sucesso!', { id: toastId });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao remover imagem', { id: toastId });
    } finally {
      setUploading(false);
      onChange(undefined);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className={LABEL}>{label}</label>
        <span className="text-[10px] font-mono text-ink-muted/80">
          pasta: {mediaScope}/{subCategory}
        </span>
      </div>

      {value ? (
        <div className="relative group overflow-hidden rounded-xl border border-line bg-surface p-2.5 shadow-xs">
          <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-surface-2 flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value} alt="Prévia" className="max-h-full max-w-full object-contain" />
            <div className="absolute inset-0 bg-ink/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-xs font-semibold text-ink shadow hover:bg-surface-2-hover cursor-pointer disabled:opacity-50"
              >
                <Upload size={13} />
                Trocar Arquivo
              </button>
              <button
                type="button"
                onClick={handleRemove}
                disabled={uploading}
                className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3 py-1.5 text-xs font-semibold text-white shadow hover:bg-red-700 cursor-pointer disabled:opacity-50"
              >
                <Trash2 size={13} />
                Remover
              </button>
            </div>
          </div>
          <p className="mt-2 truncate text-[11px] font-mono text-ink-muted px-1" title={value}>
            {value}
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-line bg-surface p-3 shadow-xs space-y-3">
          {/* Navegação entre abas: Arquivo vs URL */}
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-surface-2 p-1 border border-line-subtle">
            <button
              type="button"
              onClick={() => setActiveTab('upload')}
              className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'upload'
                  ? 'bg-surface text-ink shadow-xs border border-line-subtle'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Upload size={13} />
              <span>Enviar Arquivo</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('url')}
              className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'url'
                  ? 'bg-surface text-ink shadow-xs border border-line-subtle'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <LinkIcon size={13} />
              <span>Inserir Link / URL</span>
            </button>
          </div>

          {activeTab === 'upload' ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="flex flex-col items-center justify-center cursor-pointer rounded-lg border-2 border-dashed border-line bg-page p-5 text-center transition hover:border-action hover:bg-action/5"
            >
              {uploading ? (
                <div className="flex flex-col items-center gap-2 py-2">
                  <Loader2 className="animate-spin text-action" size={24} />
                  <span className="text-xs text-ink-2 font-medium">Processando imagem no MinIO...</span>
                </div>
              ) : (
                <>
                  <div className="mb-2 rounded-full bg-action/10 p-2.5 text-action">
                    <ImageIcon size={20} />
                  </div>
                  <span className="text-xs font-bold text-ink">Selecionar do Computador</span>
                  <span className="mt-0.5 text-[11px] text-ink-muted">Formatos JPG, PNG, WebP ou SVG</span>
                </>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex gap-2">
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleUrlSubmit();
                    }
                  }}
                  placeholder="Informe a URL da imagem"
                  className="flex-1 rounded-lg border border-line bg-page px-3 py-2 text-xs text-ink placeholder:text-ink-muted/60 focus:border-action focus:ring-2 focus:ring-action/20 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleUrlSubmit()}
                  disabled={uploading || !urlInput.trim()}
                  className="flex items-center gap-1 rounded-lg bg-action px-3 py-2 text-xs font-semibold text-on-action hover:bg-action-hover disabled:opacity-50 cursor-pointer"
                >
                  {uploading ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                  <span>Salvar</span>
                </button>
              </div>
              <p className="text-[11px] text-ink-muted leading-tight">
                Informe o endereço HTTPS de uma imagem da web ou do acervo para importação no armazenamento.
              </p>
            </div>
          )}
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept={`image/*,${PREPARABLE_ACCEPT}`}
        onChange={handleFileChange}
        className="hidden"
      />
      <Help>{help}</Help>
    </div>
  );
}

/** Controle de Enquadramento, Ponto Focal e Zoom Manual */
export function FocalPointControl({
  imageUrl,
  focalPoint,
  imageScale,
  fitMode,
  onChangeFocalPoint,
  onChangeScale,
  onChangeFitMode,
}: {
  imageUrl?: string;
  focalPoint?: { x: number; y: number };
  imageScale?: number;
  fitMode?: 'cover' | 'contain';
  onChangeFocalPoint: (point: { x: number; y: number }) => void;
  onChangeScale?: (scale: number) => void;
  onChangeFitMode?: (fitMode: 'cover' | 'contain') => void;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const currentFocal = focalPoint ?? { x: 50, y: 50 };
  const currentScale = imageScale ?? 100;
  const currentFitMode = fitMode ?? 'cover';

  return (
    <div className="space-y-3 rounded-lg border border-line bg-surface p-3.5 shadow-xs">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold uppercase tracking-wider text-ink-2">
          Ponto Focal e Enquadramento
        </label>
        <button
          type="button"
          onClick={() => {
            onChangeFocalPoint({ x: 50, y: 50 });
            onChangeScale?.(100);
            onChangeFitMode?.('cover');
          }}
          className="flex items-center gap-1 text-[11px] text-ink-muted hover:text-ink transition-colors cursor-pointer"
          title="Redefinir para o centro (50%, 50%)"
        >
          <RotateCcw size={12} />
          <span>Redefinir</span>
        </button>
      </div>

      {imageUrl && (
        <>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-line bg-page px-3 py-2 text-xs font-semibold text-ink transition-all hover:bg-surface-2-hover hover:border-focus cursor-pointer shadow-xs"
          >
            <Crosshair size={15} className="text-action" />
            <span>Ajustar Ponto Focal no Canvas</span>
          </button>

          <MediaFramingModal
            isOpen={modalOpen}
            onClose={() => setModalOpen(false)}
            onSave={(fp, fit) => {
              onChangeFocalPoint(fp);
              onChangeFitMode?.(fit);
            }}
            imageUrl={imageUrl}
            fileName="Imagem do Banner"
            initialFocalPoint={currentFocal}
            initialFitMode={currentFitMode}
          />
        </>
      )}

      {/* Sliders Manuais de Precisão */}
      <div className="space-y-3 pt-1">
        <div>
          <div className="flex items-center justify-between text-[11px] text-ink-2 mb-1">
            <span>Posição Vertical (Y)</span>
            <span className="font-mono font-semibold text-action">{currentFocal.y}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={currentFocal.y}
            onChange={(e) => onChangeFocalPoint({ ...currentFocal, y: Number(e.target.value) })}
            className="w-full accent-action cursor-pointer h-1.5 bg-line-strong rounded-lg"
          />
          <div className="flex justify-between text-[10px] text-ink-muted mt-0.5">
            <span>Topo (0%)</span>
            <span>Centro (50%)</span>
            <span>Base (100%)</span>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-[11px] text-ink-2 mb-1">
            <span>Posição Horizontal (X)</span>
            <span className="font-mono font-semibold text-action">{currentFocal.x}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={currentFocal.x}
            onChange={(e) => onChangeFocalPoint({ ...currentFocal, x: Number(e.target.value) })}
            className="w-full accent-action cursor-pointer h-1.5 bg-line-strong rounded-lg"
          />
          <div className="flex justify-between text-[10px] text-ink-muted mt-0.5">
            <span>Esquerda (0%)</span>
            <span>Centro (50%)</span>
            <span>Direita (100%)</span>
          </div>
        </div>

        {onChangeScale && (
          <div>
            <div className="flex items-center justify-between text-[11px] text-ink-2 mb-1">
              <span>Zoom / Escala da Imagem</span>
              <span className="font-mono font-semibold text-action">{(currentScale / 100).toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min="100"
              max="180"
              step="5"
              value={currentScale}
              onChange={(e) => onChangeScale(Number(e.target.value))}
              className="w-full accent-action cursor-pointer h-1.5 bg-line-strong rounded-lg"
            />
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Seletor de cor com amostras do tema.
 *
 * Abre com a paleta da marca já pronta porque cor livre em toda página é como
 * uma identidade visual se desfaz — mas aceita hex, que é o que o `PersonRole`
 * já faz nas etiquetas de cargo.
 */
export function ColorField({
  label,
  value,
  onChange,
  swatches,
  help,
}: {
  label: string;
  value?: string;
  onChange: (hex: string | undefined) => void;
  swatches?: string[];
  help?: string;
}): React.JSX.Element {
  const currentHex = value || '';
  const rawSwatches =
    swatches && swatches.length > 0
      ? swatches
      : ['#1E293B', '#0F172A', '#8B1E24', '#B45309', '#047857', '#1D4ED8', '#6D28D9', '#F0E0B0', '#F8FAFC', '#FFFFFF'];

  // Normalizar e deduplicar amostras por valor hexadecimal (case-insensitive)
  const defaultSwatches = Array.from(
    new Map(
      rawSwatches
        .filter((c): c is string => typeof c === 'string' && Boolean(c.trim()))
        .map((c) => [c.trim().toUpperCase(), c.trim()]),
    ).values(),
  );

  return (
    <div>
      <label className={LABEL}>{label}</label>

      {/* Amostras rápidas (Swatches) */}
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        {defaultSwatches.map((color, index) => {
          const isSelected = currentHex.toUpperCase() === color.toUpperCase();
          return (
            <button
              key={`${color}-${index}`}
              type="button"
              title={color}
              onClick={() => onChange(color)}
              className={`size-6 rounded-full border border-black/15 shadow-2xs transition-transform hover:scale-110 cursor-pointer ${
                isSelected ? 'ring-2 ring-action ring-offset-2 scale-105' : ''
              }`}
              style={{ backgroundColor: color }}
            />
          );
        })}
      </div>

      {/* Input de Hex com Color Picker nativo embutido */}
      <div className="relative flex items-center">
        <label
          htmlFor={`color-picker-${label.replace(/[^a-zA-Z0-9]/g, '-')}`}
          className="absolute left-2 flex size-6 cursor-pointer items-center justify-center overflow-hidden rounded-md border border-line-subtle shadow-2xs"
          style={{ backgroundColor: currentHex || '#FFFFFF' }}
        >
          <input
            id={`color-picker-${label.replace(/[^a-zA-Z0-9]/g, '-')}`}
            type="color"
            value={currentHex.startsWith('#') && currentHex.length === 7 ? currentHex : '#FFFFFF'}
            onChange={(e) => onChange(e.target.value)}
            className="opacity-0 cursor-pointer size-full"
          />
        </label>
        <input
          type="text"
          value={currentHex}
          placeholder="#RRGGBB"
          onChange={(e) => {
            const val = e.target.value.trim();
            onChange(val || undefined);
          }}
          className={`${INPUT} pl-10 pr-8 uppercase font-mono text-xs`}
        />
        {currentHex ? (
          <button
            type="button"
            title="Limpar cor"
            onClick={() => onChange(undefined)}
            className="absolute right-2.5 text-ink-muted hover:text-ink cursor-pointer"
          >
            <CloseIcon size={14} />
          </button>
        ) : null}
      </div>

      <Help>{help}</Help>
    </div>
  );
}

/** Aviso de contraste. Não bloqueia salvamento. */
export function ContrastWarning({
  ratio,
  message,
}: {
  ratio: number;
  message: string;
}): React.JSX.Element | null {
  if (!message) return null;
  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200">
      <AlertTriangle size={16} className="shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
      <div className="flex-1">
        <span className="font-semibold block mb-0.5">Aviso de Contraste ({ratio}:1)</span>
        <p className="leading-relaxed opacity-90">{message}</p>
      </div>
    </div>
  );
}

const DEFAULT_BADGE_SUGGESTIONS = ['Destaque', 'Especial', 'Acervo', 'Coleções', 'Novidades'] as const;

export interface SectionBadgeFieldsProps {
  readonly showBadge?: boolean;
  readonly badge?: string;
  readonly badgeIcon?: SectionBadgeIcon;
  readonly badgeVariant?: SectionBadgeVariant;
  readonly badgeHref?: string;
  readonly suggestions?: readonly string[];
  readonly placeholder?: string;
  readonly onChange: (updates: {
    showBadge?: boolean;
    badge?: string;
    badgeIcon?: SectionBadgeIcon;
    badgeVariant?: SectionBadgeVariant;
    badgeHref?: string;
  }) => void;
}

/**
 * Painel completo de configuração de etiqueta/selo destacado da seção.
 */
export function SectionBadgeFields({
  showBadge,
  badge,
  badgeIcon = 'dot',
  badgeVariant = 'subtle',
  badgeHref,
  suggestions = DEFAULT_BADGE_SUGGESTIONS,
  placeholder = 'Ex: Em Destaque, Coleções, Especial',
  onChange,
}: SectionBadgeFieldsProps): React.JSX.Element {
  const isVisible = showBadge ?? Boolean(badge?.trim());

  return (
    <div className="rounded-xl border border-line bg-surface p-3.5 space-y-3">
      <BooleanField
        label="Exibir etiqueta no início"
        value={isVisible}
        onChange={(val) => onChange({ showBadge: val })}
        help="Ativa ou oculta a etiqueta de destaque no topo da seção."
      />

      {isVisible && (
        <div className="space-y-3 pt-2 border-t border-line-subtle">
          <div>
            <TextField
              label="Texto da etiqueta"
              value={badge}
              placeholder={placeholder}
              onChange={(b) => onChange({ badge: b })}
              help="Texto curto da etiqueta em destaque acima do título."
            />
            {suggestions && suggestions.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                <span className="text-[11px] font-medium text-ink-muted mr-1">Sugestões rápidas:</span>
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => onChange({ badge: suggestion, showBadge: true })}
                    className={`text-[11px] px-2.5 py-0.5 rounded-full border transition-all cursor-pointer ${
                      badge === suggestion
                        ? 'bg-action text-on-action border-action font-semibold shadow-xs'
                        : 'bg-surface-2 text-ink-muted hover:text-ink hover:border-line-strong border-line-subtle'
                    }`}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <SelectField<SectionBadgeIcon>
              label="Ícone decorativo"
              value={badgeIcon ?? 'dot'}
              onChange={(icon) => onChange({ badgeIcon: icon })}
              options={[
                { value: 'dot', label: 'Pontinho luminoso (Padrão)' },
                { value: 'users', label: 'Pessoas (Users)' },
                { value: 'award', label: 'Prêmio / Destaque (Award)' },
                { value: 'sparkles', label: 'Especial / Brilho (Sparkles)' },
                { value: 'book', label: 'Livro / Biografia (Book)' },
                { value: 'history', label: 'História / Relógio (History)' },
              ]}
            />

            <SelectField<SectionBadgeVariant>
              label="Estilo visual"
              value={badgeVariant ?? 'subtle'}
              onChange={(variant) => onChange({ badgeVariant: variant })}
              options={[
                { value: 'subtle', label: 'Sutil translúcido' },
                { value: 'brand', label: 'Tom da marca' },
                { value: 'solid', label: 'Sólido preenchido' },
              ]}
            />
          </div>

          <TextField
            label="Link de destino da etiqueta (opcional)"
            value={badgeHref}
            placeholder="Ex: /c/colecoes ou /busca?tipo=documentos"
            onChange={(href) => onChange({ badgeHref: href.trim() ? href : undefined })}
            help="Se informado, a etiqueta torna-se clicável redirecionando para a rota indicada."
          />
        </div>
      )}
    </div>
  );
}

export interface SectionActionFieldsProps {
  readonly action?: { readonly label: string; readonly href: string };
  readonly onChange: (action?: { label: string; href: string }) => void;
  readonly defaultLabelPlaceholder?: string;
  readonly defaultHrefPlaceholder?: string;
  readonly help?: React.ReactNode;
}

/**
 * Painel para configurar link de ação / CTA no cabeçalho da seção.
 */
export function SectionActionFields({
  action,
  onChange,
  defaultLabelPlaceholder = 'Ex: Ver todas as personalidades',
  defaultHrefPlaceholder = 'Ex: /p ou /busca',
  help = 'Link de ação ou CTA exibido no canto do cabeçalho da seção.',
}: SectionActionFieldsProps): React.JSX.Element {
  const isEnabled = Boolean(action);

  return (
    <div className="rounded-xl border border-line bg-surface p-3.5 space-y-3">
      <BooleanField
        label="Exibir link de ação no cabeçalho"
        value={isEnabled}
        onChange={(val) => {
          if (!val) {
            onChange(undefined);
          } else {
            onChange({ label: '', href: '' });
          }
        }}
        help={help}
      />
      {isEnabled && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-line-subtle">
          <TextField
            label="Texto do link"
            value={action?.label}
            placeholder={defaultLabelPlaceholder}
            onChange={(label) => onChange({ label, href: action?.href ?? '' })}
          />
          <TextField
            label="Destino (URL ou rota)"
            value={action?.href}
            placeholder={defaultHrefPlaceholder}
            onChange={(href) => onChange({ label: action?.label ?? '', href })}
          />
        </div>
      )}
    </div>
  );
}


