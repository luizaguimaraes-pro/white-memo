/* eslint-disable @next/next/no-img-element */
'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  X,
  ExternalLink,
  BookOpen,
  Layers,
} from 'lucide-react';
import { isImageMedia } from '@/lib/acervo';
import { useBodyScrollLock } from '@/hooks/use-body-scroll-lock';
import { MediaPlaceholder } from '@/components/admin/media-placeholder';
import { BookReader } from '@/components/book-reader/book-reader';
import { VideoPlayer } from '@/components/ui/video-player';
import { MediaType } from '@/generated/prisma';

export interface MediaFileItem {
  id: string;
  url: string;
  thumbnailUrl?: string | null;
  mimeType?: string | null;
  fileName?: string | null;
  caption?: string | null;
  credit?: string | null;
}

export interface MediaViewerProps {
  files: MediaFileItem[];
  itemTitle: string;
  mediaType?: MediaType;
  rights?: string | null;
}

function CarouselThumbnail({
  file,
  index,
  isSelected,
  onClick,
}: {
  file: MediaFileItem;
  index: number;
  isSelected: boolean;
  onClick: () => void;
}) {
  const [imgError, setImgError] = useState(false);

  const isThumbVideo = !!(
    file.mimeType?.startsWith('video/') ||
    /\.(mp4|webm|mov|avi|mkv|m4v|mpg|mpeg|ogv)$/i.test(file.fileName || file.url || '')
  );
  const isThumbPdf = !!(
    file.mimeType?.includes('pdf') ||
    file.fileName?.toLowerCase().endsWith('.pdf') ||
    file.url?.toLowerCase().endsWith('.pdf')
  );
  const isThumbAudio = !!(
    file.mimeType?.startsWith('audio/') ||
    /\.(mp3|wav|ogg|aac|flac|m4a)$/i.test(file.fileName || file.url || '')
  );
  const isThumbImage = isImageMedia(file.mimeType, file.fileName || file.url);

  // Apenas usa file.url como fallback visual se for de fato uma imagem reconhecida
  const imageSrc = file.thumbnailUrl || (isThumbImage ? file.url : null);
  const showPlaceholder = !imageSrc || imgError;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Ver arquivo ${index + 1}`}
      className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-md border transition-all ${
        isSelected
          ? 'border-action ring-2 ring-action ring-offset-1'
          : 'border-line opacity-60 hover:opacity-100 hover:border-ink-muted'
      }`}
    >
      {showPlaceholder ? (
        <MediaPlaceholder
          kind={isThumbVideo ? 'VIDEO' : isThumbPdf ? 'DOCUMENTO' : isThumbAudio ? 'AUDIO' : 'IMAGEM'}
          label={isThumbVideo ? 'VID' : isThumbPdf ? 'PDF' : isThumbAudio ? 'AUD' : undefined}
          className="h-full w-full"
        />
      ) : (
        <>
          <img
            src={imageSrc}
            alt=""
            onError={() => setImgError(true)}
            className="h-full w-full object-cover"
          />
          {isThumbVideo && (
            <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 py-0.2 text-[8px] font-bold uppercase text-white shadow-xs backdrop-blur-xs">
              VID
            </span>
          )}
        </>
      )}
    </button>
  );
}

