'use client';

import React, { useState, useCallback } from 'react';
import { MediaType } from '@/generated/prisma';
import { cn } from '@/lib/utils';
import { MediaViewMode } from '@/components/book-reader/types';

interface ItemDetailLayoutProps {
  readonly mediaSlot: React.ReactNode;
  readonly infoSlot?: React.ReactNode;
  readonly headerSlot?: React.ReactNode;
  readonly detailsSlot?: React.ReactNode;
  readonly downloadsSlot?: React.ReactNode;
  readonly defaultMode?: MediaViewMode | 'standard' | 'book';
  readonly mediaType?: MediaType;
  readonly isDocument?: boolean;
  readonly onViewModeChange?: (mode: MediaViewMode) => void;
}

/**
 * Layout responsivo para a página de detalhe do item.
 *
 * - Modo padrão (standard para imagens/vídeos): Grid lado a lado (mídia à esquerda, info à direita)
 * - Modo leitura (livros e documentos):
 *     1. Cabeçalho no topo (título, badge e identificadores) ocupando a largura total acima do leitor
 *     2. Container do leitor de livro/documento centralizado full-width no meio
 *     3. Detalhes/campos (descrição, direitos autorais, publicado em, metadados) abaixo do documento
 *     4. Arquivos do item (DownloadManager) abaixo dos campos
 *
 * PRESERVAÇÃO DE ESTADO (REACT RECONCILIATION):
 * Mantém rigorosamente a mesma hierarquia de nós no DOM em ambos os modos, usando reordenação
 * via CSS flexbox/grid. Isso elimina desmontagens (unmount) acidentais do MediaViewer/BookReader
 * ao alternar entre modos de visualização.
 */
export function ItemDetailLayout({
  mediaSlot,
  infoSlot,
  headerSlot,
  detailsSlot,
  downloadsSlot,
  defaultMode = MediaViewMode.STANDARD,
  mediaType,
  isDocument,
  onViewModeChange,
}: ItemDetailLayoutProps): React.JSX.Element {
  const isDocumentOrBook =
    isDocument ??
    (mediaType === MediaType.LIVRO ||
      mediaType === MediaType.DOCUMENTO ||
      defaultMode === MediaViewMode.BOOK);

  const [viewMode, setViewMode] = useState<MediaViewMode>(() => {
    if (mediaType === MediaType.LIVRO) return MediaViewMode.BOOK;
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

  const isReadingLayout = isDocumentOrBook || viewMode === MediaViewMode.BOOK;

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

  const hasSeparatedSlots = Boolean(headerSlot || detailsSlot);

  if (hasSeparatedSlots) {
    if (isReadingLayout) {
      return (
        <div className="w-full flex flex-col gap-4 sm:gap-6">
          {/* Slot 0: Cabeçalho (Título, badge, ano) — sempre acima em modo leitura */}
          <div className="w-full min-w-0 order-1">
            {headerSlot}
          </div>

          {/* Slot 1: Container de Mídia/Livro/Documento — no meio no modo leitura ocupando largura total */}
          <div className="w-full min-w-0 order-2">
            {mediaSlotWithProps}
          </div>

          {/* Slot 2: Metadados / Campos (Descrição, Evento, Localização, Data, Pessoas, Direitos) — abaixo do leitor */}
          <div className="w-full min-w-0 order-3 pt-4 sm:pt-6 border-t border-line-subtle max-w-4xl">
            {detailsSlot}
          </div>

          {/* Slot 3: Arquivos do Item (DownloadManager) — abaixo dos campos */}
          {downloadsSlot && (
            <div className="w-full min-w-0 order-4 pt-4 sm:pt-6 border-t border-line-subtle max-w-4xl">
              {downloadsSlot}
            </div>
          )}
        </div>
      );
    }

    // Modo Padrão (Imagens, Vídeos, Áudios): Grid de 2 colunas lado a lado
    // Coluna 1 (Esquerda): Mídia + Downloads
    // Coluna 2 (Direita): Cabeçalho (Título, badge, data) + Detalhes (Descrição, metadados) fluindo juntos sem nenhum espaço em branco!
    return (
      <div className="w-full grid gap-8 lg:gap-12 grid-cols-1 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] items-start">
        {/* Coluna 1 (Esquerda no desktop): Mídia e Downloads */}
        <div className="w-full min-w-0 flex flex-col gap-6 order-2 lg:order-none lg:col-start-1">
          {mediaSlotWithProps}
          {downloadsSlot && (
            <div className="w-full min-w-0">
              {downloadsSlot}
            </div>
          )}
        </div>

        {/* Coluna 2 (Direita no desktop): Cabeçalho e Detalhes integrados sem buraco */}
        <div className="w-full min-w-0 flex flex-col gap-6 order-1 lg:order-none lg:col-start-2">
          {headerSlot}
          {detailsSlot}
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'w-full',
        isReadingLayout
          ? 'flex flex-col gap-6 lg:gap-8'
          : 'grid gap-8 lg:gap-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]',
      )}
    >
      {/* Slot de Mídia: em mobile fica SEMPRE no topo; em desktop no modo livro fica embaixo ocupando 100% */}
      <div className={cn('w-full min-w-0', isReadingLayout && 'lg:order-2')}>
        {mediaSlotWithProps}
      </div>

      {/* Slot de Informações: em mobile fica SEMPRE abaixo da mídia; em desktop no modo livro fica em cima */}
      <div className={cn('w-full min-w-0', isReadingLayout && 'lg:order-1')}>
        {infoSlot}
      </div>
    </div>
  );
}
