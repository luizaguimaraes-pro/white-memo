'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ImagePrepError, PREPARABLE_ACCEPT, prepareImage } from '@/lib/admin/image-prep';
import { formatBytes } from '@/components/admin/ui';
import { Checkbox as RadixCheckbox } from '@/components/ui/checkbox';
import { parseMediaFraming } from '@/lib/media/framing';
import { cn } from '@/lib/utils';
import {
  HiOutlinePhoto,
  HiOutlineArrowUpTray,
  HiOutlineLink,
  HiOutlineTrash,
  HiOutlineArrowTopRightOnSquare,
  HiOutlineCheckCircle,
  HiOutlineGlobeAlt,
} from 'react-icons/hi2';
import {
  LuArrowUpLeft as ArrowUpLeft,
  LuArrowUp as ArrowUp,
  LuArrowUpRight as ArrowUpRight,
  LuArrowLeft as ArrowLeft,
  LuCircleDot as CircleDot,
  LuArrowRight as ArrowRight,
  LuArrowDownLeft as ArrowDownLeft,
  LuArrowDown as ArrowDown,
  LuArrowDownRight as ArrowDownRight,
  LuCrosshair as Crosshair,
  LuMaximize2 as Maximize2,
  LuMinimize2 as Minimize2,
} from 'react-icons/lu';

const PRESETS = [
  { icon: ArrowUpLeft, x: 0, y: 0, title: 'Superior Esquerdo' },
  { icon: ArrowUp, x: 50, y: 0, title: 'Superior Centro' },
  { icon: ArrowUpRight, x: 100, y: 0, title: 'Superior Direito' },
  { icon: ArrowLeft, x: 0, y: 50, title: 'Centro Esquerdo' },
  { icon: CircleDot, x: 50, y: 50, title: 'Centro' },
  { icon: ArrowRight, x: 100, y: 50, title: 'Centro Direito' },
  { icon: ArrowDownLeft, x: 0, y: 100, title: 'Inferior Esquerdo' },
  { icon: ArrowDown, x: 50, y: 100, title: 'Inferior Centro' },
  { icon: ArrowDownRight, x: 100, y: 100, title: 'Inferior Direito' },
];

export interface CoverFieldProps {
  readonly name: string;
  readonly currentUrl: string | null;
  readonly accept: string;
  readonly maxBytes: number;
  /** Capa vinda de um rascunho restaurado. */
  readonly initialFile?: File | null;
  readonly className?: string;
  /** Miniatura automática (ex.: capa HQ do YouTube) usada quando nenhuma capa manual foi enviada. */
  readonly autoPreviewUrl?: string | null;
  readonly autoPreviewLabel?: string;
  readonly title?: string;
  readonly description?: string;
  readonly emptyHint?: string;
  readonly urlPlaceholder?: string;
  readonly urlError?: string;
  readonly compact?: boolean;
  readonly onUrlChange?: (url: string) => void;
  readonly onFileChange?: (file: File | null) => void;
  readonly onRemoveChange?: (removed: boolean) => void;
}

/**
 * Capa de grupo, coleção ou personalidade com seletor de ponto focal e enquadramento
 * projetada no padrão de excelência e consistência visual do módulo de Acervo.
 */
