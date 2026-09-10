/* eslint-disable @next/next/no-img-element */
'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  LuChevronLeft as ChevronLeft,
  LuChevronRight as ChevronRight,
  LuMaximize2 as Maximize2,
  LuX as X,
  LuExternalLink as ExternalLink,
  LuBookOpen as BookOpen,
  LuLayers as Layers,
  LuImages as Images,
} from 'react-icons/lu';
import {
  isImageMedia,
  resolveMediaType,
  getMediaThumbBadge,
  toEmbedUrl,
  isExternalVideoUrl,
  getYoutubeThumbnail,
  detectVideoPlatform,
} from '@/lib/acervo';
import { useBodyScrollLock } from '@/hooks/use-body-scroll-lock';
import { MediaPlaceholder } from '@/components/admin/media-placeholder';
import { BookReader } from '@/components/book-reader/book-reader';
import { DocumentReader } from '@/components/book-reader/document-reader';
import { PDFToImages, type PDFPage } from '@/components/book-reader/pdf-to-images';
import { VideoPlayer } from '@/components/ui/video-player';
import { MediaType } from '@/generated/prisma';
import { MediaViewMode } from '@/components/book-reader/types';

export interface MediaFileItem {
  readonly id: string;
  readonly url: string;
  readonly thumbnailUrl?: string | null;
  readonly mimeType?: string | null;
  readonly fileName?: string | null;
  readonly caption?: string | null;
  readonly credit?: string | null;
}

export interface MediaViewerProps {
  readonly files: MediaFileItem[];
  readonly itemTitle: string;
  readonly mediaType?: MediaType;
  readonly rights?: string | null;
  readonly viewMode?: MediaViewMode;
  readonly onViewModeChange?: (mode: MediaViewMode) => void;
  readonly initialFileId?: string | null;
  readonly initialPage?: number | null;
  readonly allowBookMode?: boolean;
}

interface CarouselThumbnailProps {
  readonly file: MediaFileItem;
  readonly index: number;
  readonly isSelected: boolean;
  readonly onClick: () => void;
}

const CarouselThumbnail = React.forwardRef<HTMLButtonElement, CarouselThumbnailProps>(
  function CarouselThumbnail({ file, index, isSelected, onClick }, ref): React.JSX.Element {
    const [imgError, setImgError] = useState(false);

    const thumbMediaType = resolveMediaType(file.mimeType, file.fileName || file.url);
    const isThumbImage = thumbMediaType === MediaType.IMAGEM;
    const isThumbVideo = thumbMediaType === MediaType.VIDEO;
    const detectedPlatform = detectVideoPlatform(file.url);
    const isSpecificPlatform = detectedPlatform && detectedPlatform.platform !== 'generic';
    const autoYtThumb = getYoutubeThumbnail(file.url);
    const badgeLabel = isSpecificPlatform
      ? detectedPlatform.label
      : getMediaThumbBadge(file.mimeType, file.fileName || file.url);

    // Usa miniatura customizada, imagem direta ou miniatura oficial extraída do vídeo
    const imageSrc = file.thumbnailUrl || (isThumbImage ? file.url : null) || autoYtThumb;
    const showPlaceholder = !imageSrc || imgError;

    return (
      <button
        ref={ref}
        type="button"
        onClick={onClick}
        aria-label={`Ver arquivo ${index + 1}${file.caption ? `: ${file.caption}` : ''}`}
        aria-current={isSelected ? 'true' : undefined}
        className={`group relative size-16 sm:size-20 md:size-22 shrink-0 overflow-hidden rounded-xl border transition-all duration-200 select-none ${
          isSelected
            ? 'border-action ring-2 ring-action ring-offset-2 ring-offset-page scale-[1.03] shadow-md z-10'
            : 'border-line/70 opacity-65 hover:opacity-100 hover:border-ink-muted hover:scale-[1.02] shadow-2xs'
        }`}
      >
        {showPlaceholder ? (
          <MediaPlaceholder
            kind={thumbMediaType}
            label={badgeLabel}
            className="h-full w-full"
          />
        ) : (
          <>
            <img
              src={imageSrc}
              alt=""
              loading="lazy"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            {/* Indicador numérico da posição no carrossel */}
            <span
              className={`absolute top-1 left-1 rounded-xs px-1 py-0.2 text-[9px] font-mono font-bold backdrop-blur-xs transition-colors ${
                isSelected
                  ? 'bg-action text-on-action shadow-xs'
                  : 'bg-black/60 text-white/90 group-hover:bg-black/80'
              }`}
            >
              {index + 1}
            </span>
            {isThumbVideo && (
              <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 py-0.2 text-[8px] font-bold uppercase text-white shadow-xs backdrop-blur-xs">
                {isSpecificPlatform ? detectedPlatform.label : 'VID'}
              </span>
            )}
          </>
        )}
      </button>
    );
  }
);
CarouselThumbnail.displayName = 'CarouselThumbnail';

