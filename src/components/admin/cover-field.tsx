'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ImagePrepError, PREPARABLE_ACCEPT, prepareImage } from '@/lib/admin/image-prep';
import { formatBytes } from '@/components/admin/ui';
import { Checkbox as RadixCheckbox } from '@/components/ui/checkbox';
import { parseMediaFraming } from '@/lib/media/framing';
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

/**
 * Capa de grupo, coleção ou personalidade com seletor de ponto focal e enquadramento.
 */
export function CoverField({
  name,
  currentUrl,
  accept,
  maxBytes,
  initialFile = null,
}: {
  name: string;
  currentUrl: string | null;
  accept: string;
  maxBytes: number;
  /** Capa vinda de um rascunho restaurado. */
  initialFile?: File | null;
}) {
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
  const [focalPoint, setFocalPoint] = useState<{ x: number; y: number }>(initialFraming.focalPoint);
  const [fitMode, setFitMode] = useState<'cover' | 'contain'>(initialFraming.fitMode);
  const [showFocalPicker, setShowFocalPicker] = useState(false);

  useEffect(() => {
    setFocalPoint(initialFraming.focalPoint);
    setFitMode(initialFraming.fitMode);
  }, [initialFraming]);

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

  async function choose(incoming: File | null | undefined) {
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
      setImageUrl('');
      setNote(prepared.note);
      setRemove(false);
      setShowFocalPicker(true);
    } catch (failure) {
      write(inputRef.current, null);
      setFile(null);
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

  function handleCanvasClick(e: React.MouseEvent<HTMLDivElement>) {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;
    const x = Math.max(0, Math.min(100, Math.round((clickX / rect.width) * 100)));
    const y = Math.max(0, Math.min(100, Math.round((clickY / rect.height) * 100)));
    setFocalPoint({ x, y });
  }

  const showing =
    preview ??
    (imageUrl.trim() ? imageUrl.trim() : (remove ? null : initialFraming.cleanUrl || currentUrl));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-ink-2">Capa e Enquadramento</span>
          <div className="inline-flex rounded-lg bg-sunken p-0.5 border border-line-subtle text-xs">
            <button
              type="button"
              onClick={() => {
                setMode('upload');
                if (file) setRemove(false);
              }}
              className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                mode === 'upload'
                  ? 'bg-action text-on-action shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Upload de arquivo
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('url');
                if (imageUrl.trim()) setRemove(false);
              }}
              className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                mode === 'url'
                  ? 'bg-action text-on-action shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Link de imagem (URL)
            </button>
          </div>
        </div>

        {showing && (
          <button
            type="button"
            onClick={() => setShowFocalPicker(!showFocalPicker)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-link hover:underline"
          >
            <Crosshair size={14} />
            {showFocalPicker ? 'Ocultar ajuste de foco' : 'Ajustar área de visualização'}
          </button>
        )}
      </div>

      <div
        onDragOver={(event) => {
          if (mode === 'upload') {
            event.preventDefault();
            setDragging(true);
          }
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          if (mode === 'upload') {
            event.preventDefault();
            setDragging(false);
            void choose(event.dataTransfer.files?.[0]);
          }
        }}
        className={`flex flex-col sm:flex-row items-start sm:items-center gap-4 rounded-card border-2 border-dashed p-4 transition-colors ${
          dragging ? 'border-focus bg-brand-soft' : 'border-line bg-page'
        }`}
      >
        {/* Preview com o enquadramento e ponto focal em tempo real */}
        <div className="relative grid aspect-[4/3] w-full sm:w-36 shrink-0 place-items-center overflow-hidden rounded-sm border border-line-subtle bg-sunken">
          {showing ? (
            // eslint-disable-next-line @next/next/no-img-element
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
              className="size-full transition-all"
            />
          ) : (
            <span className="px-2 text-center text-[11px] leading-tight text-ink-muted">
              Sem capa — o sistema gera uma na marca do cliente
            </span>
          )}

          {busy && (
            <span className="absolute inset-0 grid place-items-center bg-page/80 text-[11px] font-semibold text-ink-2">
              Preparando…
            </span>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          {mode === 'upload' ? (
            <>
              <p className="text-sm font-semibold text-ink">
                Arraste a imagem ou{' '}
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="text-link underline underline-offset-4 hover:opacity-80"
                >
                  escolha do computador
                </button>
              </p>

              <input
                ref={inputRef}
                type="file"
                name={name}
                accept={`${accept},${PREPARABLE_ACCEPT}`}
                onChange={(event) => void choose(event.target.files?.[0])}
                className="sr-only"
              />

              {file ? (
                <div className="flex flex-col gap-1.5 rounded-sm border border-line-subtle bg-sunken/40 p-2.5">
                  <span className="break-all text-xs font-medium text-ink-2" title={file.name}>
                    {file.name}
                  </span>
                  <div className="flex items-center gap-3 text-xs text-ink-muted">
                    <span className="tabular-nums font-mono text-[11px]">{formatBytes(file.size)}</span>
                    <button
                      type="button"
                      onClick={() => {
                        write(inputRef.current, null);
                        setFile(null);
                        setNote(null);
                      }}
                      className="font-semibold text-danger-ink hover:underline"
                    >
                      Descartar
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-ink-muted">
                  JPEG, PNG, WebP ou HEIC · até {Math.round(maxBytes / 1024 / 1024)} MB. Enviar uma nova
                  substitui a atual.
                </p>
              )}
            </>
          ) : (
            <div className="flex flex-col gap-2">
              <label htmlFor="cover-url-input" className="text-sm font-semibold text-ink">
                Endereço da imagem na internet (URL)
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="cover-url-input"
                  type="url"
                  value={imageUrl}
                  placeholder="https://exemplo.com/imagem-de-capa.jpg"
                  onChange={(e) => {
                    const val = e.target.value;
                    setImageUrl(val);
                    setError(null);
                    setRemove(false);
                    if (val.trim()) {
                      setShowFocalPicker(true);
                    }
                  }}
                  className="flex-1 rounded-md border border-line bg-surface px-3 py-1.5 text-xs text-ink placeholder:text-ink-muted focus:border-focus focus:outline-none"
                />
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setImageUrl('');
                      setError(null);
                    }}
                    className="shrink-0 text-xs font-semibold text-danger-ink hover:underline"
                  >
                    Limpar
                  </button>
                )}
              </div>
              <p className="text-xs text-ink-muted">
                Insira o link direto de uma imagem (HTTPS). A imagem será usada como capa e exibida nos cartões.
              </p>
            </div>
          )}

          {/* Hidden inputs para persistir capaUrl e diretivas de enquadramento */}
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

          {note && <p className="text-xs font-medium text-ink-2">{note}</p>}
          {error && (
            <p role="alert" className="text-xs font-semibold text-danger-ink">
              {error}
            </p>
          )}

          {currentUrl && !file && !imageUrl.trim() && (
            <label className="flex items-center gap-2 text-xs font-semibold text-danger-ink">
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
      </div>

      {/* Painel Interativo de Ponto Focal e Enquadramento */}
      {showing && (showFocalPicker || file) && (
        <div className="flex flex-col gap-4 rounded-card border border-line-subtle bg-raised p-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line-subtle pb-3">
            <div>
              <h4 className="text-xs font-bold text-ink uppercase tracking-wider">
                Área de Foco e Enquadramento
              </h4>
              <p className="text-[11px] text-ink-muted">
                Clique na imagem abaixo para definir o detalhe principal que nunca será cortado.
              </p>
            </div>

            {/* Segmented Control Moderno e Espaçoso */}
            <div className="inline-flex items-center shrink-0 rounded-xl bg-sunken p-1 border border-line-subtle">
              <button
                type="button"
                onClick={() => setFitMode('cover')}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  fitMode === 'cover'
                    ? 'bg-action text-on-action shadow-sm'
                    : 'text-ink-muted hover:text-ink hover:bg-page/50'
                }`}
              >
                <Maximize2 size={13} strokeWidth={2.2} />
                <span>Preencher (Cover)</span>
              </button>
              <button
                type="button"
                onClick={() => setFitMode('contain')}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  fitMode === 'contain'
                    ? 'bg-action text-on-action shadow-sm'
                    : 'text-ink-muted hover:text-ink hover:bg-page/50'
                }`}
              >
                <Minimize2 size={13} strokeWidth={2.2} />
                <span>Conter Inteira</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-4 items-center">
            {/* Canvas interativo com mira de ponto focal */}
            <div
              ref={canvasRef}
              onClick={handleCanvasClick}
              className="group relative h-52 w-full cursor-crosshair overflow-hidden rounded-lg border border-line bg-sunken/80 select-none shadow-inner"
              title="Clique em qualquer lugar da imagem para reposicionar o ponto focal"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={showing}
                alt=""
                className="size-full object-contain pointer-events-none"
              />

              {/* Mira / Crosshair indicador de ponto focal */}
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
            </div>

            {/* Presets Rápidos 3x3 Modernizados */}
            <div className="flex flex-col items-center gap-2 shrink-0 bg-page/60 p-2.5 rounded-xl border border-line-subtle">
              <span className="text-[10px] font-bold text-ink-muted uppercase tracking-wider">
                Posições Rápidas
              </span>
              <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-line bg-sunken/60 p-1.5">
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
                      className={`flex size-9 items-center justify-center rounded-md text-xs font-bold transition-all ${
                        isSelected
                          ? 'bg-action text-on-action shadow-md scale-105 ring-2 ring-action/30'
                          : 'text-ink-muted bg-page hover:text-ink hover:bg-surface-2-hover hover:border-line border border-transparent shadow-2xs'
                      }`}
                    >
                      <Icon size={16} strokeWidth={isSelected ? 2.5 : 2} />
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-1 text-[11px] font-mono font-semibold text-ink-2 bg-sunken px-2.5 py-0.5 rounded-pill border border-line-subtle">
                <span>X: {focalPoint.x}%</span>
                <span className="text-ink-muted">·</span>
                <span>Y: {focalPoint.y}%</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function write(input: HTMLInputElement | null, file: File | null) {
  if (!input) return;
  const transfer = new DataTransfer();
  if (file) transfer.items.add(file);
  input.files = transfer.files;
}

