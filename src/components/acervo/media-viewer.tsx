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
  LuLayoutTemplate as LayoutTemplate,
  LuImages as Images,
  LuFileText as FileText,
  LuEye as Eye,
  LuEyeOff as EyeOff,
  LuImageOff as ImageOff,
} from 'react-icons/lu';
import {
  isImageMedia,
  isTechnicalFileName,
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
import { VideoPlayer } from '@/components/ui/video-player';
import { resolveDisplayImageUrl } from '@/lib/storage/media-variants';
import { MediaType } from '@/generated/prisma';
import { MediaViewMode } from '@/components/book-reader/types';
import { useImageStageViewModel } from './use-image-stage-view-model';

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
  readonly onPrefetch?: () => void;
  readonly docNumber?: number;
}

const CarouselThumbnail = React.forwardRef<HTMLButtonElement, CarouselThumbnailProps>(
  function CarouselThumbnail({ file, index, isSelected, onClick, onPrefetch, docNumber }, ref): React.JSX.Element {
    const [imgError, setImgError] = useState(false);

    const thumbMediaType = resolveMediaType(file.mimeType, file.fileName || file.url);
    const isThumbImage = thumbMediaType === MediaType.IMAGEM;
    const isThumbVideo = thumbMediaType === MediaType.VIDEO;
    const isThumbDoc = thumbMediaType === MediaType.DOCUMENTO || thumbMediaType === MediaType.LIVRO;
    const detectedPlatform = detectVideoPlatform(file.url);
    const isSpecificPlatform = detectedPlatform && detectedPlatform.platform !== 'generic';
    const autoYtThumb = getYoutubeThumbnail(file.url);
    const baseBadgeLabel = isSpecificPlatform
      ? detectedPlatform.label
      : getMediaThumbBadge(file.mimeType, file.fileName || file.url);
    const badgeLabel = docNumber ? `DOC ${docNumber}` : baseBadgeLabel;

    // Ignora miniaturas genéricas repetidas em documentos para exibir card padronizado (DOC 1, DOC 2...)
    const isGenericDocThumb =
      isThumbDoc &&
      !!file.thumbnailUrl &&
      file.thumbnailUrl.includes('generic_image_asset');

    // Usa miniatura customizada válida, imagem direta ou miniatura oficial extraída do vídeo
    const validCustomThumb = isGenericDocThumb ? null : file.thumbnailUrl;
    const imageSrc = validCustomThumb || (isThumbImage ? file.url : null) || autoYtThumb;
    const showPlaceholder = !imageSrc || imgError;

    return (
      <button
        ref={ref}
        type="button"
        onClick={onClick}
        onPointerEnter={onPrefetch}
        onFocus={onPrefetch}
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
            {isThumbVideo && (
              <span className="absolute bottom-1 right-1 z-20 rounded bg-black/80 px-1 py-0.2 text-[8px] font-bold uppercase text-white shadow-xs backdrop-blur-xs">
                {isSpecificPlatform ? detectedPlatform.label : 'VID'}
              </span>
            )}
            {isThumbDoc && docNumber && (
              <span className="absolute bottom-1.5 right-1.5 z-20 rounded-md bg-neutral-900/90 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-xs border border-white/20 backdrop-blur-xs leading-tight pointer-events-none">
                {badgeLabel}
              </span>
            )}
          </>
        )}

        {/* Indicador numérico da posição no carrossel (sempre visível para todas as mídias) */}
        <span
          className={`pointer-events-none absolute top-1 left-1 z-20 rounded-xs px-1 py-0.2 text-[9px] font-mono font-bold backdrop-blur-xs transition-colors ${
            isSelected
              ? 'bg-action text-on-action shadow-xs'
              : 'bg-black/65 text-white/95 group-hover:bg-black/80'
          }`}
        >
          {index + 1}
        </span>
      </button>
    );
  }
);
CarouselThumbnail.displayName = 'CarouselThumbnail';