export function MediaViewer({
  files,
  itemTitle,
  mediaType,
  viewMode: propViewMode,
  onViewModeChange,
  initialFileId,
  initialPage,
  allowBookMode = true,
}: MediaViewerProps): React.JSX.Element {
  const isBookType = mediaType === MediaType.LIVRO;

  // Encontra o primeiro vídeo se o item for explicitamente do tipo VIDEO
  const firstVideoIndex = useMemo(() => {
    return files.findIndex((f) =>
      f.mimeType?.startsWith('video/') ||
      /\.(mp4|webm|mov|avi|mkv|m4v|mpg|mpeg|ogv)$/i.test(f.fileName || f.url || '')
    );
  }, [files]);

  const [currentIndex, setCurrentIndex] = useState(() => {
    if (initialFileId) {
      const idx = files.findIndex((f) => f.id === initialFileId);
      if (idx >= 0) return idx;
    }
    if (mediaType === MediaType.VIDEO && firstVideoIndex >= 0) {
      return firstVideoIndex;
    }
    return 0;
  });

  // Referências e controle do Carrossel de Miniaturas
  const carouselRef = useRef<HTMLDivElement>(null);
  const activeThumbRef = useRef<HTMLButtonElement>(null);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = carouselRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollPrev(scrollLeft > 6);
    setCanScrollNext(scrollLeft < scrollWidth - clientWidth - 6);
  }, []);

  useEffect(() => {
    const el = carouselRef.current;
    if (!el) return;
    updateScrollState();
    el.addEventListener('scroll', updateScrollState, { passive: true });
    window.addEventListener('resize', updateScrollState);
    return () => {
      el.removeEventListener('scroll', updateScrollState);
      window.removeEventListener('resize', updateScrollState);
    };
  }, [updateScrollState, files.length]);

  // Centraliza automaticamente a miniatura selecionada com scroll suave
  useEffect(() => {
    const container = carouselRef.current;
    const activeEl = activeThumbRef.current;
    if (!container || !activeEl) return;

    const containerRect = container.getBoundingClientRect();
    const activeRect = activeEl.getBoundingClientRect();

    const currentScroll = container.scrollLeft;
    const targetScroll =
      currentScroll +
      (activeRect.left - containerRect.left) -
      containerRect.width / 2 +
      activeRect.width / 2;

    const safeTarget = Math.max(0, targetScroll);
    if (typeof container.scrollTo === 'function') {
      container.scrollTo({
        left: safeTarget,
        behavior: 'smooth',
      });
    } else {
      container.scrollLeft = safeTarget;
    }
  }, [currentIndex]);

  const scrollCarousel = useCallback((direction: 'prev' | 'next') => {
    const container = carouselRef.current;
    if (!container) return;
    const scrollAmount = Math.max(220, Math.floor(container.clientWidth * 0.7));
    const delta = direction === 'next' ? scrollAmount : -scrollAmount;
    if (typeof container.scrollBy === 'function') {
      container.scrollBy({
        left: delta,
        behavior: 'smooth',
      });
    } else {
      container.scrollLeft += delta;
    }
  }, []);

  const [internalViewMode, setInternalViewMode] = useState<MediaViewMode>(() => {
    if (!allowBookMode) return MediaViewMode.STANDARD;
    if (propViewMode === MediaViewMode.BOOK) return MediaViewMode.BOOK;
    if (propViewMode === MediaViewMode.STANDARD) return MediaViewMode.STANDARD;
    return isBookType ? MediaViewMode.BOOK : MediaViewMode.STANDARD;
  });

  // Detecção de responsividade para Modo Livro (Flipbook):
  // - Mobile (< 768px): Exibido como PDF normal (DocumentReader).
  // - Tablets (>= 768px, inclusive em modo retrato) e Desktops: Suportam Modo Livro.
  const [isBookDeviceSupported, setIsBookDeviceSupported] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.innerWidth >= 768;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const checkSupport = () => {
      const w = window.innerWidth;
      // Tablets (inclusive em modo retrato >= 768px) e Desktops suportam Modo Livro.
      // Mobile (< 768px) deve ser exibido como PDF normal.
      const supported = w >= 768;
      setIsBookDeviceSupported(supported);
    };

    checkSupport();
    window.addEventListener('resize', checkSupport);
    window.addEventListener('orientationchange', checkSupport);
    return () => {
      window.removeEventListener('resize', checkSupport);
      window.removeEventListener('orientationchange', checkSupport);
    };
  }, []);

  // Se o dispositivo for mobile (< 768px) ou allowBookMode for false, recua para Modo Padrão (PDF normal)
  // Se for livro e o dispositivo suporta (tablet ou desktop), fixa em Modo Livro (exibido apenas como livro)
  useEffect(() => {
    if (!allowBookMode && internalViewMode === MediaViewMode.BOOK) {
      setInternalViewMode(MediaViewMode.STANDARD);
      onViewModeChange?.(MediaViewMode.STANDARD);
    } else if (!isBookDeviceSupported && internalViewMode === MediaViewMode.BOOK) {
      setInternalViewMode(MediaViewMode.STANDARD);
      onViewModeChange?.(MediaViewMode.STANDARD);
    } else if (allowBookMode && isBookDeviceSupported && isBookType && internalViewMode !== MediaViewMode.BOOK) {
      setInternalViewMode(MediaViewMode.BOOK);
      onViewModeChange?.(MediaViewMode.BOOK);
    }
  }, [allowBookMode, isBookDeviceSupported, internalViewMode, isBookType, onViewModeChange]);

  // Se o item for explicitamente do tipo LIVRO e o dispositivo suportar modo livro, notifica o parent
  useEffect(() => {
    if (isBookType && isBookDeviceSupported) {
      onViewModeChange?.(MediaViewMode.BOOK);
    }
  }, [isBookType, isBookDeviceSupported, onViewModeChange]);

  const viewMode: MediaViewMode = isBookType
    ? (isBookDeviceSupported ? MediaViewMode.BOOK : MediaViewMode.STANDARD)
    : (propViewMode === MediaViewMode.BOOK
        ? MediaViewMode.BOOK
        : propViewMode === MediaViewMode.STANDARD
          ? MediaViewMode.STANDARD
          : internalViewMode);

  // Notifica o parent sobre mudanças de modo para ajustar layout
  const handleSetViewMode = useCallback((mode: MediaViewMode) => {
    setInternalViewMode(mode);
    onViewModeChange?.(mode);
  }, [onViewModeChange]);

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

  const isVideo = !!(
    activeFile?.mimeType?.startsWith('video/') ||
    isExternalVideoUrl(activeFile?.url) ||
    /\.(mp4|webm|mov|avi|mkv|m4v|mpg|mpeg|ogv)$/i.test(activeFile?.fileName || activeFile?.url || '') ||
    (mediaType === MediaType.VIDEO && !isPdf && !isImageMedia(activeFile?.mimeType, activeFile?.fileName || activeFile?.url))
  );

  const externalEmbedUrl = isVideo ? toEmbedUrl(activeFile?.url) : null;

  const isAudio = !!(
    activeFile?.mimeType?.startsWith('audio/') ||
    /\.(mp3|wav|ogg|aac|flac|m4a)$/i.test(activeFile?.fileName || activeFile?.url || '')
  );

  const isImage = !isVideo && !isAudio && isImageMedia(activeFile?.mimeType, activeFile?.fileName || activeFile?.url);

  // Apenas arquivos PDF reais devem carregar na visualização PDF embutida
  const activePdfUrl = isPdf ? cleanUrl : undefined;

  const [pdfPages, setPdfPages] = useState<PDFPage[]>([]);
  const [pdfTotalExpected, setPdfTotalExpected] = useState<number>(0);
  const [isPdfDone, setIsPdfDone] = useState<boolean>(false);

  // Armazena a URL do PDF anterior para reset síncrono e imediato no frame 0 de render
  const [prevPdfUrl, setPrevPdfUrl] = useState<string | undefined>(activePdfUrl);
  if (activePdfUrl !== prevPdfUrl) {
    setPrevPdfUrl(activePdfUrl);
    setPdfPages([]);
    setPdfTotalExpected(0);
    setIsPdfDone(false);
  }

  // Título específico do arquivo ativo (com fallback inteligente)
  const activeFileTitle = useMemo(() => {
    if (activeFile?.caption) return activeFile.caption;
    if (hasMultiple) {
      if (activeFile?.fileName && !activeFile.fileName.startsWith('asset-')) {
        return activeFile.fileName;
      }
      return `${itemTitle} (${currentIndex + 1}/${files.length})`;
    }
    return itemTitle;
  }, [activeFile, hasMultiple, currentIndex, files.length, itemTitle]);

  const handlePdfTotalPages = useCallback((total: number) => {
    setPdfTotalExpected(total);
  }, []);

  const safeInitialPage = useMemo(() => {
    if (!initialPage) return undefined;
    const p = Math.max(1, initialPage);
    if (pdfTotalExpected > 0) {
      return Math.min(p, pdfTotalExpected);
    }
    return p;
  }, [initialPage, pdfTotalExpected]);

  const handlePdfPagesReady = useCallback((pages: PDFPage[], done: boolean) => {
    setPdfPages(pages);
    if (done) {
      setIsPdfDone(true);
      setPdfTotalExpected(pages.length);
    }
  }, []);

  const canShowBookMode =
    allowBookMode &&
    !isVideo &&
    !isAudio &&
    isBookDeviceSupported &&
    (isBookType || (hasMultiple && files.every((f) => isImageMedia(f.mimeType, f.fileName || f.url))));

  // Prepara páginas formatadas para o BookReader caso seja um conjunto de imagens
  const imagePages = useMemo(() => {
    if (activePdfUrl) return [];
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
      if (viewMode === MediaViewMode.BOOK || isVideo) return;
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
  }, [next, prev, isFullscreen, viewMode, isVideo]);

  if (!files || files.length === 0) {
    return (
      <figure className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-card border border-line-subtle bg-sunken">
        <MediaPlaceholder kind={mediaType || MediaType.DOCUMENTO} className="h-full w-full" />
      </figure>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Barra de Seleção de Modo (Livro vs Padrão) quando aplicável e link do PDF Original */}
      {/* Barra superior:
          Quando for LIVRO, deve ser exibido APENAS como livro (sem botão de alternar para padrão).
          Se for outro tipo que suporte livro, exibe o seletor. Link para PDF Original fica disponível. */}
      {((!isBookType && canShowBookMode) || activePdfUrl) && (
        <div className="hidden sm:flex items-center justify-between gap-3 px-1 py-1">
          {!isBookType && canShowBookMode ? (
            <div className="hidden md:inline-flex rounded-pill border border-line bg-sunken p-1.5 shadow-xs">
              <button
                type="button"
                onClick={() => handleSetViewMode(MediaViewMode.STANDARD)}
                className={`flex items-center gap-2 rounded-pill px-4 py-1.5 text-xs sm:text-sm font-semibold transition-all ${
                  viewMode === MediaViewMode.STANDARD
                    ? 'bg-page text-ink shadow-xs border border-line/60'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Layers size={16} />
                <span>Modo Padrão</span>
              </button>
              <button
                type="button"
                onClick={() => handleSetViewMode(MediaViewMode.BOOK)}
                className={`flex items-center gap-2 rounded-pill px-4 py-1.5 text-xs sm:text-sm font-semibold transition-all ${
                  viewMode === MediaViewMode.BOOK
                    ? 'bg-action text-on-action shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <BookOpen size={16} />
                <span>Modo Livro (Flipbook)</span>
              </button>
            </div>
          ) : <div />}

          {activePdfUrl && (
            <a
              href={activePdfUrl}
              target="_blank"
              rel="noreferrer"
              title="Abrir arquivo PDF original em nova aba"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-ink-muted hover:text-action transition-colors ml-auto"
            >
              <ExternalLink size={15} />
              <span>PDF Original</span>
            </a>
          )}
        </div>
      )}

      {/* Conversor compartilhado de alta performance para PDF — exclusivo do Modo Livro */}
      {activePdfUrl && canShowBookMode && viewMode === MediaViewMode.BOOK && !isPdfDone && (
        <div
          className={
            pdfPages.length === 0
              ? 'min-h-[520px] w-full overflow-hidden rounded-card border border-line-subtle'
              : 'pointer-events-none absolute -left-[9999px] top-0 h-0 w-0 overflow-hidden'
          }
          aria-hidden={pdfPages.length > 0}
        >
          <PDFToImages
            key={activePdfUrl}
            url={activePdfUrl}
            priorityPage={safeInitialPage}
            onTotalPages={handlePdfTotalPages}
            onPagesReady={handlePdfPagesReady}
          />
        </div>
      )}

      {/* Renderização Condicional Prioritária: Vídeo vs Modo Livro vs PDF vs Imagem/Outros */}
      {isVideo ? (
        <figure className="group relative overflow-hidden rounded-card border border-line-subtle bg-black shadow-sm">
          <div className="relative w-full aspect-video bg-black overflow-hidden flex items-center justify-center">
            {externalEmbedUrl ? (
              <iframe
                src={externalEmbedUrl}
                title={activeFile.caption || activeFileTitle}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                allowFullScreen
                className="w-full h-full border-0"
              />
            ) : (
              <VideoPlayer
                key={activeFile.url}
                src={cleanUrl}
                mimeType={activeFile.mimeType ?? 'video/mp4'}
                poster={activeFile.thumbnailUrl ?? undefined}
                title={activeFileTitle}
                className="w-full h-full rounded-none"
              />
            )}
            {hasMultiple && (
              <span className="pointer-events-none absolute top-3 left-3 z-30 rounded-pill bg-black/60 px-2.5 py-1 text-2xs font-bold text-white shadow-xs backdrop-blur-xs">
                {currentIndex + 1} / {files.length}
              </span>
            )}
          </div>
          {(activeFile.caption || activeFile.credit) && (
            <figcaption className="border-t border-line-subtle bg-surface px-4 py-2 text-xs text-ink-muted">
              {activeFile.caption && (
                <p className="text-ink font-medium">{activeFile.caption}</p>
              )}
              {activeFile.credit && (
                <p className="text-2xs opacity-80 mt-0.5">
                  Vídeo / Arquivo: {activeFile.credit}
                </p>
              )}
            </figcaption>
          )}
        </figure>
      ) : viewMode === MediaViewMode.BOOK && canShowBookMode ? (
        pdfPages.length === 0 && activePdfUrl ? null : (
          <BookReader
            key={activePdfUrl || 'images'}
            pdfUrl={activePdfUrl}
            initialPages={activePdfUrl ? pdfPages : imagePages}
            title={activeFileTitle}
            mediaType={mediaType}
            downloadUrl={activePdfUrl || cleanUrl}
            initialPage={safeInitialPage}
          />
        )
      ) : activePdfUrl ? (
        <DocumentReader
          key={activePdfUrl}
          pages={pdfPages}
          isLoading={!isPdfDone}
          expectedTotal={pdfTotalExpected}
          title={activeFileTitle}
          downloadUrl={activePdfUrl}
          pdfUrl={activePdfUrl}
          initialPage={safeInitialPage || 1}
        />
      ) : (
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
            ) : (
              <div className="h-[350px] w-full flex flex-col items-center justify-center p-6 text-center">
                <MediaPlaceholder
                  kind={mediaType || MediaType.DOCUMENTO}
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
            <figcaption className="border-t border-line-subtle bg-surface-elevated/95 px-4 sm:px-5 py-3 text-sm text-ink-1 backdrop-blur-xs">
              {activeFile.caption && (
                <p className="font-medium text-ink-1 text-sm sm:text-base leading-relaxed break-words whitespace-pre-wrap">
                  {activeFile.caption}
                </p>
              )}
              {activeFile.credit && (
                <p className="text-xs text-ink-muted mt-1">
                  Foto / Arquivo: {activeFile.credit}
                </p>
              )}
            </figcaption>
          )}
        </figure>
      )}

      {/* Carrossel de Miniaturas Profissional e Responsivo */}
      {hasMultiple && (
        <section
          aria-label="Carrossel de mídias do acervo"
          className="relative flex flex-col gap-2 rounded-card border border-line-subtle bg-surface/50 p-2.5 sm:p-3 shadow-2xs backdrop-blur-xs"
        >
          {/* Cabeçalho do Carrossel com Contador e Progresso */}
          <div className="flex items-center justify-between gap-3 px-1 text-xs">
            <div className="flex items-center gap-2">
              <Images size={15} className="text-action shrink-0" />
              <span className="font-semibold text-ink">
                Galeria ({files.length} mídias)
              </span>
              <span className="rounded-full bg-sunken px-2 py-0.5 text-2xs font-bold text-ink-muted border border-line-subtle">
                {currentIndex + 1} de {files.length}
              </span>
            </div>

            <div className="flex items-center gap-3">
              {/* Barra de Progresso Discreta */}
              <div
                className="hidden sm:block h-1.5 w-24 md:w-32 overflow-hidden rounded-full bg-sunken border border-line-subtle"
                role="progressbar"
                aria-valuenow={currentIndex + 1}
                aria-valuemin={1}
                aria-valuemax={files.length}
                aria-label="Progresso na galeria"
              >
                <div
                  className="h-full bg-action transition-all duration-300"
                  style={{ width: `${((currentIndex + 1) / files.length) * 100}%` }}
                />
              </div>

              <span className="hidden md:inline-block text-2xs text-ink-muted/80">
                Use <kbd className="rounded bg-sunken px-1 py-0.5 font-mono text-2xs border border-line-subtle">←</kbd> <kbd className="rounded bg-sunken px-1 py-0.5 font-mono text-2xs border border-line-subtle">→</kbd> no teclado
              </span>
            </div>
          </div>

          {/* Área do Carrossel com Botões de Navegação e Máscaras de Fade */}
          <div className="relative group/carousel">
            {/* Botão Anterior do Carrossel */}
            <button
              type="button"
              onClick={() => scrollCarousel('prev')}
              disabled={!canScrollPrev}
              aria-label="Rolar miniaturas para a esquerda"
              className={`absolute left-0 top-1/2 z-20 -translate-y-1/2 -translate-x-1 sm:-translate-x-2 flex size-9 sm:size-10 items-center justify-center rounded-full border border-line bg-raised/95 text-ink shadow-md backdrop-blur-md transition-all duration-200 ${
                canScrollPrev
                  ? 'opacity-95 hover:opacity-100 hover:scale-110 hover:bg-action hover:text-on-action hover:border-action cursor-pointer'
                  : 'opacity-0 pointer-events-none'
              }`}
            >
              <ChevronLeft size={20} />
            </button>

            {/* Máscara de Gradiente Esquerda */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute left-0 inset-y-0 z-10 w-8 sm:w-12 bg-gradient-to-r from-surface via-surface/80 to-transparent transition-opacity duration-200 ${
                canScrollPrev ? 'opacity-100' : 'opacity-0'
              }`}
            />

            {/* Fita de Miniaturas (Sem Scrollbar Nativa) */}
            <div
              ref={carouselRef}
              role="region"
              aria-label="Lista de miniaturas"
              className="flex gap-2 sm:gap-2.5 overflow-x-auto scroll-smooth py-1 px-1 no-scrollbar scrollbar-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden touch-pan-x"
            >
              {files.map((file, idx) => (
                <CarouselThumbnail
                  key={file.id || idx}
                  ref={idx === currentIndex ? activeThumbRef : null}
                  file={file}
                  index={idx}
                  isSelected={idx === currentIndex}
                  onClick={() => setCurrentIndex(idx)}
                />
              ))}
            </div>

            {/* Máscara de Gradiente Direita */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute right-0 inset-y-0 z-10 w-8 sm:w-12 bg-gradient-to-l from-surface via-surface/80 to-transparent transition-opacity duration-200 ${
                canScrollNext ? 'opacity-100' : 'opacity-0'
              }`}
            />

            {/* Botão Próximo do Carrossel */}
            <button
              type="button"
              onClick={() => scrollCarousel('next')}
              disabled={!canScrollNext}
              aria-label="Rolar miniaturas para a direita"
              className={`absolute right-0 top-1/2 z-20 -translate-y-1/2 translate-x-1 sm:translate-x-2 flex size-9 sm:size-10 items-center justify-center rounded-full border border-line bg-raised/95 text-ink shadow-md backdrop-blur-md transition-all duration-200 ${
                canScrollNext
                  ? 'opacity-95 hover:opacity-100 hover:scale-110 hover:bg-action hover:text-on-action hover:border-action cursor-pointer'
                  : 'opacity-0 pointer-events-none'
              }`}
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </section>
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
          {/* Indicador de Posição no Lightbox */}
          {hasMultiple && (
            <div className="absolute top-4 left-4 z-50 rounded-full bg-black/60 px-3.5 py-1 text-xs font-semibold text-white/90 backdrop-blur-md border border-white/10 shadow-md">
              {currentIndex + 1} de {files.length}
            </div>
          )}

          {/* Botão Fechar */}
          <button
            type="button"
            onClick={() => setIsFullscreen(false)}
            title="Fechar (Esc)"
            aria-label="Fechar visualizador em tela cheia"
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
