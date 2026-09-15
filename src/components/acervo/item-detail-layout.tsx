'use client';

import React, { useState, useCallback } from 'react';
import { MediaType } from '@/generated/prisma';
import { cn } from '@/lib/utils';
import { MediaViewMode } from '@/components/book-reader/types';

interface ItemDetailLayoutProps {
  readonly mediaSlot: React.ReactNode;
  readonly infoSlot: React.ReactNode;
  readonly defaultMode?: MediaViewMode | 'standard' | 'book';
  readonly mediaType?: MediaType;
  readonly onViewModeChange?: (mode: MediaViewMode) => void;
}

/**
 * Layout responsivo para a página de detalhe do item.
 *
 * - Modo padrão (standard): Grid lado a lado (mídia à esquerda, info à direita)
 * - Modo livro (book): Informações em cima (order-1), BookReader full-width embaixo (order-2)
 *
 * PRESERVAÇÃO DE ESTADO (REACT RECONCILIATION):
 * Mantém rigorosamente a mesma hierarquia de nós no DOM em ambos os modos, usando reordenação
 * via CSS flexbox/grid. Isso elimina desmontagens (unmount) acidentais do MediaViewer/BookReader
 * ao alternar entre modos de visualização.
 */
export function ItemDetailLayout({
  mediaSlot,
  infoSlot,
  defaultMode = MediaViewMode.STANDARD,
  mediaType,
  onViewModeChange,
}: ItemDetailLayoutProps): React.JSX.Element {
  const isBookType = mediaType === MediaType.LIVRO;
  const [viewMode, setViewMode] = useState<MediaViewMode>(() => {
    if (isBookType) return MediaViewMode.BOOK;
    if (defaultMode === MediaViewMode.BOOK) return MediaViewMode.BOOK;
    return MediaViewMode.STANDARD;
  });

  const handleViewModeChange = useCallback(
    (mode: MediaViewMode) => {
      setViewMode(mode);
      onViewModeChange?.(mode);
    },
    [onViewModeChange],
  );

  const isBookMode = isBookType || viewMode === MediaViewMode.BOOK;

  const mediaSlotWithProps =
    React.isValidElement(mediaSlot) && typeof mediaSlot.type !== 'string'
      ? React.cloneElement(
          mediaSlot as React.ReactElement<{
            viewMode?: MediaViewMode | 'standard' | 'book';
            onViewModeChange?: (mode: MediaViewMode) => void;
          }>,
          {
            viewMode,
            onViewModeChange: handleViewModeChange,
          },
        )
      : mediaSlot;

  return (
    <div
      className={cn(
        'w-full',
        isBookMode
          ? 'flex flex-col gap-6 lg:gap-8'
          : 'grid gap-8 lg:gap-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]',
      )}
    >
      {/* Slot de Mídia: em mobile fica SEMPRE no topo; em desktop no modo livro fica embaixo ocupando 100% */}
      <div className={cn('w-full min-w-0', isBookMode && 'lg:order-2')}>
        {mediaSlotWithProps}
      </div>

      {/* Slot de Informações: em mobile fica SEMPRE abaixo da mídia; em desktop no modo livro fica em cima */}
      <div className={cn('w-full min-w-0', isBookMode && 'lg:order-1')}>
        {infoSlot}
      </div>
    </div>
  );
}