interface MediaBreakdown {
  readonly pdfIndices: number[];
  readonly imageIndices: number[];
  readonly videoIndices: number[];
  readonly docNumberByIndex: Map<number, number>;
  readonly imageNumberByIndex: Map<number, number>;
}

function computeMediaBreakdown(files: ReadonlyArray<MediaFileItem>): MediaBreakdown {
  const pdfIndices: number[] = [];
  const imageIndices: number[] = [];
  const videoIndices: number[] = [];
  const docNumberByIndex = new Map<number, number>();
  const imageNumberByIndex = new Map<number, number>();

  files.forEach((f, idx) => {
    const fIsPdf = !!(
      f.mimeType?.includes('pdf') ||
      f.fileName?.toLowerCase().endsWith('.pdf') ||
      f.url?.toLowerCase().split(/[?#]/)[0].endsWith('.pdf')
    );
    if (fIsPdf) {
      pdfIndices.push(idx);
      docNumberByIndex.set(idx, pdfIndices.length);
    } else if (
      f.mimeType?.startsWith('video/') ||
      isExternalVideoUrl(f.url) ||
      /\.(mp4|webm|mov|avi|mkv|m4v|mpg|mpeg|ogv)$/i.test(f.fileName || f.url || '')
    ) {
      videoIndices.push(idx);
    } else if (isImageMedia(f.mimeType, f.fileName || f.url)) {
      imageIndices.push(idx);
      imageNumberByIndex.set(idx, imageIndices.length);
    }
  });

  return {
    pdfIndices,
    imageIndices,
    videoIndices,
    docNumberByIndex,
    imageNumberByIndex,
  };
}

function resolveDefaultFileIndex(
  files: ReadonlyArray<MediaFileItem>,
  breakdown: MediaBreakdown,
  initialFileId?: string | null,
  mediaType?: MediaType,
  propViewMode?: MediaViewMode,
): number {
  if (initialFileId) {
    const idx = files.findIndex((f) => f.id === initialFileId);
    if (idx >= 0) return idx;
  }

  // Em documentos/livros em Modo Livro cujo primeiro arquivo é apenas a imagem de capa seguida de PDF,
  // abre diretamente no PDF principal em vez de tentar montar o PDF como página de imagem.
  if (
    (mediaType === MediaType.LIVRO || propViewMode === MediaViewMode.BOOK) &&
    breakdown.pdfIndices.length > 0 &&
    breakdown.imageIndices.length <= 1
  ) {
    return breakdown.pdfIndices[0];
  }

  return 0;
}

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

  const mediaBreakdown = useMemo(() => computeMediaBreakdown(files), [files]);

  const [currentIndex, setCurrentIndex] = useState(() =>
    resolveDefaultFileIndex(files, mediaBreakdown, initialFileId, mediaType, propViewMode),
  );

  const firstFileId = files[0]?.id;
  useEffect(() => {
    setCurrentIndex(
      resolveDefaultFileIndex(files, mediaBreakdown, initialFileId, mediaType, propViewMode),
    );
    // Sincroniza quando o item ou parâmetro inicial mudar externamente
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialFileId, firstFileId]);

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

  const activeFile = files[currentIndex] || files[0];
  const hasMultiple = files.length > 1;

  const activeDocNumber = mediaBreakdown.docNumberByIndex.get(currentIndex);
  const activeImageNumber = mediaBreakdown.imageNumberByIndex.get(currentIndex);
  const showQuickPills =
    hasMultiple &&
    mediaBreakdown.pdfIndices.length > 0 &&
    (mediaBreakdown.pdfIndices.length > 1 ||
      mediaBreakdown.imageIndices.length > 0 ||
      mediaBreakdown.videoIndices.length > 0);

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

  const imageStage = useImageStageViewModel({
    files,
    currentIndex,
    isActiveImage: isImage,
  });

  const handleStageImgRef = useCallback(
    (el: HTMLImageElement | null) => {
      if (el && el.complete && el.naturalWidth > 0) {
        imageStage.handleMainLoad();
      }
    },
    [imageStage],
  );

  // Apenas arquivos PDF reais devem carregar na visualização PDF embutida
  const activePdfUrl = isPdf ? cleanUrl : undefined;

  // Preserva a disponibilidade do Modo Livro caso o item tenha sido aberto originalmente como livro,
  // evitando que alternar para Modo Padrão remova o botão de retorno ao Modo Livro.
  const [wasOpenedAsBook] = useState(() => propViewMode === MediaViewMode.BOOK);
  const isBookEligible = isBookType || wasOpenedAsBook || propViewMode === MediaViewMode.BOOK;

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
  useEffect(() => {
    if (!allowBookMode && internalViewMode === MediaViewMode.BOOK) {
      setInternalViewMode(MediaViewMode.STANDARD);
      onViewModeChange?.(MediaViewMode.STANDARD);
    } else if (!isBookDeviceSupported && internalViewMode === MediaViewMode.BOOK) {
      setInternalViewMode(MediaViewMode.STANDARD);
      onViewModeChange?.(MediaViewMode.STANDARD);
    }
  }, [allowBookMode, isBookDeviceSupported, internalViewMode, onViewModeChange]);

  // Se o item for elegível para livro e o dispositivo suportar modo livro, sincroniza com propViewMode
  useEffect(() => {
    if (isBookEligible && isBookDeviceSupported && !propViewMode) {
      onViewModeChange?.(MediaViewMode.BOOK);
    }
  }, [isBookEligible, isBookDeviceSupported, propViewMode, onViewModeChange]);

  const activeViewMode = propViewMode ?? internalViewMode;
  const canShowBookMode =
    allowBookMode &&
    !isVideo &&
    !isAudio &&
    isBookDeviceSupported &&
    isBookEligible;

  const viewMode: MediaViewMode =
    canShowBookMode
      ? activeViewMode
      : MediaViewMode.STANDARD;

  // PDF alvo quando o Modo Livro está ativo (usa o PDF em foco ou o PDF principal em itens Capa + PDF)
  const bookTargetPdfUrl =
    activePdfUrl ||
    (mediaBreakdown.imageIndices.length <= 1 && mediaBreakdown.pdfIndices.length > 0
      ? files[mediaBreakdown.pdfIndices[0]]?.url.split('?')[0]
      : undefined);

  // Notifica o parent sobre mudanças de modo para ajustar layout
  const handleSetViewMode = useCallback(
    (mode: MediaViewMode) => {
      if (
        mode === MediaViewMode.BOOK &&
        !isPdf &&
        mediaBreakdown.pdfIndices.length > 0 &&
        mediaBreakdown.imageIndices.length <= 1
      ) {
        setCurrentIndex(mediaBreakdown.pdfIndices[0]);
      }
      setInternalViewMode(mode);
      onViewModeChange?.(mode);
    },
    [onViewModeChange, isPdf, mediaBreakdown.pdfIndices, mediaBreakdown.imageIndices.length],
  );

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showFullscreenCaption, setShowFullscreenCaption] = useState(true);

  // Bloqueia o scroll da página de fundo quando o visualizador de tela cheia estiver ativo
  useBodyScrollLock(isFullscreen);

  // Título específico do arquivo ativo (com fallback inteligente)
  const activeFileTitle = useMemo(() => {
    if (activeFile?.caption) return activeFile.caption;
    if (hasMultiple) {
      if (activeFile?.fileName && !isTechnicalFileName(activeFile.fileName)) {
        return activeFile.fileName;
      }
      return `${itemTitle} (${currentIndex + 1}/${files.length})`;
    }
    return itemTitle;
  }, [activeFile, hasMultiple, currentIndex, files.length, itemTitle]);

  const safeInitialPage = useMemo(() => {
    if (!initialPage) return undefined;
    return Math.max(1, initialPage);
  }, [initialPage]);

  // Prepara páginas formatadas para o BookReader apenas com imagens reais (nunca passa .pdf/vídeo para <img>)
  const imagePages = useMemo(() => {
    if (activePdfUrl) return [];
    return files
      .filter((f) => isImageMedia(f.mimeType, f.fileName || f.url))
      .map((f, idx) => ({
        pageNumber: idx + 1,
        dataUrl: resolveDisplayImageUrl(f.url, f.thumbnailUrl),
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

  const nextIdx = hasMultiple ? (currentIndex + 1) % files.length : currentIndex;
  const prevIdx = hasMultiple ? (currentIndex - 1 + files.length) % files.length : currentIndex;
  const nextDocNum = mediaBreakdown.docNumberByIndex.get(nextIdx);
  const prevDocNum = mediaBreakdown.docNumberByIndex.get(prevIdx);

  const nextDocumentLabel = nextDocNum
    ? mediaBreakdown.pdfIndices.length > 1
      ? `Próximo (Doc ${nextDocNum})`
      : 'Próximo documento'
    : 'Próxima mídia';

  const prevDocumentLabel = prevDocNum
    ? mediaBreakdown.pdfIndices.length > 1
      ? `Anterior (Doc ${prevDocNum})`
      : 'Documento anterior'
    : 'Mídia anterior';

  // Navegação via setas do teclado (Esquerda / Direita) e Esc para fechar o fullscreen
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (viewMode === MediaViewMode.BOOK || isVideo || activePdfUrl) return;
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
  }, [next, prev, isFullscreen, viewMode, isVideo, activePdfUrl]);

  if (!files || files.length === 0) {
    return (
      <figure className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-card border border-line-subtle bg-sunken">
        <MediaPlaceholder kind={mediaType || MediaType.DOCUMENTO} className="h-full w-full" />
      </figure>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Barra Superior de Navegação entre Mídias / Documentos (quando há múltiplos arquivos) */}
      {hasMultiple && (
        <nav
          aria-label="Navegação entre mídias e documentos do acervo"
          className="flex flex-col gap-2 rounded-card border border-line-subtle bg-surface/80 p-2.5 sm:px-3.5 sm:py-2.5 shadow-2xs backdrop-blur-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Indicador claro do item e documento atual */}
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-pill bg-sunken px-2.5 py-1 text-xs font-bold text-ink border border-line-subtle shrink-0">
                <Layers size={13} className="text-action shrink-0" />
                <span>
                  Item {currentIndex + 1} de {files.length}
                </span>
              </span>

              {activeDocNumber && mediaBreakdown.pdfIndices.length > 0 && (
                <span className="inline-flex items-center gap-1 rounded-pill bg-action/10 px-2.5 py-1 text-xs font-bold text-action border border-action/20 shrink-0">
                  <FileText size={13} className="shrink-0" />
                  <span>
                    {mediaBreakdown.pdfIndices.length > 1
                      ? `Documento ${activeDocNumber} de ${mediaBreakdown.pdfIndices.length}`
                      : 'Documento PDF'}
                  </span>
                </span>
              )}

              {activeImageNumber && mediaBreakdown.imageIndices.length > 0 && mediaBreakdown.pdfIndices.length > 0 && (
                <span className="inline-flex items-center gap-1 rounded-pill bg-raised px-2.5 py-1 text-xs font-semibold text-ink-muted border border-line-subtle shrink-0">
                  <Images size={13} className="text-action shrink-0" />
                  <span>
                    Foto {activeImageNumber} de {mediaBreakdown.imageIndices.length}
                  </span>
                </span>
              )}

              {activeFile?.caption && (
                <span
                  className="hidden lg:inline-block truncate max-w-[320px] xl:max-w-[440px] text-xs font-medium text-ink-muted"
                  title={activeFile.caption.trim()}
                >
                  — {activeFile.caption.trim()}
                </span>
              )}
            </div>

            {/* Botões explícitos Anterior / Próximo */}
            <div className="flex items-center gap-1.5 ml-auto shrink-0">
              <button
                type="button"
                onClick={prev}
                onPointerEnter={() => imageStage.preloadIndex(prevIdx)}
                aria-label="Mídia anterior"
                title="Ir para a mídia/documento anterior"
                className="inline-flex h-8 sm:h-8.5 items-center gap-1 rounded-pill border border-line bg-raised px-2.5 sm:px-3 text-xs font-semibold text-ink shadow-2xs transition-all hover:border-action hover:bg-action hover:text-on-action cursor-pointer"
              >
                <ChevronLeft size={15} strokeWidth={2.2} />
                <span>Anterior</span>
              </button>

              <button
                type="button"
                onClick={next}
                onPointerEnter={() => imageStage.preloadIndex(nextIdx)}
                aria-label="Próxima mídia"
                title="Ir para a próxima mídia/documento"
                className="inline-flex h-8 sm:h-8.5 items-center gap-1 rounded-pill border border-line bg-raised px-2.5 sm:px-3 text-xs font-semibold text-ink shadow-2xs transition-all hover:border-action hover:bg-action hover:text-on-action cursor-pointer"
              >
                <span>Próximo</span>
                <ChevronRight size={15} strokeWidth={2.2} />
              </button>
            </div>
          </div>

          {/* Pílulas de acesso rápido aos documentos e fotos */}
          {showQuickPills && (
            <div className="flex items-center gap-1.5 overflow-x-auto pt-1.5 border-t border-line-subtle/70 no-scrollbar scrollbar-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
              {mediaBreakdown.imageIndices.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const targetIdx = mediaBreakdown.imageIndices[0];
                    setCurrentIndex(targetIdx);
                    if (
                      viewMode === MediaViewMode.BOOK &&
                      mediaBreakdown.imageIndices.length <= 1 &&
                      mediaBreakdown.pdfIndices.length > 0
                    ) {
                      handleSetViewMode(MediaViewMode.STANDARD);
                    }
                  }}
                  aria-label={`Ir para fotos (${mediaBreakdown.imageIndices.length})`}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-pill px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer border ${
                    activeImageNumber
                      ? 'bg-action text-on-action border-action shadow-2xs'
                      : 'bg-raised text-ink-muted border-line-subtle hover:border-ink-muted hover:text-ink'
                  }`}
                >
                  <Images size={12} />
                  <span>Fotos ({mediaBreakdown.imageIndices.length})</span>
                </button>
              )}

              {mediaBreakdown.pdfIndices.map((pdfFileIdx, docIdx) => {
                const isDocActive = currentIndex === pdfFileIdx;
                const docLabel =
                  mediaBreakdown.pdfIndices.length > 1
                    ? `Doc ${docIdx + 1}`
                    : 'Documento';
                const pdfFile = files[pdfFileIdx];
                const docTooltip = pdfFile?.caption?.trim() || `Abrir ${docLabel}`;

                return (
                  <button
                    key={pdfFile?.id || `doc-pill-${pdfFileIdx}`}
                    type="button"
                    onClick={() => setCurrentIndex(pdfFileIdx)}
                    title={docTooltip}
                    aria-label={`Ir para ${docLabel}`}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-pill px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer border ${
                      isDocActive
                        ? 'bg-action text-on-action border-action shadow-2xs'
                        : 'bg-raised text-ink-muted border-line-subtle hover:border-action/50 hover:text-ink'
                    }`}
                  >
                    <FileText size={12} />
                    <span>{docLabel}</span>
                  </button>
                );
              })}
            </div>
          )}
        </nav>
      )}

      {/* Barra de Seleção de Modo (Livro vs Padrão) responsiva */}
      {(canShowBookMode || activePdfUrl) && (
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 px-1 py-1">
          {canShowBookMode ? (
            <div className="inline-flex max-w-full flex-wrap rounded-pill border border-line bg-sunken p-1 shadow-xs">
              <button
                type="button"
                onClick={() => handleSetViewMode(MediaViewMode.BOOK)}
                title="Modo Livro (Flipbook)"
                aria-label="Modo Livro (Flipbook)"
                className={`flex items-center gap-1.5 rounded-pill px-3 sm:px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-all ${
                  viewMode === MediaViewMode.BOOK
                    ? 'bg-action text-on-action shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <BookOpen size={14} />
                <span>Modo Livro</span>
              </button>
              <button
                type="button"
                onClick={() => handleSetViewMode(MediaViewMode.STANDARD)}
                title="Modo Tradicional (Documento)"
                aria-label="Modo Padrão"
                className={`flex items-center gap-1.5 rounded-pill px-3 sm:px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-all ${
                  viewMode === MediaViewMode.STANDARD
                    ? 'bg-page text-ink shadow-xs border border-line/60'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <LayoutTemplate size={14} />
                <span>Modo Padrão</span>
              </button>
            </div>
          ) : <div />}

          {(activePdfUrl || (viewMode === MediaViewMode.BOOK && bookTargetPdfUrl)) && (
            <a
              href={activePdfUrl || bookTargetPdfUrl}
              target="_blank"
              rel="noreferrer"
              title="Abrir arquivo PDF original em nova aba"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-ink-muted hover:text-action transition-colors ml-auto whitespace-nowrap"
            >
              <ExternalLink size={15} />
              <span>PDF Original</span>
            </a>
          )}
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
        <BookReader
          key={bookTargetPdfUrl || 'images'}
          pdfUrl={bookTargetPdfUrl}
          initialPages={bookTargetPdfUrl ? [] : imagePages}
          title={activeFileTitle}
          mediaType={mediaType}
          downloadUrl={bookTargetPdfUrl || cleanUrl}
          initialPage={safeInitialPage}
        />
      ) : activePdfUrl ? (
        <DocumentReader
          key={activePdfUrl}
          title={activeFileTitle}
          downloadUrl={activePdfUrl}
          pdfUrl={activePdfUrl}
          initialPage={safeInitialPage || 1}
          onNextDocument={hasMultiple ? next : undefined}
          onPrevDocument={hasMultiple ? prev : undefined}
          nextDocumentLabel={nextDocumentLabel}
          prevDocumentLabel={prevDocumentLabel}
        />
      ) : (
        <figure className="group relative overflow-hidden rounded-card border border-line-subtle bg-sunken">
          <div className="relative flex min-h-[350px] w-full items-center justify-center bg-black/5">
            {isImage ? (
              imageStage.hasLoadError ? (
                <div
                  role="status"
                  aria-label="Mídia indisponível"
                  className="flex h-[350px] w-full flex-col items-center justify-center gap-3 p-6 text-center text-ink-muted"
                >
                  <div className="flex size-14 items-center justify-center rounded-2xl border border-line-subtle bg-surface shadow-xs">
                    <ImageOff size={26} className="text-ink-muted" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-ink">Mídia indisponível</p>
                    <p className="max-w-sm text-xs text-ink-muted">
                      O arquivo desta imagem não pôde ser carregado no momento.
                    </p>
                  </div>
                  {hasMultiple && (
                    <span className="absolute top-3 left-3 z-10 rounded-pill bg-black/60 px-2.5 py-1 text-2xs font-bold text-white shadow-xs backdrop-blur-xs">
                      {currentIndex + 1} / {files.length}
                    </span>
                  )}
                </div>
              ) : (
                <>
                  {imageStage.showProgressivePreview && imageStage.previewSrc && (
                    <img
                      key={`preview-${activeFile.id || imageStage.previewSrc}`}
                      src={imageStage.previewSrc}
                      alt=""
                      aria-hidden="true"
                      className="max-h-[600px] w-full object-contain"
                    />
                  )}
                  <img
                    key={activeFile.id || imageStage.displaySrc}
                    ref={handleStageImgRef}
                    src={imageStage.displaySrc}
                    decoding="async"
                    fetchPriority="high"
                    onLoad={imageStage.handleMainLoad}
                    onError={imageStage.handleMainError}
                    alt={activeFile.caption ? '' : itemTitle}
                    className={
                      imageStage.showProgressivePreview
                        ? 'pointer-events-none absolute inset-0 z-[1] h-full w-full max-h-[600px] object-contain opacity-0'
                        : 'relative z-[1] max-h-[600px] w-full object-contain opacity-100'
                    }
                  />
                  {hasMultiple && (
                    <span className="absolute top-3 left-3 z-10 rounded-pill bg-black/60 px-2.5 py-1 text-2xs font-bold text-white shadow-xs backdrop-blur-xs">
                      {currentIndex + 1} / {files.length}
                    </span>
                  )}
                </>
              )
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

            {/* Botão de Ampliar / Tela Cheia (apenas para imagens carregadas) */}
            {isImage && !imageStage.hasLoadError && (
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
                  onPointerEnter={() => imageStage.preloadIndex(prevIdx)}
                  aria-label="Imagem anterior"
                  className="absolute left-3 top-1/2 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-pill bg-raised/90 text-ink shadow-md backdrop-blur-sm transition-all hover:scale-110 hover:bg-action hover:text-on-action"
                >
                  <ChevronLeft size={22} />
                </button>

                <button
                  type="button"
                  onClick={next}
                  onPointerEnter={() => imageStage.preloadIndex(nextIdx)}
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
                  docNumber={
                    mediaBreakdown.pdfIndices.length > 1
                      ? mediaBreakdown.docNumberByIndex.get(idx)
                      : undefined
                  }
                  onPrefetch={() => imageStage.preloadIndex(idx)}
                  onClick={() => {
                    const clickedFile = files[idx];
                    const clickedIsImage = clickedFile
                      ? isImageMedia(clickedFile.mimeType, clickedFile.fileName || clickedFile.url)
                      : false;
                    setCurrentIndex(idx);
                    if (
                      clickedIsImage &&
                      viewMode === MediaViewMode.BOOK &&
                      mediaBreakdown.imageIndices.length <= 1 &&
                      mediaBreakdown.pdfIndices.length > 0
                    ) {
                      handleSetViewMode(MediaViewMode.STANDARD);
                    }
                  }}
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
          className="fixed inset-0 z-50 grid grid-rows-[auto_minmax(0,1fr)_auto] bg-black/95 backdrop-blur-md"
          onClick={() => setIsFullscreen(false)}
        >
          {/* Barra Superior do Lightbox */}
          <div className="relative z-20 flex items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4">
            {hasMultiple ? (
              <div
                onClick={(e) => e.stopPropagation()}
                className="rounded-full border border-white/15 bg-neutral-900/80 px-3.5 py-1.5 text-xs font-semibold text-white/90 shadow-md backdrop-blur-md"
              >
                {currentIndex + 1} de {files.length}
              </div>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2 sm:gap-3">
              {(activeFile.caption || activeFile.credit) && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowFullscreenCaption((prev) => !prev);
                  }}
                  aria-pressed={showFullscreenCaption}
                  title={showFullscreenCaption ? 'Ocultar legenda' : 'Mostrar legenda'}
                  className="flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-neutral-900/80 px-3.5 py-2 text-xs font-medium text-white/90 shadow-lg backdrop-blur-md transition-all duration-200 hover:border-white/30 hover:bg-neutral-800 hover:text-white active:scale-95"
                >
                  {showFullscreenCaption ? <EyeOff size={15} /> : <Eye size={15} />}
                  <span>{showFullscreenCaption ? 'Ocultar legenda' : 'Ver legenda'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsFullscreen(false);
                }}
                title="Fechar (Esc)"
                aria-label="Fechar visualizador em tela cheia"
                className="group flex cursor-pointer items-center gap-2 rounded-full border border-white/20 bg-neutral-900/80 px-4 py-2 text-white shadow-2xl backdrop-blur-md transition-all duration-200 hover:scale-105 hover:border-red-500 hover:bg-red-600 active:scale-95"
              >
                <X size={18} className="transition-transform duration-200 group-hover:rotate-90" />
                <span className="text-xs font-bold tracking-wider uppercase">Fechar</span>
              </button>
            </div>
          </div>

          {/* Área Central da Imagem (grid minmax(0,1fr) + h-full w-full garante enquadramento exato sem zoom/overflow) */}
          <div className="relative h-full w-full min-h-0 min-w-0 overflow-hidden px-3 py-2 sm:px-16">
            <div className="relative flex h-full w-full min-h-0 min-w-0 items-center justify-center">
              {imageStage.hasLoadError ? (
                <div
                  role="status"
                  aria-label="Mídia indisponível"
                  onClick={(e) => e.stopPropagation()}
                  className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-white/10 bg-neutral-900/80 px-8 py-10 text-center text-white/85 shadow-2xl backdrop-blur-md"
                >
                  <ImageOff size={32} className="text-white/60" />
                  <p className="text-sm font-semibold text-white">Mídia indisponível</p>
                  <p className="max-w-xs text-xs text-white/65">
                    O arquivo desta imagem não pôde ser carregado no momento.
                  </p>
                </div>
              ) : (
                <>
                  {imageStage.showProgressivePreview && imageStage.previewSrc && (
                    <img
                      key={`lightbox-preview-${activeFile.id || imageStage.previewSrc}`}
                      src={imageStage.previewSrc}
                      alt=""
                      aria-hidden="true"
                      onClick={(e) => e.stopPropagation()}
                      className="max-h-full max-w-full h-auto w-auto object-contain rounded-lg"
                    />
                  )}
                  <img
                    key={`lightbox-${activeFile.id || imageStage.displaySrc}`}
                    ref={handleStageImgRef}
                    src={imageStage.displaySrc}
                    decoding="async"
                    fetchPriority="high"
                    onClick={(e) => e.stopPropagation()}
                    onLoad={imageStage.handleMainLoad}
                    onError={imageStage.handleMainError}
                    alt={activeFile.caption ? '' : itemTitle}
                    className={
                      imageStage.showProgressivePreview
                        ? 'pointer-events-none absolute inset-0 z-[1] m-auto max-h-full max-w-full h-auto w-auto object-contain rounded-lg opacity-0'
                        : 'relative z-[1] max-h-full max-w-full h-auto w-auto object-contain rounded-lg shadow-2xl opacity-100'
                    }
                  />
                </>
              )}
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
                  className="absolute left-3 sm:left-5 top-1/2 z-20 flex size-11 sm:size-12 -translate-y-1/2 cursor-pointer items-center justify-center rounded-pill border border-white/10 bg-black/50 text-white backdrop-blur-md transition-all hover:bg-white/20 hover:scale-110"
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
                  className="absolute right-3 sm:right-5 top-1/2 z-20 flex size-11 sm:size-12 -translate-y-1/2 cursor-pointer items-center justify-center rounded-pill border border-white/10 bg-black/50 text-white backdrop-blur-md transition-all hover:bg-white/20 hover:scale-110"
                >
                  <ChevronRight size={24} />
                </button>
              </>
            )}
          </div>

          {/* Legenda Dedicada no Rodapé do Lightbox */}
          {(activeFile.caption || activeFile.credit) && showFullscreenCaption && (
            <div
              className="relative z-20 px-4 pb-4 pt-2 sm:px-6 sm:pb-5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mx-auto w-full max-w-3xl rounded-2xl border border-white/10 bg-neutral-900/90 px-5 py-3.5 text-left shadow-2xl backdrop-blur-md">
                <div className="max-h-28 overflow-y-auto pr-1">
                  {activeFile.caption && (
                    <p className="text-sm sm:text-[15px] leading-relaxed font-medium text-white/95">
                      {activeFile.caption}
                    </p>
                  )}
                  {activeFile.credit && (
                    <p className="mt-1 text-xs text-white/65">
                      Foto / Arquivo: {activeFile.credit}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
