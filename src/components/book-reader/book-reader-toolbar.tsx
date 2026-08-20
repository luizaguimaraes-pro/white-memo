'use client';

import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Maximize2,
  Minimize2,
  BookOpen,
  ZoomIn,
  ZoomOut,
  LayoutGrid,
  Share2,
} from 'lucide-react';

export interface BookReaderToolbarProps {
  currentPage: number; // 0-based
  totalPages: number; // total real
  loadedPages?: number; // quantas páginas estão renderizadas até agora
  isFullscreen: boolean;
  isGridOpen: boolean;
  zoom: number;
  minZoom?: number;
  maxZoom?: number;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (page: number) => void;
  onToggleFullscreen: () => void;
  onToggleGrid: () => void;
  isShareOpen?: boolean;
  onToggleShare?: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  downloadUrl?: string | null;
  title?: string;
}

export function BookReaderToolbar({
  currentPage,
  totalPages,
  loadedPages = totalPages,
  isFullscreen,
  isGridOpen,
  zoom,
  minZoom = 0.5,
  maxZoom = 1.6,
  onPrev,
  onNext,
  onSeek,
  onToggleFullscreen,
  onToggleGrid,
  isShareOpen = false,
  onToggleShare,
  onZoomIn,
  onZoomOut,
  downloadUrl,
  title,
}: BookReaderToolbarProps) {
  const displayPage = currentPage + 1;
  const knownTotal = totalPages > 0 ? totalPages : loadedPages;
  const progressPercent =
    knownTotal > 1 ? (currentPage / (knownTotal - 1)) * 100 : 0;

  return (
    <div className="flex w-full items-center gap-1.5 overflow-hidden border-t border-line bg-gradient-to-r from-action/90 via-action to-action/90 px-2 py-1.5 text-on-action shadow-lg sm:gap-3 sm:px-4 sm:py-2">
      {/* Book title — hidden on mobile */}
      <div className="hidden min-w-0 flex-1 items-center gap-2 lg:flex">
        <BookOpen
          size={18}
          className="shrink-0 text-white/60"
          strokeWidth={1.5}
        />
        {title && (
          <span className="max-w-[200px] truncate text-xs font-medium text-white/90">
            {title}
          </span>
        )}
      </div>

      {/* Navigation */}
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onPrev}
          disabled={currentPage === 0}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/20 transition-all hover:bg-white/20 hover:text-white disabled:cursor-not-allowed disabled:opacity-30 sm:h-9 sm:w-9"
          title="Página anterior"
          aria-label="Página anterior"
        >
          <ChevronLeft size={20} strokeWidth={2.5} />
        </button>

        {/* Counter */}
        <div
          className="flex min-w-[68px] items-center justify-center gap-1 rounded-full bg-black/25 px-3 py-1.5 text-xs font-bold tracking-widest text-white tabular-nums sm:min-w-[80px] sm:px-4"
          aria-label={`Página ${displayPage} de ${totalPages > 0 ? totalPages : 'carregando'}`}
        >
          <span>{displayPage}</span>
          <span className="text-white/40">/</span>
          <span>
            {totalPages > 0 ? (
              totalPages
            ) : (
              <span className="animate-pulse opacity-60">…</span>
            )}
          </span>
        </div>

        <button
          type="button"
          onClick={onNext}
          disabled={currentPage >= knownTotal - 1}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/20 transition-all hover:bg-white/20 hover:text-white disabled:cursor-not-allowed disabled:opacity-30 sm:h-9 sm:w-9"
          title="Próxima página"
          aria-label="Próxima página"
        >
          <ChevronRight size={20} strokeWidth={2.5} />
        </button>
      </div>

      {/* Progress slider */}
      <div className="relative hidden flex-1 items-center gap-2 sm:flex">
        <input
          type="range"
          min={0}
          max={Math.max(knownTotal - 1, 1)}
          value={currentPage}
          onChange={(e) => onSeek(Number(e.target.value))}
          disabled={loadedPages < 2}
          className="w-full cursor-pointer appearance-none rounded-full bg-white/30 h-1.5 accent-white disabled:opacity-40"
          style={{
            background: `linear-gradient(to right, rgba(255,255,255,0.95) ${progressPercent}%, rgba(255,255,255,0.25) ${progressPercent}%)`,
          }}
          title="Navegar pelas páginas"
        />
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-1 sm:gap-1.5">
        {/* Zoom out */}
        <button
          type="button"
          onClick={onZoomOut}
          disabled={zoom <= minZoom}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/20 transition-all hover:bg-white hover:text-action disabled:cursor-not-allowed disabled:opacity-30 sm:h-9 sm:w-9"
          title="Reduzir zoom"
          aria-label="Reduzir tamanho da página"
        >
          <ZoomOut size={18} strokeWidth={2} />
        </button>

        {/* Zoom level */}
        <span
          className="hidden min-w-[44px] text-center text-xs font-bold text-white sm:inline"
          aria-label={`Zoom atual: ${Math.round(zoom * 100)}%`}
        >
          {Math.round(zoom * 100)}%
        </span>

        {/* Zoom in */}
        <button
          type="button"
          onClick={onZoomIn}
          disabled={zoom >= maxZoom}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/20 transition-all hover:bg-white hover:text-action disabled:cursor-not-allowed disabled:opacity-30 sm:h-9 sm:w-9"
          title="Aumentar zoom"
          aria-label="Aumentar tamanho da página"
        >
          <ZoomIn size={18} strokeWidth={2} />
        </button>

        {/* Separator */}
        <div className="mx-0.5 hidden h-6 w-px bg-white/20 sm:mx-1.5 sm:block sm:h-7" />

        {/* Grid view */}
        <button
          type="button"
          onClick={onToggleGrid}
          className={`flex h-8 w-8 items-center justify-center rounded-full ring-1 ring-white/20 transition-all sm:h-9 sm:w-9 ${
            isGridOpen
              ? 'bg-white text-action'
              : 'bg-white/10 text-white hover:bg-white hover:text-action'
          }`}
          title={isGridOpen ? 'Fechar grade' : 'Ver todas as páginas'}
          aria-label={
            isGridOpen
              ? 'Sair da visão de grade de páginas'
              : 'Abrir visão de grade para selecionar uma página'
          }
        >
          <LayoutGrid size={18} strokeWidth={2} />
        </button>

        {/* Share Button */}
        {onToggleShare && (
          <button
            type="button"
            onClick={onToggleShare}
            className={`flex h-8 w-8 items-center justify-center rounded-full ring-1 ring-white/20 transition-all sm:h-9 sm:w-9 ${
              isShareOpen
                ? 'bg-white text-action'
                : 'bg-white/10 text-white hover:bg-white hover:text-action'
            }`}
            title="Compartilhar"
            aria-label="Abrir opções de compartilhamento"
          >
            <Share2 size={18} strokeWidth={2} />
          </button>
        )}

        {/* Download */}
        {downloadUrl && (
          <a
            href={downloadUrl}
            download
            target="_blank"
            rel="noopener noreferrer"
            className="hidden h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/20 transition-all hover:bg-white hover:text-action sm:flex sm:h-9 sm:w-9"
            title="Baixar documento"
            aria-label="Baixar arquivo de documento original em formato PDF"
          >
            <Download size={18} strokeWidth={2} />
          </a>
        )}

        {/* Fullscreen */}
        <button
          type="button"
          onClick={onToggleFullscreen}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/20 transition-all hover:bg-white hover:text-action sm:h-9 sm:w-9"
          title={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
          aria-label={
            isFullscreen
              ? 'Sair do modo de tela cheia'
              : 'Entrar no modo de tela ampliada'
          }
        >
          {isFullscreen ? (
            <Minimize2 size={18} strokeWidth={2} />
          ) : (
            <Maximize2 size={18} strokeWidth={2} />
          )}
        </button>
      </div>
    </div>
  );
}