export function MediaViewer({ files, itemTitle, mediaType }: MediaViewerProps) {
  const isBookType = mediaType === MediaType.LIVRO;
  const isDocumentType = mediaType === MediaType.DOCUMENTO;

  // Se o item for explicitamente do tipo LIVRO, inicia em modo livro; caso contrário, padrão
  const [viewMode, setViewMode] = useState<'standard' | 'book'>(isBookType ? 'book' : 'standard');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Bloqueia o scroll da página de fundo quando o visualizador de tela cheia estiver ativo
  useBodyScrollLock(isFullscreen);

  const activeFile = files[currentIndex] || files[0];
  const hasMultiple = files.length > 1;

  const cleanUrl = activeFile?.url ? activeFile.url.split('?')[0] : '';
  const isPdf = !!(
    activeFile?.mimeType?.includes('pdf') ||
    activeFile?.fileName?.toLowerCase().endsWith('.pdf') ||
    activeFile?.url?.toLowerCase().split(/[?#]/)[0].endsWith('.pdf')
  );

  const pdfFile = files.find(
    (f) =>
      f.mimeType?.includes('pdf') ||
      f.fileName?.toLowerCase().endsWith('.pdf') ||
      f.url?.toLowerCase().split(/[?#]/)[0].endsWith('.pdf')
  );

  const activePdfUrl = isPdf
    ? cleanUrl
    : pdfFile
    ? pdfFile.url.split('?')[0]
    : (isBookType || isDocumentType) && !isImageMedia(activeFile?.mimeType, activeFile?.fileName || activeFile?.url)
    ? cleanUrl
    : undefined;

  const canShowBookMode = isBookType || isDocumentType || !!activePdfUrl || hasMultiple;

  // Prepara páginas formatadas para o BookReader caso seja um conjunto de imagens
  const imagePages = useMemo(() => {
    if (activePdfUrl) return []; // Se for PDF, BookReader carrega pelo pdfUrl
    return files.map((f, idx) => ({
      pageNumber: idx + 1,
      dataUrl: f.url,
      thumbUrl: f.thumbnailUrl || f.url,
      width: 1000,
      height: 1414,
    }));
  }, [files, activePdfUrl]);

  const next = useCallback(() => {
    if (!hasMultiple) return;
    setCurrentIndex((prev) => (prev + 1) % files.length);
  }, [files.length, hasMultiple]);

  const prev = useCallback(() => {
    if (!hasMultiple) return;
    setCurrentIndex((prev) => (prev - 1 + files.length) % files.length);
  }, [files.length, hasMultiple]);

  // Navegação via setas do teclado (Esquerda / Direita) e Esc para fechar o fullscreen
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (viewMode === 'book') return; // BookReader já trata teclado
      if (e.key === 'ArrowRight') {
        next();
      } else if (e.key === 'ArrowLeft') {
        prev();
      } else if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [next, prev, isFullscreen, viewMode]);

  const isImage = isImageMedia(activeFile?.mimeType, activeFile?.fileName || activeFile?.url);
  const isVideo = !!(activeFile?.mimeType?.startsWith('video/') || /\.(mp4|webm|mov|avi|mkv|m4v|mpg|mpeg|ogv)$/i.test(activeFile?.fileName || activeFile?.url || ''));

  if (!files || files.length === 0) {
    return (
      <figure className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-card border border-line-subtle bg-sunken">
        <MediaPlaceholder kind={mediaType || 'DOCUMENTO'} className="h-full w-full" />
      </figure>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Barra de Seleção de Modo (Livro vs Padrão) quando aplicável */}
      {canShowBookMode && (
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="inline-flex rounded-pill border border-line bg-sunken p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setViewMode('standard')}
              className={`flex items-center gap-1.5 rounded-pill px-3 py-1 text-xs font-semibold transition-all ${
                viewMode === 'standard'
                  ? 'bg-page text-ink shadow-xs border border-line/60'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Layers size={13} />
              <span>Padrão (Scroll)</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('book')}
              className={`flex items-center gap-1.5 rounded-pill px-3 py-1 text-xs font-semibold transition-all ${
                viewMode === 'book'
                  ? 'bg-action text-on-action shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <BookOpen size={13} />
              <span>Modo Livro (Flipbook)</span>
            </button>
          </div>

          {activePdfUrl && (
            <a
              href={activePdfUrl}
              target="_blank"
              rel="noreferrer"
              title="Abrir arquivo PDF original em nova aba"
              className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-action transition-colors"
            >
              <ExternalLink size={12} />
              <span>PDF Original</span>
            </a>
          )}
        </div>
      )}

      {/* Renderização condicional: Modo Livro vs Visualizador Padrão */}
      {viewMode === 'book' ? (
        <BookReader
          key={activePdfUrl || 'images'}
          pdfUrl={activePdfUrl}
          initialPages={imagePages}
          title={itemTitle}
          downloadUrl={activePdfUrl || cleanUrl}
        />
      ) : activePdfUrl ? (
        <div className="relative min-h-[580px] h-[780px] max-h-[85vh] w-full flex flex-col overflow-hidden rounded-card border border-line-subtle bg-sunken shadow-sm">
          <iframe
            src={`${activePdfUrl}#toolbar=1&navpanes=0&page=1&view=FitH`}
            title={itemTitle}
            className="h-full w-full border-0 bg-sunken"
          />
        </div>
      ) : (
        <>
          {/* Visualizador Principal Clássico para Imagens ou outros arquivos */}
          <figure className="group relative overflow-hidden rounded-card border border-line-subtle bg-sunken">
            <div className="relative flex min-h-[350px] w-full items-center justify-center bg-black/5">
              {isImage ? (
                <>
                  <img
                    src={activeFile.url}
                    alt={activeFile.caption ? '' : itemTitle}
                    className="max-h-[600px] w-full object-contain"
                  />
                  {hasMultiple && (
                    <span className="absolute top-3 left-3 z-10 rounded-pill bg-black/60 px-2.5 py-1 text-2xs font-bold text-white shadow-xs backdrop-blur-xs">
                      {currentIndex + 1} / {files.length}
                    </span>
                  )}
                </>
              ) : isVideo ? (
                <div className="relative w-full aspect-video bg-black rounded-sm overflow-hidden">
                  <VideoPlayer
                    key={activeFile.url}
                    src={cleanUrl}
                    mimeType={activeFile.mimeType ?? 'video/mp4'}
                    poster={activeFile.thumbnailUrl ?? undefined}
                    title={activeFile.caption || itemTitle}
                    className="w-full h-full"
                  />
                  {hasMultiple && (
                    <span className="pointer-events-none absolute top-3 left-3 z-30 rounded-pill bg-black/60 px-2.5 py-1 text-2xs font-bold text-white shadow-xs backdrop-blur-xs">
                      {currentIndex + 1} / {files.length}
                    </span>
                  )}
                </div>
              ) : (
                <div className="h-[350px] w-full flex flex-col items-center justify-center p-6 text-center">
                  <MediaPlaceholder
                    kind={mediaType || 'DOCUMENTO'}
                    label={(activeFile.fileName?.split('.').pop() ?? 'DOC').toUpperCase()}
                    className="h-48 w-full"
                  />
                  <a
                    href={cleanUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-action px-4 py-2 text-xs font-semibold text-on-action shadow-xs hover:bg-action-hover transition-colors"
                  >
                    <ExternalLink size={14} />
                    <span>Visualizar / Baixar documento</span>
                  </a>
                </div>
              )}

              {/* Botão de Ampliar / Tela Cheia (apenas para imagens) */}
              {isImage && (
                <button
                  type="button"
                  onClick={() => setIsFullscreen(true)}
                  title="Ver em tela cheia"
                  className="absolute top-3 right-3 z-10 flex size-9 items-center justify-center rounded-pill bg-raised/90 text-ink shadow-md opacity-80 backdrop-blur-sm transition-all hover:opacity-100 hover:scale-105"
                >
                  <Maximize2 size={16} />
                </button>
              )}

              {/* Setas de Navegação (Anterior / Próxima) */}
              {hasMultiple && (
                <>
                  <button
                    type="button"
                    onClick={prev}
                    aria-label="Imagem anterior"
                    className="absolute left-3 top-1/2 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-pill bg-raised/90 text-ink shadow-md backdrop-blur-sm transition-all hover:scale-110 hover:bg-action hover:text-on-action"
                  >
                    <ChevronLeft size={22} />
                  </button>

                  <button
                    type="button"
                    onClick={next}
                    aria-label="Próxima imagem"
                    className="absolute right-3 top-1/2 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-pill bg-raised/90 text-ink shadow-md backdrop-blur-sm transition-all hover:scale-110 hover:bg-action hover:text-on-action"
                  >
                    <ChevronRight size={22} />
                  </button>
                </>
              )}
            </div>

            {/* Legenda e Créditos */}
            {(activeFile.caption || activeFile.credit) && (
              <figcaption className="border-t border-line-subtle bg-surface px-4 py-2 text-xs text-ink-muted">
                {activeFile.caption && (
                  <p className="text-ink font-medium">{activeFile.caption}</p>
                )}
                {activeFile.credit && (
                  <p className="text-2xs opacity-80 mt-0.5">
                    Foto / Arquivo: {activeFile.credit}
                  </p>
                )}
              </figcaption>
            )}
          </figure>

          {/* Carrossel de Miniaturas */}
          {hasMultiple && (
            <div className="flex gap-2 overflow-x-auto pb-1 pt-0.5">
              {files.map((file, idx) => (
                <CarouselThumbnail
                  key={file.id || idx}
                  file={file}
                  index={idx}
                  isSelected={idx === currentIndex}
                  onClick={() => setCurrentIndex(idx)}
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* Modal de Tela Cheia / Lightbox (Imagens) */}
      {isFullscreen && isImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Visualizador em tela cheia"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          onClick={() => setIsFullscreen(false)}
        >
          {/* Botão Fechar */}
          <button
            type="button"
            onClick={() => setIsFullscreen(false)}
            title="Fechar (Esc)"
            className="absolute top-4 right-4 z-50 flex size-10 items-center justify-center rounded-pill bg-white/10 text-white transition-all hover:bg-white/20"
          >
            <X size={20} />
          </button>

          {/* Imagem em Destaque */}
          <div
            className="relative flex max-h-full max-w-full items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={activeFile.url}
              alt={activeFile.caption ? '' : itemTitle}
              className="max-h-[90vh] max-w-[90vw] object-contain rounded-sm"
            />
          </div>

          {/* Navegação no Lightbox */}
          {hasMultiple && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  prev();
                }}
                title="Imagem anterior"
                className="absolute left-4 top-1/2 z-50 flex size-12 -translate-y-1/2 items-center justify-center rounded-pill bg-white/10 text-white transition-all hover:bg-white/20 hover:scale-110"
              >
                <ChevronLeft size={24} />
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  next();
                }}
                title="Próxima imagem"
                className="absolute right-4 top-1/2 z-50 flex size-12 -translate-y-1/2 items-center justify-center rounded-pill bg-white/10 text-white transition-all hover:bg-white/20 hover:scale-110"
              >
                <ChevronRight size={24} />
              </button>
            </>
          )}

          {/* Legenda no rodapé do Lightbox */}
          {(activeFile.caption || activeFile.credit) && (
            <div className="absolute bottom-4 inset-x-0 text-center text-white/90 text-sm bg-black/50 py-2 px-4 backdrop-blur-xs">
              {activeFile.caption && <p>{activeFile.caption}</p>}
              {activeFile.credit && (
                <p className="text-xs text-white/60 mt-0.5">
                  Foto / Arquivo: {activeFile.credit}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
