'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { isImageMedia } from '@/lib/acervo';
import { resolveDisplayImageUrl } from '@/lib/storage/media-variants';

export interface ImageStageFile {
  readonly id?: string;
  readonly url: string;
  readonly thumbnailUrl?: string | null;
  readonly mimeType?: string | null;
  readonly fileName?: string | null;
}

const MAX_CACHE_ENTRIES = 250;
const ADJACENT_PRELOAD_OFFSETS = [1, -1, 2, -2] as const;

const loadedImageUrls = new Set<string>();
const failedDisplayUrls = new Set<string>();
const inFlightUrls = new Set<string>();

function rememberLoadedUrl(url: string): void {
  if (loadedImageUrls.size >= MAX_CACHE_ENTRIES) {
    const oldest = loadedImageUrls.values().next().value;
    if (oldest) loadedImageUrls.delete(oldest);
  }
  loadedImageUrls.add(url);
}

function rememberFailedUrl(url: string): void {
  if (failedDisplayUrls.size >= MAX_CACHE_ENTRIES) {
    const oldest = failedDisplayUrls.values().next().value;
    if (oldest) failedDisplayUrls.delete(oldest);
  }
  failedDisplayUrls.add(url);
}

/**
 * Resolve a melhor URL de exibição para uma imagem levando em conta falhas já
 * conhecidas do derivado `/webp/` (evitando 2 roundtrips repetidos).
 */
export function resolveEffectiveDisplayImageUrl(
  file: Pick<ImageStageFile, 'url' | 'thumbnailUrl'>,
): string {
  const preferred = resolveDisplayImageUrl(file.url, file.thumbnailUrl);
  if (preferred !== file.url && failedDisplayUrls.has(preferred)) {
    return file.url;
  }
  return preferred;
}

/**
 * Pré-carrega e pré-decodifica uma imagem no cache do navegador de forma idempotente.
 * Se o derivado `/webp/` falhar, memoriza a falha e pré-carrega imediatamente a URL original.
 */
export function preloadStageImage(
  file: ImageStageFile | undefined | null,
): void {
  if (typeof window === 'undefined' || typeof Image === 'undefined' || !file) {
    return;
  }
  if (!isImageMedia(file.mimeType, file.fileName || file.url)) {
    return;
  }

  const targetUrl = resolveEffectiveDisplayImageUrl(file);
  if (!targetUrl || loadedImageUrls.has(targetUrl) || inFlightUrls.has(targetUrl)) {
    return;
  }

  inFlightUrls.add(targetUrl);
  const img = new Image();
  img.decoding = 'async';

  img.onload = () => {
    inFlightUrls.delete(targetUrl);
    rememberLoadedUrl(targetUrl);
    if (typeof img.decode === 'function') {
      img.decode().catch(() => {});
    }
  };

  img.onerror = () => {
    inFlightUrls.delete(targetUrl);
    if (targetUrl !== file.url) {
      rememberFailedUrl(targetUrl);
      preloadStageImage(file);
    }
  };

  img.src = targetUrl;
}

/**
 * Limpa caches em memória (utilizado exclusivamente em testes automatizados).
 */
export function resetImageStageCache(): void {
  loadedImageUrls.clear();
  failedDisplayUrls.clear();
  inFlightUrls.clear();
}

export interface UseImageStageViewModelParams {
  readonly files: ReadonlyArray<ImageStageFile>;
  readonly currentIndex: number;
  readonly isActiveImage: boolean;
}

export interface ImageStageViewModel {
  readonly displaySrc: string;
  readonly previewSrc: string | null;
  readonly isMainLoaded: boolean;
  readonly hasLoadError: boolean;
  readonly showProgressivePreview: boolean;
  readonly handleMainLoad: () => void;
  readonly handleMainError: () => void;
  readonly preloadIndex: (index: number) => void;
}

/**
 * ViewModel (MVVM) do palco de imagens do MediaViewer.
 * Elimina a latência de 1–1.5s na troca de imagens do carrossel combinando:
 * 1. Pré-carregamento assíncrono dos vizinhos (±1, ±2) e sob hover/foco nas miniaturas;
 * 2. Camada progressiva instantânea (0ms) usando a miniatura já decodificada em RAM;
 * 3. Cache em memória de URLs já decodificadas e de fallbacks `/webp/` → original.
 */
export function useImageStageViewModel({
  files,
  currentIndex,
  isActiveImage,
}: UseImageStageViewModelParams): ImageStageViewModel {
  const activeFile = files[currentIndex] || files[0];

  const [fallbackState, setFallbackState] = useState<{
    readonly fileKey: string;
    readonly useOriginal: boolean;
  }>({ fileKey: '', useOriginal: false });

  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(null);

  const activeFileKey = activeFile ? `${activeFile.id ?? ''}:${activeFile.url}` : '';

  const displaySrc = useMemo(() => {
    if (!activeFile || !isActiveImage) return '';
    if (fallbackState.fileKey === activeFileKey && fallbackState.useOriginal) {
      return activeFile.url;
    }
    return resolveEffectiveDisplayImageUrl(activeFile);
  }, [activeFile, isActiveImage, fallbackState, activeFileKey]);

  const isAlreadyCached = Boolean(displaySrc && loadedImageUrls.has(displaySrc));
  const isMainLoaded = isAlreadyCached || (Boolean(displaySrc) && loadedKey === displaySrc);

  const previewSrc = useMemo(() => {
    if (!activeFile || !isActiveImage) return null;
    const thumb = activeFile.thumbnailUrl?.trim();
    if (!thumb || thumb === displaySrc) return null;
    return thumb;
  }, [activeFile, isActiveImage, displaySrc]);

  // Pré-carrega vizinhos imediatos (±1, ±2) sempre que o índice ativo muda
  useEffect(() => {
    if (files.length <= 1) return;
    for (const offset of ADJACENT_PRELOAD_OFFSETS) {
      const targetIndex = (currentIndex + offset + files.length) % files.length;
      if (targetIndex === currentIndex) continue;
      preloadStageImage(files[targetIndex]);
    }
  }, [files, currentIndex]);

  const preloadIndex = useCallback(
    (index: number) => {
      if (index < 0 || index >= files.length) return;
      preloadStageImage(files[index]);
    },
    [files],
  );

  const handleMainLoad = useCallback(() => {
    if (!displaySrc) return;
    rememberLoadedUrl(displaySrc);
    setLoadedKey(displaySrc);
    setFailedKey((prev) => (prev === activeFileKey ? null : prev));
  }, [displaySrc, activeFileKey]);

  const handleMainError = useCallback(() => {
    if (!activeFile) return;
    if (displaySrc && displaySrc !== activeFile.url) {
      rememberFailedUrl(displaySrc);
      setFallbackState({ fileKey: activeFileKey, useOriginal: true });
      return;
    }
    setFailedKey(activeFileKey);
    if (displaySrc) {
      setLoadedKey(displaySrc);
    }
  }, [activeFile, activeFileKey, displaySrc]);

  const hasLoadError = Boolean(isActiveImage && activeFile && failedKey === activeFileKey);

  return {
    displaySrc,
    previewSrc,
    isMainLoaded,
    hasLoadError,
    showProgressivePreview: Boolean(previewSrc && !isMainLoaded && !hasLoadError),
    handleMainLoad,
    handleMainError,
    preloadIndex,
  };
}