export function CoverField({
  name,
  currentUrl,
  accept,
  maxBytes,
  initialFile = null,
  className,
  autoPreviewUrl = null,
  autoPreviewLabel = 'Capa Automática',
  title = 'Origem da Capa',
  description = 'Defina a imagem de capa por envio de arquivo local ou informe um link direto na internet.',
  emptyHint = 'Nenhuma capa definida no momento. Caso não seja enviada uma imagem, o centro de memória gerará automaticamente uma capa padronizada com a identidade visual da instituição.',
  urlPlaceholder = 'Informe o link público direto HTTPS da imagem de capa',
  urlError,
  compact = false,
  onUrlChange,
  onFileChange,
  onRemoveChange,
}: CoverFieldProps): React.JSX.Element {
  const inputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [file, setFile] = useState<File | null>(initialFile);
  const [remove, setRemove] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Inicializa o ponto focal e fitMode a partir da URL atual
  const initialFraming = useMemo(() => parseMediaFraming(currentUrl), [currentUrl]);
  const [prevInitialFraming, setPrevInitialFraming] = useState(initialFraming);
  const [focalPoint, setFocalPoint] = useState<{ x: number; y: number }>(initialFraming.focalPoint);
  const [fitMode, setFitMode] = useState<'cover' | 'contain'>(initialFraming.fitMode);
  const [showFocalPicker, setShowFocalPicker] = useState(false);

  if (initialFraming !== prevInitialFraming) {
    setPrevInitialFraming(initialFraming);
    setFocalPoint(initialFraming.focalPoint);
    setFitMode(initialFraming.fitMode);
  }

  const initialIsExternal = useMemo(() => {
    if (!currentUrl) return false;
    const clean = initialFraming.cleanUrl || currentUrl;
    return /^https?:\/\//i.test(clean) && !clean.startsWith('/api/media/');
  }, [currentUrl, initialFraming.cleanUrl]);

  const [mode, setMode] = useState<'upload' | 'url'>(initialIsExternal ? 'url' : 'upload');
  const [imageUrl, setImageUrl] = useState<string>(
    initialIsExternal ? (initialFraming.cleanUrl || currentUrl || '') : ''
  );

  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const isChoosingRef = useRef(false);

  // A capa restaurada de um rascunho precisa entrar no input
  useEffect(() => {
    if (initialFile) write(inputRef.current, initialFile);
  }, [initialFile]);

  async function choose(incoming: File | null | undefined): Promise<void> {
    if (isChoosingRef.current) return;
    isChoosingRef.current = true;
    setError(null);
    setNote(null);

    if (!incoming) {
      isChoosingRef.current = false;
      return;
    }

    if (!incoming.type.startsWith('image/') && !/\.(heic|heif)$/i.test(incoming.name)) {
      setError('A capa precisa ser uma imagem.');
      isChoosingRef.current = false;
      return;
    }

    setBusy(true);
    try {
      const prepared = await prepareImage(incoming, { maxBytes });
      write(inputRef.current, prepared.file);
      setFile(prepared.file);
      onFileChange?.(prepared.file);
      setImageUrl('');
      onUrlChange?.('');
      setNote(prepared.note);
      setRemove(false);
      onRemoveChange?.(false);
      setShowFocalPicker(true);
    } catch (failure) {
      write(inputRef.current, null);
      setFile(null);
      onFileChange?.(null);
      setError(
        failure instanceof ImagePrepError
          ? failure.message
          : 'Não foi possível usar esta imagem.',
      );
    } finally {
      setBusy(false);
      isChoosingRef.current = false;
    }
  }

  function handleCanvasClick(e: React.MouseEvent<HTMLDivElement>): void {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;
    const x = Math.max(0, Math.min(100, Math.round((clickX / rect.width) * 100)));
    const y = Math.max(0, Math.min(100, Math.round((clickY / rect.height) * 100)));
    setFocalPoint({ x, y });
  }

  const manualShowing =
    preview ??
    (imageUrl.trim() ? imageUrl.trim() : (remove ? null : initialFraming.cleanUrl || currentUrl));
  const isUsingAutoPreview = !manualShowing && Boolean(autoPreviewUrl);
  const showing = manualShowing ?? autoPreviewUrl;

  const handleRemoveCover = (): void => {
    write(inputRef.current, null);
    setFile(null);
    onFileChange?.(null);
    setImageUrl('');
    onUrlChange?.('');
    setNote(null);
    setError(null);
    setRemove(true);
    onRemoveChange?.(true);
    setShowFocalPicker(false);
  };

  return (
    <div className={cn('flex flex-col', compact ? 'gap-4' : 'gap-6', className)}>
      {/* ── Cabeçalho de Controle e Seleção de Origem ── */}
      <div
        className={cn(
          'flex flex-col justify-between gap-3 rounded-xl border border-line-subtle bg-surface-1/50',
          compact ? 'p-3.5' : 'md:flex-row md:items-center p-4 gap-4',
        )}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex size-9 items-center justify-center rounded-lg bg-action/10 text-action shrink-0">
            <HiOutlinePhoto className="size-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-ink tracking-tight">{title}</span>
              {/* Badge de Status Dinâmico */}
              {file ? (
                <span className="inline-flex items-center gap-1 rounded-pill bg-action/10 px-2 py-0.5 text-[11px] font-semibold text-action border border-action/20">
                  <HiOutlinePhoto className="size-3" />
                  <span>Upload Local</span>
                </span>
              ) : mode === 'url' && imageUrl.trim() ? (
                <span className="inline-flex items-center gap-1 rounded-pill bg-surface-2 px-2 py-0.5 text-[11px] font-semibold text-ink-2 border border-line-subtle">
                  <HiOutlineGlobeAlt className="size-3 text-action" />
                  <span>Link Externo</span>
                </span>
              ) : currentUrl && !remove ? (
                <span className="inline-flex items-center gap-1 rounded-pill bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  <HiOutlineCheckCircle className="size-3" />
                  <span>Capa Ativa</span>
                </span>
              ) : isUsingAutoPreview ? (
                <span className="inline-flex items-center gap-1 rounded-pill bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  <HiOutlineCheckCircle className="size-3" />
                  <span>{autoPreviewLabel}</span>
                </span>
              ) : (
                <span className="rounded-pill bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-ink-muted">
                  Sem Capa
                </span>
              )}
            </div>
            <p className="text-xs text-ink-muted leading-relaxed">
              {description}
            </p>
          </div>
        </div>

        {/* Segmented Control / Alternador de Modo */}
        <div
          className={cn(
            'rounded-xl bg-surface-2 p-1 border border-line-subtle text-xs font-semibold',
            compact
              ? 'grid grid-cols-2 gap-1 w-full'
              : 'flex flex-wrap sm:flex-nowrap shrink-0 self-start md:self-center',
          )}
        >
          <button
            type="button"
            onClick={() => {
              setMode('upload');
              onUrlChange?.('');
              if (file) {
                setRemove(false);
                onRemoveChange?.(false);
              }
            }}
            className={cn(
              'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer',
              mode === 'upload'
                ? 'bg-action text-on-action shadow-xs'
                : 'text-ink-muted hover:text-ink hover:bg-page/40'
            )}
          >
            <HiOutlineArrowUpTray className="size-3.5 shrink-0" />
            <span>Upload de arquivo</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('url');
              onUrlChange?.(imageUrl.trim());
              if (imageUrl.trim()) {
                setRemove(false);
                onRemoveChange?.(false);
              }
            }}
            className={cn(
              'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer',
              mode === 'url'
                ? 'bg-action text-on-action shadow-xs'
                : 'text-ink-muted hover:text-ink hover:bg-page/40'
            )}
          >
            <HiOutlineLink className="size-3.5 shrink-0" />
            <span>Link de imagem (URL)</span>
          </button>
        </div>
      </div>

      {/* ── Modo Upload: Zona de Envio / Arquivo Selecionado ── */}
      {mode === 'upload' && (
        <div className="space-y-3">
          <input
            ref={inputRef}
            type="file"
            name={name}
            accept={`${accept},${PREPARABLE_ACCEPT}`}
            onChange={(event) => void choose(event.target.files?.[0])}
            className="sr-only"
          />

          {file ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-line-subtle bg-surface-1 p-4 shadow-2xs">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-lg bg-action/10 text-action shrink-0">
                  <HiOutlinePhoto className="size-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-ink truncate max-w-sm" title={file.name}>
                    {file.name}
                  </p>
                  <div className="flex items-center gap-2 text-[11px] text-ink-muted font-mono mt-0.5">
                    <span>{formatBytes(file.size)}</span>
                    <span>•</span>
                    <span className="text-action font-semibold">Pronto para salvar</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 self-end sm:self-center">
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="text-xs font-semibold text-action hover:underline"
                >
                  Substituir
                </button>
                <button
                  type="button"
                  onClick={() => {
                    write(inputRef.current, null);
                    setFile(null);
                    onFileChange?.(null);
                    setNote(null);
                    setError(null);
                  }}
                  className="text-xs font-semibold text-danger-ink hover:underline"
                >
                  Descartar
                </button>
              </div>
            </div>
          ) : (
            <div
              onClick={() => inputRef.current?.click()}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                void choose(event.dataTransfer.files?.[0]);
              }}
              className={cn(
                'group relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed text-center transition-all cursor-pointer select-none',
                compact ? 'p-5' : 'p-8',
                dragging
                  ? 'border-action bg-action/10 scale-[0.99]'
                  : 'border-line bg-page hover:border-action/60 hover:bg-surface-1/40'
              )}
            >
              <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-action/10 text-action transition-transform duration-200 group-hover:scale-110 shadow-2xs">
                <HiOutlineArrowUpTray className="size-6" />
              </div>
              <p className="text-sm font-bold text-ink">
                Arraste a imagem de capa aqui ou{' '}
                <span className="text-action underline underline-offset-4">escolha do computador</span>
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Suporta JPEG, PNG, WebP ou HEIC · até {Math.round(maxBytes / 1024 / 1024)} MB
              </p>
            </div>
          )}
        </div>
      )}

      {/* ── Modo URL: Campo de Link Direto com Pré-visualização ── */}
      {mode === 'url' && (
        <div className="rounded-xl border border-line-subtle bg-surface-1/50 p-4 space-y-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="cover-url-input" className="text-sm font-semibold text-ink-2">
              Endereço da imagem na internet (URL)
            </label>
            <div className="relative flex items-center rounded-lg border border-line bg-page overflow-hidden transition-colors focus-within:border-action focus-within:ring-2 focus-within:ring-action/20">
              <span className="pl-3 text-ink-muted shrink-0">
                <HiOutlineLink className="size-4" />
              </span>
              <input
                id="cover-url-input"
                type="url"
                value={imageUrl}
                placeholder={urlPlaceholder}
                onChange={(e) => {
                  const val = e.target.value;
                  setImageUrl(val);
                  onUrlChange?.(val);
                  setError(null);
                  setRemove(false);
                  onRemoveChange?.(false);
                  if (val.trim()) {
                    setShowFocalPicker(true);
                  }
                }}
                className="w-full bg-transparent px-3 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none font-mono text-xs sm:text-sm"
              />
              {imageUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setImageUrl('');
                    onUrlChange?.('');
                    setError(null);
                  }}
                  className="pr-3 text-xs font-semibold text-danger-ink hover:underline shrink-0"
                >
                  Limpar
                </button>
              )}
            </div>
            <p className="text-xs text-ink-muted leading-relaxed">
              Informe o link público direto HTTPS da imagem que servirá de capa para este registro no acervo.
            </p>
          </div>
        </div>
      )}

      {/* Mensagens de Nota / Erro de Processamento */}
      {note && <p className="text-xs font-medium text-ink-2">{note}</p>}
      {(error || urlError) && (
        <p role="alert" className="text-xs font-semibold text-danger-ink">
          {urlError ?? error}
        </p>
      )}

      {/* ── Painel de Pré-visualização & Ajuste de Foco (Padrão Acervo) ── */}
      {showing ? (
        <div className="rounded-xl border border-line-subtle bg-surface-1/60 p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-subtle pb-3">
            <div className="flex items-center gap-2">
              <HiOutlinePhoto className="size-4 text-action" />
              <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                {isUsingAutoPreview ? autoPreviewLabel : 'Pré-visualização da Capa'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {!isUsingAutoPreview && (
                <button
                  type="button"
                  onClick={() => setShowFocalPicker(!showFocalPicker)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-action bg-action/10 hover:bg-action/20 transition-colors"
                >
                  <Crosshair size={13} />
                  <span>{showFocalPicker ? 'Ocultar ajuste de foco' : 'Ajustar área de foco'}</span>
                </button>
              )}

              {mode === 'url' && imageUrl.trim() && (
                <a
                  href={imageUrl.startsWith('http') ? imageUrl : `https://${imageUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-action hover:underline"
                >
                  <HiOutlineArrowTopRightOnSquare className="size-3.5" />
                  <span>Abrir link</span>
                </a>
              )}

              {!isUsingAutoPreview && (
                <button
                  type="button"
                  onClick={handleRemoveCover}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-danger-ink hover:underline"
                  title="Remover capa"
                >
                  <HiOutlineTrash className="size-3.5" />
                  <span>Remover</span>
                </button>
              )}
            </div>
          </div>

          {/* Pré-visualização Principal com Suporte a Enquadramento Interativo */}
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-6 items-start">
            {/* Canvas / Imagem */}
            <div className="space-y-2">
              <div
                ref={canvasRef}
                onClick={showFocalPicker ? handleCanvasClick : undefined}
                className={cn(
                  'group relative h-56 sm:h-64 w-full overflow-hidden rounded-xl border border-line bg-sunken/80 select-none shadow-inner',
                  showFocalPicker ? 'cursor-crosshair' : 'cursor-default'
                )}
                title={showFocalPicker ? 'Clique em qualquer lugar da imagem para reposicionar o ponto focal' : undefined}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={showing}
                  alt="Prévia da capa"
                  onError={() => {
                    if (mode === 'url' && imageUrl.trim()) {
                      setError('Não foi possível carregar a imagem desta URL.');
                    }
                  }}
                  style={{
                    objectPosition: `${focalPoint.x}% ${focalPoint.y}%`,
                    objectFit: fitMode,
                  }}
                  className="size-full transition-all duration-150 pointer-events-none"
                />

                {/* Mira / Crosshair indicador de ponto focal */}
                {showFocalPicker && (
                  <div
                    style={{
                      left: `${focalPoint.x}%`,
                      top: `${focalPoint.y}%`,
                    }}
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center transition-all duration-75"
                  >
                    <span className="absolute size-9 rounded-full border-2 border-white bg-action/40 shadow-lg animate-pulse ring-2 ring-black/20" />
                    <span className="size-2.5 rounded-full bg-white shadow-sm ring-1 ring-black/30" />
                  </div>
                )}

                {busy && (
                  <span className="absolute inset-0 grid place-items-center bg-page/80 text-xs font-semibold text-ink-2 backdrop-blur-xs">
                    Preparando imagem…
                  </span>
                )}
              </div>

              {showFocalPicker && (
                <p className="text-[11px] text-ink-muted text-center">
                  Clique diretamente na imagem para definir a área focal que nunca será cortada em telas menores.
                </p>
              )}
            </div>

            {/* Painel Lateral de Ajustes: Modo de Ajuste & Presets 3x3 */}
            {showFocalPicker && (
              <div className="flex flex-col gap-4 shrink-0 bg-page/80 p-4 rounded-xl border border-line-subtle shadow-2xs w-full md:w-60">
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold text-ink-muted uppercase tracking-wider">
                    Modo de Ajuste
                  </span>
                  <div className="grid grid-cols-2 gap-1 rounded-lg bg-sunken p-1 border border-line-subtle">
                    <button
                      type="button"
                      onClick={() => setFitMode('cover')}
                      className={cn(
                        'inline-flex items-center justify-center gap-1 rounded-md py-1 text-xs font-semibold transition-all',
                        fitMode === 'cover'
                          ? 'bg-action text-on-action shadow-xs'
                          : 'text-ink-muted hover:text-ink'
                      )}
                    >
                      <Maximize2 size={12} />
                      <span>Preencher</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFitMode('contain')}
                      className={cn(
                        'inline-flex items-center justify-center gap-1 rounded-md py-1 text-xs font-semibold transition-all',
                        fitMode === 'contain'
                          ? 'bg-action text-on-action shadow-xs'
                          : 'text-ink-muted hover:text-ink'
                      )}
                    >
                      <Minimize2 size={12} />
                      <span>Conter</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold text-ink-muted uppercase tracking-wider">
                    Posições Rápidas (3×3)
                  </span>
                  <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-line bg-sunken/60 p-1.5 place-items-center">
                    {PRESETS.map((preset, idx) => {
                      const Icon = preset.icon;
                      const isSelected =
                        Math.abs(focalPoint.x - preset.x) <= 5 && Math.abs(focalPoint.y - preset.y) <= 5;
                      return (
                        <button
                          key={idx}
                          type="button"
                          title={preset.title}
                          onClick={() => setFocalPoint({ x: preset.x, y: preset.y })}
                          className={cn(
                            'flex size-8 items-center justify-center rounded-md text-xs font-bold transition-all',
                            isSelected
                              ? 'bg-action text-on-action shadow-sm scale-105 ring-2 ring-action/30'
                              : 'text-ink-muted bg-page hover:text-ink hover:bg-surface-2 border border-transparent shadow-2xs'
                          )}
                        >
                          <Icon size={14} strokeWidth={isSelected ? 2.5 : 2} />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-center gap-1 text-[11px] font-mono font-semibold text-ink-2 bg-sunken py-1 px-2 rounded-lg border border-line-subtle">
                  <span>X: {focalPoint.x}%</span>
                  <span className="text-ink-muted">·</span>
                  <span>Y: {focalPoint.y}%</span>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : !compact ? (
        <div className="flex items-center gap-3.5 rounded-xl border border-dashed border-line bg-surface-1/40 p-4 text-xs text-ink-muted">
          <div className="flex size-9 items-center justify-center rounded-lg bg-surface-2 text-ink-muted shrink-0">
            <HiOutlinePhoto className="size-5 opacity-60" />
          </div>
          <span>
            {emptyHint}
          </span>
        </div>
      ) : null}

      {/* Hidden inputs para compatibilidade estrita com Server Actions e banco de dados */}
      <input
        type="hidden"
        name={`${name}Url`}
        value={mode === 'url' ? imageUrl.trim() : ''}
      />
      <input
        type="hidden"
        name="capaFocalPoint"
        value={`${focalPoint.x},${focalPoint.y}`}
      />
      <input
        type="hidden"
        name="capaFitMode"
        value={fitMode}
      />
      {remove && <input type="hidden" name="removerCapa" value="1" />}

      {currentUrl && !file && !imageUrl.trim() && !remove && (
        <label className="flex items-center gap-2 text-xs font-semibold text-danger-ink cursor-pointer self-start">
          <RadixCheckbox
            name="removerCapa"
            value="1"
            checked={remove}
            onCheckedChange={(checked) => setRemove(checked as boolean)}
            className="!text-danger-ink !border-danger-ink data-[state=checked]:!bg-danger-ink"
          />
          Remover a capa atual
        </label>
      )}
    </div>
  );
}

function write(input: HTMLInputElement | null, file: File | null): void {
  if (!input || typeof DataTransfer === 'undefined') return;
  try {
    const transfer = new DataTransfer();
    if (file) transfer.items.add(file);
    input.files = transfer.files;
  } catch {
    // Ambiente sem suporte completo a DataTransfer (ex.: jsdom)
  }
}
