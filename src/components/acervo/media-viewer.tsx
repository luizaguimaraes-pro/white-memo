'use client';

import { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, X, ExternalLink } from 'lucide-react';
import { useBodyScrollLock } from '@/hooks/use-body-scroll-lock';
import { isImageMedia } from '@/lib/acervo';
import { MediaPlaceholder } from '@/components/admin/media-placeholder';

export interface MediaFileItem {
  id: string;
  url: string;
  thumbnailUrl?: string | null;
  caption?: string | null;
  mimeType?: string | null;
  fileName?: string | null;
}

interface MediaViewerProps {
  files: MediaFileItem[];
  itemTitle: string;
  rights?: string | null;
}

export function MediaViewer({ files, itemTitle, rights }: MediaViewerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Bloqueia o scroll da página de fundo quando o visualizador de tela cheia estiver ativo
  useBodyScrollLock(isFullscreen);

  const activeFile = files[currentIndex] || files[0];
  const hasMultiple = files.length > 1;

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
  }, [next, prev, isFullscreen]);

  if (!files || files.length === 0) return null;

  const isDirectImage = isImageMedia(activeFile.mimeType, activeFile.fileName || activeFile.url);
  const isPdf = (activeFile.mimeType?.includes('pdf') || activeFile.fileName?.toLowerCase().endsWith('.pdf') || activeFile.url.toLowerCase().split(/[?#]/)[0].endsWith('.pdf'));
  const cleanUrl = activeFile.url.split('?')[0];

  return (
    <div>
      {/* Visualizador Principal */}
      <figure className="group relative overflow-hidden rounded-card border border-line-subtle bg-sunken">
        <div className="relative flex min-h-[350px] max-h-[600px] w-full items-center justify-center bg-black/5">
          {isDirectImage ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={activeFile.url}
              alt={activeFile.caption ? '' : itemTitle}
              className="max-h-[600px] w-full object-contain"
            />
          ) : isPdf ? (
            <div className="relative h-[550px] w-full flex flex-col">
              <iframe
                src={cleanUrl}
                title={activeFile.caption || itemTitle}
                className="h-full w-full border-0 rounded-card"
              />
              <div className="absolute top-3 right-3 z-10">
                <a
                  href={cleanUrl}
                  target="_blank"
                  rel="noreferrer"
                  title="Abrir PDF em nova aba"
                  className="flex items-center gap-1.5 rounded-full bg-page/95 px-3 py-1.5 text-xs font-semibold text-ink shadow-md border border-line hover:border-action hover:text-action transition-all"
                >
                  <ExternalLink size={13} />
                  <span>Abrir original</span>
                </a>
              </div>
            </div>
          ) : (
            <div className="h-[350px] w-full flex flex-col items-center justify-center p-6 text-center">
              <MediaPlaceholder
                kind="DOCUMENTO"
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
          {isDirectImage && (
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

              {/* Indicador de posição ex: 2/5 */}
              <span className="absolute bottom-3 right-3 z-10 rounded-pill bg-raised/80 px-2.5 py-1 text-xs font-semibold tabular-nums text-ink shadow-sm backdrop-blur-sm">
                {currentIndex + 1} / {files.length}
              </span>
            </>
          )}
        </div>

        {/* Legenda e Direitos Autorais */}
        {(activeFile.caption || rights) && (
          <figcaption className="border-t border-line-subtle px-gutter py-3 text-xs text-ink-muted bg-raised overflow-hidden">
            {activeFile.caption && <span className="block text-ink-2 font-medium break-words">{activeFile.caption}</span>}
            {rights && <span className="block mt-0.5 break-words">{rights}</span>}
          </figcaption>
        )}
      </figure>

      {/* Miniaturas da Galeria (Carrossel) */}
      {hasMultiple && (
        <div className="mt-4 grid grid-cols-4 gap-3">
          {files.map((file, idx) => {
            const isActive = idx === currentIndex;
            const isThumbImage = isImageMedia(file.mimeType, file.fileName || file.url) || !!file.thumbnailUrl;
            const isThumbPdf = file.mimeType?.includes('pdf') || file.fileName?.toLowerCase().endsWith('.pdf') || file.url.toLowerCase().split(/[?#]/)[0].endsWith('.pdf');

            return (
              <button
                key={file.id}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                className={`group relative flex flex-col gap-1.5 overflow-hidden rounded-sm border p-1 text-left transition-all cursor-pointer ${
                  isActive
                    ? 'border-action ring-2 ring-action/20 bg-action/5'
                    : 'border-line-subtle bg-page hover:border-line'
                }`}
              >
                <div className="aspect-square w-full overflow-hidden rounded-sm bg-sunken flex items-center justify-center">
                  {isThumbImage ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={file.thumbnailUrl ?? file.url}
                      alt=""
                      className="h-full w-full object-cover transition-transform group-hover:scale-105"
                    />
                  ) : (
                    <MediaPlaceholder
                      kind={isThumbPdf ? 'DOCUMENTO' : 'DOCUMENTO'}
                      label={(file.fileName?.split('.').pop() ?? 'DOC').toUpperCase()}
                      className="h-full w-full"
                    />
                  )}
                </div>
                {file.caption && (
                  <span className="line-clamp-1 break-all text-[11px] leading-snug text-ink-muted px-1">
                    {file.caption}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Modal Tela Cheia (Lightbox com navegação por teclado) */}
      {isFullscreen && isImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-md"
          onClick={() => setIsFullscreen(false)}
        >
          {/* Botão Fechar Modal */}
          <button
            type="button"
            onClick={() => setIsFullscreen(false)}
            className="absolute top-4 right-4 z-50 flex size-10 items-center justify-center rounded-pill bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <X size={20} />
          </button>

          {/* Seta Esquerda Fullscreen */}
          {hasMultiple && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                prev();
              }}
              className="absolute left-4 top-1/2 z-50 flex size-12 -translate-y-1/2 items-center justify-center rounded-pill bg-white/10 text-white transition-colors hover:bg-white/20"
            >
              <ChevronLeft size={28} />
            </button>
          )}

          {/* Imagem Fullscreen */}
          <div
            className="relative flex max-h-[90vh] max-w-[90vw] flex-col items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeFile.url}
              alt={activeFile.caption || itemTitle}
              className="max-h-[82vh] max-w-full rounded-sm object-contain"
            />
            {activeFile.caption && (
              <p className="mt-3 max-w-full break-words rounded-lg bg-black/60 px-4 py-1.5 text-center text-sm font-medium text-white backdrop-blur-sm">
                {activeFile.caption}
              </p>
            )}
          </div>

          {/* Seta Direita Fullscreen */}
          {hasMultiple && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                next();
              }}
              className="absolute right-4 top-1/2 z-50 flex size-12 -translate-y-1/2 items-center justify-center rounded-pill bg-white/10 text-white transition-colors hover:bg-white/20"
            >
              <ChevronRight size={28} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
