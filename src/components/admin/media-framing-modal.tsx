'use client';

import { useState, useRef, useEffect } from 'react';
import { useBodyScrollLock } from '@/hooks/use-body-scroll-lock';
import {
  HiCheck as Check,
  HiXMark as X,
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
  LuMaximize2 as Maximize2,
  LuMinimize2 as Minimize2,
  LuCrosshair as Crosshair,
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

const DEFAULT_FOCAL_POINT = { x: 50, y: 50 };

export interface MediaFramingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (focalPoint: { x: number; y: number }, fitMode: 'cover' | 'contain') => void;
  imageUrl: string;
  fileName: string;
  initialFocalPoint?: { x: number; y: number };
  initialFitMode?: 'cover' | 'contain';
}

export function MediaFramingModal({
  isOpen,
  onClose,
  onSave,
  imageUrl,
  fileName,
  initialFocalPoint = DEFAULT_FOCAL_POINT,
  initialFitMode = 'cover',
}: MediaFramingModalProps) {
  useBodyScrollLock(isOpen);

  const canvasRef = useRef<HTMLDivElement>(null);
  const [focalPoint, setFocalPoint] = useState<{ x: number; y: number }>(initialFocalPoint);
  const [fitMode, setFitMode] = useState<'cover' | 'contain'>(initialFitMode);

  const initX = initialFocalPoint.x;
  const initY = initialFocalPoint.y;

  const [prevSyncKey, setPrevSyncKey] = useState<string | null>(null);
  const syncKey = isOpen ? `${initX}:${initY}:${initialFitMode}` : null;
  if (syncKey !== null && syncKey !== prevSyncKey) {
    setPrevSyncKey(syncKey);
    setFocalPoint({ x: initX, y: initY });
    setFitMode(initialFitMode);
  } else if (syncKey === null && prevSyncKey !== null) {
    setPrevSyncKey(null);
  }

  if (!isOpen) return null;

  function handleCanvasClick(e: React.MouseEvent<HTMLDivElement>) {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;
    const x = Math.max(0, Math.min(100, Math.round((clickX / rect.width) * 100)));
    const y = Math.max(0, Math.min(100, Math.round((clickY / rect.height) * 100)));
    setFocalPoint({ x, y });
  }

  function handleSave() {
    onSave(focalPoint, fitMode);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative flex flex-col max-h-[92vh] w-full max-w-4xl overflow-hidden rounded-2xl bg-raised border border-line shadow-overlay animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho do Modal */}
        <div className="flex items-center justify-between border-b border-line-subtle px-6 py-4 bg-sunken/40">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-action/10 text-action">
              <Crosshair size={18} />
            </div>
            <div>
              <h3 className="text-base font-bold text-ink">Ajustar Área de Exibição</h3>
              <p className="text-xs text-ink-muted truncate max-w-md">{fileName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-ink-muted hover:bg-surface-2-hover hover:text-ink transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Conteúdo Principal */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">
          {/* Instruções e Modo de Ajuste */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-page p-4 rounded-xl border border-line-subtle">
            <div>
              <h4 className="text-xs font-bold text-ink uppercase tracking-wider">
                Definir Ponto Focal
              </h4>
              <p className="text-xs text-ink-muted mt-0.5">
                Clique na imagem abaixo no detalhe principal que deve ficar sempre em destaque nos cortes.
              </p>
            </div>

            {/* Segmented Control Cover vs Contain */}
            <div className="inline-flex items-center shrink-0 rounded-xl bg-sunken p-1 border border-line-subtle">
              <button
                type="button"
                onClick={() => setFitMode('cover')}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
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
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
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

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_260px] gap-6 items-start">
            {/* Canvas Interativo */}
            <div className="flex flex-col gap-2">
              <div
                ref={canvasRef}
                onClick={handleCanvasClick}
                className="group relative h-[340px] w-full cursor-crosshair overflow-hidden rounded-xl border-2 border-line bg-sunken/80 select-none shadow-inner flex items-center justify-center"
                title="Clique em qualquer lugar da imagem para reposicionar o ponto focal"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageUrl}
                  alt={fileName}
                  className="max-h-full max-w-full object-contain pointer-events-none"
                />

                {/* Mira / Crosshair indicador */}
                <div
                  style={{
                    left: `${focalPoint.x}%`,
                    top: `${focalPoint.y}%`,
                  }}
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center transition-all duration-75"
                >
                  <span className="absolute size-10 rounded-full border-2 border-white bg-action/40 shadow-lg animate-pulse ring-2 ring-black/20" />
                  <span className="size-3 rounded-full bg-white shadow-sm ring-1 ring-black/40" />
                </div>
              </div>
              <div className="flex items-center justify-between text-xs text-ink-muted px-1">
                <span>Clique e ajuste o ponto</span>
                <span className="font-mono font-semibold text-ink-2 bg-sunken px-2.5 py-0.5 rounded-pill border border-line-subtle">
                  X: {focalPoint.x}% · Y: {focalPoint.y}%
                </span>
              </div>
            </div>

            {/* Painel Lateral com Posições Rápidas e Prévia do Card */}
            <div className="flex flex-col gap-4">
              {/* Presets Rápidos 3x3 */}
              <div className="flex flex-col gap-2 bg-page p-3.5 rounded-xl border border-line-subtle">
                <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wider">
                  Posições Rápidas
                </span>
                <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-line bg-sunken/60 p-1.5">
                  {PRESETS.map((preset, idx) => {
                    const Icon = preset.icon;
                    const isSelected =
                      Math.abs(focalPoint.x - preset.x) <= 5 &&
                      Math.abs(focalPoint.y - preset.y) <= 5;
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
              </div>

              {/* Prévia de Exibição no Card 4:3 */}
              <div className="flex flex-col gap-1.5 bg-page p-3.5 rounded-xl border border-line-subtle">
                <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wider">
                  Prévia no Cartão (4:3)
                </span>
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-line bg-sunken shadow-xs">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageUrl}
                    alt="Prévia"
                    style={{
                      objectPosition: `${focalPoint.x}% ${focalPoint.y}%`,
                      objectFit: fitMode,
                    }}
                    className="size-full transition-all"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Rodapé de Ações */}
        <div className="flex items-center justify-end gap-3 border-t border-line-subtle px-6 py-4 bg-sunken/40">
          <button
            type="button"
            onClick={onClose}
            className="rounded-pill border border-line px-5 py-2 text-xs font-semibold text-ink-2 hover:bg-surface-2-hover transition-colors"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="rounded-pill bg-action px-5 py-2 text-xs font-semibold text-on-action hover:bg-action-hover transition-colors flex items-center gap-1.5 shadow-sm"
          >
            <Check size={14} />
            Confirmar Enquadramento
          </button>
        </div>
      </div>
    </div>
  );
}
