'use client';

import React from 'react';
import {
  LuBookOpen as BookOpen,
  LuFileText as FileText,
  LuMaximize as Maximize,
  LuMinimize as Minimize,
  LuZoomIn as ZoomIn,
  LuZoomOut as ZoomOut,
  LuLayoutGrid as LayoutGrid,
  LuChevronLeft as ChevronLeft,
  LuChevronRight as ChevronRight,
  LuDownload as Download,
  LuShare2 as Share2,
} from 'react-icons/lu';
import { BookLayoutMode } from './types';

export interface BookReaderToolbarProps {
  currentPage: number; // 0-based
  totalPages: number; // total real
  loadedPages?: number; // quantas páginas estão renderizadas até agora
  isFullscreen: boolean;
  isGridOpen: boolean;
  zoom: number;
  minZoom?: number;
  maxZoom?: number;
  layoutMode?: BookLayoutMode;
  onToggleLayoutMode?: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (page: number) => void;
  onToggleFullscreen: () => void;
  onToggleGrid: () => void;
  isShareOpen?: boolean;
  onToggleShare?: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom?: () => void;
  downloadUrl?: string | null;
  title?: string;
  pageLabel?: string;
}

export function BookReaderToolbar({
  currentPage,
  totalPages,
  loadedPages = totalPages,
  isFullscreen,
  isGridOpen,
  zoom,
  minZoom = 0.5,
  maxZoom = 2.0,
  layoutMode = BookLayoutMode.SINGLE,
  onToggleLayoutMode,
  onPrev,
  onNext,
  onSeek,
  onToggleFullscreen,
  onToggleGrid,
  isShareOpen = false,
  onToggleShare,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  downloadUrl,
  title,
  pageLabel,
}: BookReaderToolbarProps): React.JSX.Element {
  const displayPage = currentPage + 1;
  const knownTotal = totalPages > 0 ? totalPages : loadedPages;
  const progressPercent =
    knownTotal > 1 ? (currentPage / (knownTotal - 1)) * 100 : 0;

  return (
    <div className="book-reader-toolbar flex w-full flex-wrap sm:flex-nowrap items-center justify-between gap-1.5 border-t border-white/10 px-2 py-2 text-white shadow-lg sm:gap-3 sm:px-4">
      {/* Book title — hidden on mobile */}
      <div className="hidden min-w-0 flex-1 items-center gap-2 lg:flex">
        {layoutMode === BookLayoutMode.SINGLE ? (
          <FileText
            size={18}
            className="shrink-0 text-white/70"
            strokeWidth={1.5}
          />
        ) : (
          <BookOpen
            size={18}
            className="shrink-0 text-white/70"
            strokeWidth={1.5}
          />
        )}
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

        {/* Counter (Issuu-style e.g. 4-5 / 302) */}
        <div
          className="flex min-w-[76px] items-center justify-center gap-1 rounded-full bg-black/25 px-3 py-1.5 text-xs font-bold tracking-wider text-white tabular-nums sm:min-w-[90px] sm:px-4"
          aria-label={pageLabel || `Página ${displayPage} de ${totalPages > 0 ? totalPages : 'carregando'}`}
        >
          {pageLabel ? (
            <span>{pageLabel}</span>
          ) : (
            <>
              <span>{displayPage}</span>
              <span className="text-white/40">/</span>
              <span>
                {totalPages > 0 ? (
                  totalPages
                ) : (
                  <span className="animate-pulse opacity-60">…</span>
                )}
              </span>
            </>
          )}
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
      <div className="flex flex-wrap items-center justify-end gap-1 sm:gap-1.5">
        {/* Layout Mode Toggle (Página Única vs Página Dupla) */}
        {onToggleLayoutMode && (
          <button
            type="button"
            onClick={onToggleLayoutMode}
            className="flex h-8 items-center gap-1.5 rounded-full bg-white/10 px-2.5 text-white ring-1 ring-white/20 transition-all hover:bg-white hover:text-action sm:h-9 sm:px-3"
            title={
              layoutMode === BookLayoutMode.SINGLE
                ? 'Mudar para Página Dupla (Modo Livro)'
                : 'Mudar para Página Única (Ajustar ao Documento)'
            }
            aria-label={
              layoutMode === BookLayoutMode.SINGLE
                ? 'Alternar para visualização de página dupla'
                : 'Alternar para visualização de página única'
            }
          >
            {layoutMode === BookLayoutMode.SINGLE ? (
              <>
                <BookOpen size={16} strokeWidth={2} />
                <span className="hidden text-xs font-semibold md:inline">2 Págs</span>
              </>
            ) : (
              <>
                <FileText size={16} strokeWidth={2} />
                <span className="hidden text-xs font-semibold md:inline">1 Pág</span>
              </>
            )}
          </button>
        )}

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

        {/* Zoom level / Reset */}
        <button
          type="button"
          onClick={onResetZoom}
          title="Clique para redefinir zoom para 100%"
          className="hidden min-w-[44px] rounded-full px-1.5 py-0.5 text-center text-xs font-bold text-white transition hover:bg-white/20 sm:inline"
          aria-label={`Zoom atual: ${Math.round(zoom * 100)}%. Clique para resetar.`}
        >
          {Math.round(zoom * 100)}%
        </button>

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

        {/* Separator & Grid view */}
        {knownTotal > 1 && (
          <>
            <div className="mx-0.5 hidden h-6 w-px bg-white/20 sm:mx-1 sm:block sm:h-7" />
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
          </>
        )}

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
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/20 transition-all hover:bg-white hover:text-action sm:h-9 sm:w-9"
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
            <Minimize size={18} strokeWidth={2} />
          ) : (
            <Maximize size={18} strokeWidth={2} />
          )}
        </button>
      </div>
    </div>
  );
}
