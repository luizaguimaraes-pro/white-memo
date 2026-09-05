'use client';

import { useState, useSyncExternalStore, useMemo, useRef } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useBodyScrollLock } from '@/hooks/use-body-scroll-lock';
import {
  GripVertical,
  Star,
  Crosshair,
  LayoutGrid,
  List,
  Trash2,
  CheckSquare,
  Square,
  ZoomIn,
  Check,
  Undo2,
  ExternalLink,
  Tag,
  ImagePlus,
  ImageOff,
} from 'lucide-react';
import { formatBytes } from '@/components/admin/ui';
import { isImageMedia, resolveMediaType, getMediaBadgeLabel } from '@/lib/acervo';
import { MediaType } from '@/generated/prisma';
import { parseMediaFraming, encodeFramingValue } from '@/lib/media/framing';
import { MediaFramingModal } from '@/components/admin/media-framing-modal';
import { MediaPlaceholder } from '@/components/admin/media-placeholder';

export interface StoredMedia {
  id: string;
  url: string;
  thumbnailUrl?: string | null;
  fileName: string;
  originalName?: string | null;
  mimeType?: string | null;
  sizeBytes?: number | null;
  checksum?: string | null;
  caption: string | null;
}

const emptySubscribe = () => () => {};

export function MediaList({
  items,
  orderName,
  captionPrefix,
  removeName,
  coverName = 'capaArquivo',
  captionPlaceholder = 'Adicionar legenda...',
}: {
  items: StoredMedia[];
  /** Campo escondido que leva a ordem final, ids separados por vírgula. */
  orderName: string;
  /** Prefixo do campo de legenda. O id entra no nome: `legenda:<id>`. */
  captionPrefix: string;
  /** Campo de remoção. Cada marcado manda o id. */
  removeName: string;
  /** Quando informado, mostra a escolha de capa. O primeiro da ordem é o padrão. */
  coverName?: string;
  captionPlaceholder?: string;
}) {
  const [ordered, setOrdered] = useState(items);
  const firstVisualItem = items.find(
    (m) => isImageMedia(m.mimeType, m.originalName || m.fileName || m.url) || !!m.thumbnailUrl,
  );
  const [selectedCoverId, setSelectedCoverId] = useState<string>(firstVisualItem?.id ?? items[0]?.id ?? '');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [removedIds, setRemovedIds] = useState<Set<string>>(new Set());

  // Capas personalizadas atribuídas nesta sessão para arquivos de documento (ex: PDFs)
  const [docCovers, setDocCovers] = useState<Record<string, { file?: File; previewUrl: string }>>({});
  const [removedDocCoverIds, setRemovedDocCoverIds] = useState<Set<string>>(new Set());

  // Mapa de enquadramento por id do arquivo
  const [framings, setFramings] = useState<
    Record<string, { focalPoint: { x: number; y: number }; fitMode: 'cover' | 'contain' }>
  >(() => {
    const map: Record<string, { focalPoint: { x: number; y: number }; fitMode: 'cover' | 'contain' }> = {};
    items.forEach((item) => {
      const parsed = parseMediaFraming(item.url);
      map[item.id] = { focalPoint: parsed.focalPoint, fitMode: parsed.fitMode };
    });
    return map;
  });

  // Modal de enquadramento ativo
  const [activeFramingMedia, setActiveFramingMedia] = useState<{ id: string; url: string; fileName: string } | null>(
    null,
  );

  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function onDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setOrdered((prev) => {
      const oldIndex = prev.findIndex((m) => m.id === active.id);
      const newIndex = prev.findIndex((m) => m.id === over.id);
      const next = arrayMove(prev, oldIndex, newIndex);
      const firstVisual = next.find(
        (m) =>
          isImageMedia(m.mimeType, m.originalName || m.fileName || m.url) ||
          !!m.thumbnailUrl ||
          !!docCovers[m.id],
      );
      if (firstVisual && next[0]?.id === firstVisual.id) {
        setSelectedCoverId(firstVisual.id);
      }
      return next;
    });
  }

  function handleSetCover(targetId: string) {
    setOrdered((prev) => {
      const targetIndex = prev.findIndex((m) => m.id === targetId);
      if (targetIndex < 0) return prev;
      const target = prev[targetIndex];
      const remaining = prev.filter((m) => m.id !== targetId);
      const next = [target, ...remaining];
      setSelectedCoverId(target.id);
      return next;
    });
  }

  function handleSetDocumentCover(mediaId: string, file: File) {
    const previewUrl = URL.createObjectURL(file);
    setDocCovers((prev) => ({
      ...prev,
      [mediaId]: { file, previewUrl },
    }));
    setRemovedDocCoverIds((prev) => {
      const next = new Set(prev);
      next.delete(mediaId);
      return next;
    });
    handleSetCover(mediaId);
  }

  function handleRemoveDocumentCover(mediaId: string) {
    setDocCovers((prev) => {
      const next = { ...prev };
      delete next[mediaId];
      return next;
    });
    setRemovedDocCoverIds((prev) => new Set(prev).add(mediaId));
  }

  function handleSaveFraming(mediaId: string, focalPoint: { x: number; y: number }, fitMode: 'cover' | 'contain') {
    setFramings((prev) => ({
      ...prev,
      [mediaId]: { focalPoint, fitMode },
    }));
  }

  const toggleRemove = (id: string) => {
    setRemovedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleSelectAllRemoval = () => {
    if (removedIds.size === ordered.length) {
      setRemovedIds(new Set());
    } else {
      setRemovedIds(new Set(ordered.map((m) => m.id)));
    }
  };

  // Estatísticas do lote de arquivos
  const stats = useMemo(() => {
    let totalBytes = 0;
    let imageCount = 0;
    let docCount = 0;
    let otherCount = 0;

    ordered.forEach((m) => {
      if (m.sizeBytes) totalBytes += m.sizeBytes;
      const mime = m.mimeType ?? '';
      if (mime.startsWith('image/')) imageCount++;
      else if (mime.includes('pdf') || mime.includes('document') || mime.includes('text')) docCount++;
      else otherCount++;
    });

    return { totalBytes, imageCount, docCount, otherCount, total: ordered.length };
  }, [ordered]);

  if (ordered.length === 0) return null;

  const firstVisualInOrder = ordered.find(
    (m) =>
      isImageMedia(m.mimeType, m.originalName || m.fileName || m.url) ||
      (!!m.thumbnailUrl && !removedDocCoverIds.has(m.id)) ||
      !!docCovers[m.id],
  );

  const effectiveCoverId =
    ordered[0] &&
    (isImageMedia(ordered[0].mimeType, ordered[0].originalName || ordered[0].fileName || ordered[0].url) ||
      (!!ordered[0].thumbnailUrl && !removedDocCoverIds.has(ordered[0].id)) ||
      !!docCovers[ordered[0].id])
      ? ordered[0].id
      : firstVisualInOrder?.id ?? selectedCoverId;

  return (
    <div className="space-y-4">
      {/* Hidden inputs para formulário: ordem exata e capa */}
      <input type="hidden" name={orderName} value={ordered.map((m) => m.id).join(',')} />
      {coverName && <input type="hidden" name={coverName} value={effectiveCoverId} />}

      {/* Hidden inputs para persistir as diretivas de enquadramento de cada mídia */}
      {ordered.map((media) => {
        const framing = framings[media.id];
        if (!framing) return null;
        return (
          <input
            key={`enq-${media.id}`}
            type="hidden"
            name={`enquadramento:${media.id}`}
            value={encodeFramingValue(framing.focalPoint, framing.fitMode)}
          />
        );
      })}

      {/* Hidden inputs para os itens marcados para remoção */}
      {Array.from(removedIds).map((id) => (
        <input key={`rem-${id}`} type="hidden" name={removeName} value={id} />
      ))}

      {/* Hidden inputs para capas de documentos removidas */}
      {Array.from(removedDocCoverIds).map((id) => (
        <input key={`rem-capa-${id}`} type="hidden" name="removerCapaDocumento" value={id} />
      ))}

      {/* Barra de Ferramentas: Estatísticas, Ações em Lote e Seletor de Modo */}
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-raised p-3.5 sm:flex-row sm:items-center sm:justify-between shadow-2xs">
        <div className="flex flex-wrap items-center gap-3.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center rounded-full bg-action/10 px-3 py-1 text-xs font-bold text-action">
              {stats.total} {stats.total === 1 ? 'arquivo' : 'arquivos'}
            </span>
            <span className="text-xs text-ink-muted">
              ({stats.imageCount > 0 && `${stats.imageCount} ${stats.imageCount === 1 ? 'foto' : 'fotos'}`}
              {stats.docCount > 0 && `${stats.imageCount > 0 ? ', ' : ''}${stats.docCount} doc(s)`}
              {stats.otherCount > 0 && `, ${stats.otherCount} outro(s)`} • {formatBytes(stats.totalBytes)})
            </span>
          </div>

          <div className="h-4 w-px bg-line hidden sm:block" />

          {/* Ação em lote de remoção */}
          <button
            type="button"
            onClick={toggleSelectAllRemoval}
            className="inline-flex items-center gap-2 text-xs font-medium text-ink-2 hover:text-ink transition-colors cursor-pointer"
          >
            {removedIds.size === ordered.length ? (
              <CheckSquare size={15} className="text-danger-ink" />
            ) : removedIds.size > 0 ? (
              <CheckSquare size={15} className="text-action" />
            ) : (
              <Square size={15} className="text-ink-muted" />
            )}
            <span>
              {removedIds.size === ordered.length
                ? 'Desmarcar todos'
                : removedIds.size > 0
                ? `${removedIds.size} selecionado(s) para remoção`
                : 'Selecionar todos para remoção'}
            </span>
          </button>
        </div>

        {/* Alternador de Visualização (Grade / Lista) */}
        <div className="flex items-center gap-1 rounded-xl bg-surface p-1 border border-line-subtle self-end sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            aria-label="Modo Grade"
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
              viewMode === 'grid'
                ? 'bg-raised text-ink shadow-xs border border-line-subtle'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <LayoutGrid size={14} />
            <span>Grade</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('list')}
            aria-label="Modo Lista"
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
              viewMode === 'list'
                ? 'bg-raised text-ink shadow-xs border border-line-subtle'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <List size={14} />
            <span>Lista</span>
          </button>
        </div>
      </div>

      {/* Renderização Responsiva com dnd-kit */}
      {isMounted ? (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          {viewMode === 'grid' ? (
            <SortableContext items={ordered.map((m) => m.id)} strategy={rectSortingStrategy}>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {ordered.map((media, index) => {
                  const docCover = docCovers[media.id];
                  const activeCoverUrl = docCover
                    ? docCover.previewUrl
                    : removedDocCoverIds.has(media.id)
                    ? null
                    : media.thumbnailUrl;

                  return (
                    <GridCard
                      key={media.id}
                      media={media}
                      index={index}
                      isCover={effectiveCoverId === media.id}
                      isRemoved={removedIds.has(media.id)}
                      customCoverUrl={activeCoverUrl}
                      onSetCover={() => handleSetCover(media.id)}
                      onSetDocumentCover={(file) => handleSetDocumentCover(media.id, file)}
                      onRemoveDocumentCover={() => handleRemoveDocumentCover(media.id)}
                      onToggleRemove={() => toggleRemove(media.id)}
                      framing={framings[media.id] ?? { focalPoint: { x: 50, y: 50 }, fitMode: 'cover' }}
                      onOpenFraming={() =>
                        setActiveFramingMedia({
                          id: media.id,
                          url: activeCoverUrl ?? media.url,
                          fileName: media.fileName,
                        })
                      }
                      captionPrefix={captionPrefix}
                      captionPlaceholder={captionPlaceholder}
                    />
                  );
                })}
              </div>
            </SortableContext>
          ) : (
            <SortableContext items={ordered.map((m) => m.id)} strategy={verticalListSortingStrategy}>
              <ul className="flex flex-col gap-2.5">
                {ordered.map((media, index) => {
                  const docCover = docCovers[media.id];
                  const activeCoverUrl = docCover
                    ? docCover.previewUrl
                    : removedDocCoverIds.has(media.id)
                    ? null
                    : media.thumbnailUrl;

                  return (
                    <ListRow
                      key={media.id}
                      media={media}
                      index={index}
                      isCover={effectiveCoverId === media.id}
                      isRemoved={removedIds.has(media.id)}
                      customCoverUrl={activeCoverUrl}
                      onSetCover={() => handleSetCover(media.id)}
                      onSetDocumentCover={(file) => handleSetDocumentCover(media.id, file)}
                      onRemoveDocumentCover={() => handleRemoveDocumentCover(media.id)}
                      onToggleRemove={() => toggleRemove(media.id)}
                      framing={framings[media.id] ?? { focalPoint: { x: 50, y: 50 }, fitMode: 'cover' }}
                      onOpenFraming={() =>
                        setActiveFramingMedia({
                          id: media.id,
                          url: activeCoverUrl ?? media.url,
                          fileName: media.fileName,
                        })
                      }
                      captionPrefix={captionPrefix}
                      captionPlaceholder={captionPlaceholder}
                    />
                  );
                })}
              </ul>
            </SortableContext>
          )}
        </DndContext>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {ordered.map((media, index) => (
            <div key={media.id} className="rounded-2xl border border-line bg-raised p-4 h-64 animate-pulse">
              <div className="h-40 bg-sunken rounded-xl mb-3" />
              <div className="h-4 bg-line-subtle rounded w-3/4 mb-2" />
              <div className="h-3 bg-line-subtle rounded w-1/2" />
            </div>
          ))}
        </div>
      )}

      {/* Modal de Ajuste de Área de Foco */}
      {activeFramingMedia && (
        <MediaFramingModal
          isOpen={true}
          onClose={() => setActiveFramingMedia(null)}
          imageUrl={activeFramingMedia.url}
          fileName={activeFramingMedia.fileName}
          initialFocalPoint={framings[activeFramingMedia.id]?.focalPoint ?? { x: 50, y: 50 }}
          initialFitMode={framings[activeFramingMedia.id]?.fitMode ?? 'cover'}
          onSave={(focalPoint, fitMode) => handleSaveFraming(activeFramingMedia.id, focalPoint, fitMode)}
        />
      )}
    </div>
  );
}

/**
 * Card Elegante, Espaçoso e Limpo (Zero Sobreposição, Sem Cortes)
 */
function GridCard({
  media,
  index,
  isCover,
  isRemoved,
  customCoverUrl,
  onSetCover,
  onSetDocumentCover,
  onRemoveDocumentCover,
  onToggleRemove,
  framing,
  onOpenFraming,
  captionPrefix,
  captionPlaceholder,
}: {
  media: StoredMedia;
  index: number;
  isCover: boolean;
  isRemoved: boolean;
  customCoverUrl?: string | null;
  onSetCover: () => void;
  onSetDocumentCover: (file: File) => void;
  onRemoveDocumentCover: () => void;
  onToggleRemove: () => void;
  framing: { focalPoint: { x: number; y: number }; fitMode: 'cover' | 'contain' };
  onOpenFraming: () => void;
  captionPrefix: string;
  captionPlaceholder: string;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: media.id,
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  useBodyScrollLock(isZoomOpen);

  const mime = media.mimeType ?? '';
  const mediaType = resolveMediaType(media.mimeType, media.originalName || media.fileName || media.url);
  const isDirectImage = mediaType === MediaType.IMAGEM;
  const hasVisualCover = isDirectImage || !!customCoverUrl;

  const badgeLabel = getMediaBadgeLabel(media.mimeType, media.fileName || media.url);

  const cleanFileUrl = media.url.split('?')[0];
  const displayImageUrl = isDirectImage ? media.thumbnailUrl ?? media.url : customCoverUrl ?? null;
  const cleanDisplayImageUrl = displayImageUrl ? parseMediaFraming(displayImageUrl).cleanUrl : null;

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`group relative flex flex-col rounded-2xl border bg-raised overflow-hidden transition-all duration-200 shadow-2xs ${
        isDragging
          ? 'z-30 border-action bg-action/5 shadow-xl ring-2 ring-action scale-[1.02]'
          : isRemoved
          ? 'border-danger-ink/40 bg-danger-ink/5 opacity-75'
          : isCover
          ? 'border-action ring-1.5 ring-action shadow-xs'
          : 'border-line hover:border-line-subtle hover:shadow-xs'
      }`}
    >
      {/* 1. Header do Card: Índice Limpo, Badge de Capa e Drag Handle */}
      <div className="flex items-center justify-between px-3 py-2 bg-surface/50 border-b border-line-subtle">
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-xs font-bold text-ink-muted bg-surface px-1.5 py-0.5 rounded-md border border-line-subtle">
            #{index + 1}
          </span>

          {isCover && hasVisualCover && (
            <span className="inline-flex items-center gap-1 rounded-full bg-action/10 border border-action/20 text-action px-2 py-0.5 text-[11px] font-bold whitespace-nowrap">
              <Star size={11} className="fill-current" />
              <span>Capa do Acervo</span>
            </span>
          )}
        </div>

        <button
          type="button"
          {...attributes}
          {...listeners}
          title="Arrastar para reordenar posição"
          className="cursor-grab touch-none rounded-lg p-1 text-ink-muted hover:text-ink hover:bg-surface-2-hover active:cursor-grabbing transition-colors"
        >
          <GripVertical size={15} />
        </button>
      </div>

      {/* 2. Área de Mídia / Imagem ou Placeholder Blueprint */}
      <div className="relative h-44 w-full bg-sunken overflow-hidden flex items-center justify-center border-b border-line-subtle">
        {hasVisualCover && displayImageUrl ? (
          <div className="relative h-full w-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={cleanDisplayImageUrl || displayImageUrl}
              alt={media.fileName}
              style={{
                objectPosition: `${framing.focalPoint.x}% ${framing.focalPoint.y}%`,
                objectFit: framing.fitMode,
              }}
              className="h-full w-full transition-transform duration-300 group-hover:scale-105"
            />
            {!isDirectImage && (
              <span className="absolute top-2 left-2 rounded-md bg-black/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-xs backdrop-blur-xs">
                {badgeLabel}
              </span>
            )}
          </div>
        ) : (
          <div className="h-full w-full block select-none">
            <MediaPlaceholder
              kind={mediaType}
              label={badgeLabel}
            />
          </div>
        )}

        {/* Barra de Ações Rápidas Flutuante no Hover */}
        <div className="absolute inset-0 z-30 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-wrap items-center justify-center gap-1.5 p-2 backdrop-blur-[2px]">
          {hasVisualCover ? (
            <>
              <button
                type="button"
                onClick={onOpenFraming}
                className="inline-flex items-center gap-1 rounded-full bg-page/95 dark:bg-raised/95 px-2.5 py-1 text-xs font-semibold text-ink shadow-md border border-line hover:border-action hover:text-action transition-all cursor-pointer whitespace-nowrap"
              >
                <Crosshair size={12} className="text-action" />
                <span>Foco</span>
              </button>

              {isDirectImage ? (
                <button
                  type="button"
                  onClick={() => setIsZoomOpen(true)}
                  title="Visualizar em tamanho grande"
                  className="inline-flex items-center gap-1 rounded-full bg-page/95 dark:bg-raised/95 px-2.5 py-1 text-xs font-semibold text-ink shadow-md border border-line hover:bg-surface-2-hover transition-all cursor-pointer whitespace-nowrap"
                >
                  <ZoomIn size={12} />
                  <span>Ampliar</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }}
                    title="Alterar imagem de capa deste documento"
                    className="inline-flex items-center gap-1 rounded-full bg-page/95 dark:bg-raised/95 px-2.5 py-1 text-xs font-semibold text-ink shadow-md border border-line hover:border-action hover:text-action transition-all cursor-pointer whitespace-nowrap"
                  >
                    <ImagePlus size={12} className="text-action" />
                    <span>Trocar capa</span>
                  </button>
                  <button
                    type="button"
                    onClick={onRemoveDocumentCover}
                    title="Remover imagem de capa deste documento"
                    className="inline-flex items-center gap-1 rounded-full bg-page/95 dark:bg-raised/95 px-2.5 py-1 text-xs font-semibold text-danger-ink shadow-md border border-danger-ink/30 hover:bg-danger-ink/10 transition-all cursor-pointer whitespace-nowrap"
                    aria-label="Remover imagem de capa"
                  >
                    <ImageOff size={12} />
                    <span>Remover capa</span>
                  </button>
                </>
              )}
            </>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  fileInputRef.current?.click();
                }}
                title="Adicionar uma imagem de capa para este documento"
                className="inline-flex items-center gap-1 rounded-full bg-action px-3 py-1 text-xs font-semibold text-on-action shadow-md hover:bg-action-hover transition-all cursor-pointer whitespace-nowrap"
              >
                <ImagePlus size={12} />
                <span>Definir capa</span>
              </button>

              <a
                href={cleanFileUrl}
                target="_blank"
                rel="noreferrer"
                title="Abrir ou baixar documento original"
                className="inline-flex items-center gap-1 rounded-full bg-page/95 dark:bg-raised/95 px-2.5 py-1 text-xs font-semibold text-ink shadow-md border border-line hover:bg-surface-2-hover transition-all cursor-pointer whitespace-nowrap"
              >
                <ExternalLink size={12} />
                <span>Abrir</span>
              </a>
            </div>
          )}
        </div>
      </div>

      {/* 3. Informações do Arquivo e Campo de Legenda */}
      <div className="flex flex-1 flex-col p-3 justify-between gap-2.5">
        <div>
          <div className="flex items-start justify-between gap-1.5">
            <a
              href={cleanFileUrl}
              target="_blank"
              rel="noreferrer"
              title={media.originalName || media.fileName}
              className="truncate block text-xs font-semibold text-ink hover:text-link transition-colors flex-1"
            >
              {media.originalName || media.fileName}
            </a>
            <a
              href={cleanFileUrl}
              target="_blank"
              rel="noreferrer"
              title="Abrir arquivo original em nova aba"
              className="text-ink-muted hover:text-ink shrink-0 mt-0.5"
            >
              <ExternalLink size={13} />
            </a>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-ink-muted mt-0.5 font-mono">
            <span>{media.sizeBytes ? formatBytes(media.sizeBytes) : ''}</span>
            {media.checksum && (
              <>
                <span>•</span>
                <span title={`SHA-256: ${media.checksum}`}>
                  {media.checksum.slice(0, 8)}…
                </span>
              </>
            )}
          </div>
        </div>

        {/* Input de Legenda Amplo */}
        <div className="relative">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-2.5 text-ink-muted">
            <Tag size={12} />
          </div>
          <input
            type="text"
            name={`${captionPrefix}${media.id}`}
            defaultValue={media.caption ?? ''}
            placeholder={captionPlaceholder}
            aria-label={`Legenda de ${media.fileName}`}
            className="w-full rounded-lg border border-line bg-page pl-7 pr-2.5 py-1.5 text-xs text-ink placeholder:text-ink-muted focus:border-action focus:ring-1.5 focus:ring-action focus:outline-none transition-all"
          />
        </div>

        {/* 4. Rodapé Limpo e Compacto com Zero Cortes */}
        <div className="flex items-center justify-between border-t border-line-subtle pt-2 text-xs gap-1 min-h-[30px]">
          {/* Lado Esquerdo: Capa */}
          <div className="flex items-center shrink-0">
            {hasVisualCover ? (
              isCover ? (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-action">
                  <Check size={13} className="stroke-[2.5]" />
                  <span>Capa ativa</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={onSetCover}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-ink-muted hover:text-action transition-colors cursor-pointer group/btn"
                  title="Definir este item como capa do acervo"
                >
                  <Star size={12} className="transition-transform group-hover/btn:scale-110" />
                  <span>Tornar capa</span>
                </button>
              )
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  fileInputRef.current?.click();
                }}
                className="inline-flex items-center gap-1 rounded-md border border-action/30 bg-action/5 hover:bg-action/10 px-2 py-0.5 text-xs font-semibold text-action transition-all cursor-pointer shadow-2xs hover:shadow-xs"
                title={`Definir imagem de capa para ${media.fileName}`}
              >
                <ImagePlus size={12} />
                <span>Definir capa</span>
              </button>
            )}
          </div>

          {/* Lado Direito: Remoção */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onToggleRemove}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold transition-colors cursor-pointer ${
                isRemoved
                  ? 'bg-danger-ink/10 text-danger-ink font-bold'
                  : 'text-ink-muted hover:bg-danger-ink/10 hover:text-danger-ink'
              }`}
              title={isRemoved ? 'Desfazer remoção' : 'Remover arquivo'}
            >
              {isRemoved ? <Undo2 size={12} /> : <Trash2 size={12} />}
              <span>{isRemoved ? 'Desfazer' : 'Remover'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Input de arquivo invisível para envio de capa do documento */}
      <input
        ref={fileInputRef}
        type="file"
        name={`capaDocumento:${media.id}`}
        accept="image/jpeg,image/png,image/webp,image/avif"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onSetDocumentCover(f);
        }}
        className="sr-only"
      />

      {/* Modal de Zoom para Imagens */}
      {isZoomOpen && displayImageUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={() => setIsZoomOpen(false)}
        >
          <div
            className="relative max-h-[90vh] max-w-[90vw] overflow-hidden rounded-2xl bg-raised p-3 shadow-overlay border border-line"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={displayImageUrl}
              alt={media.fileName}
              className="max-h-[80vh] max-w-[80vw] object-contain rounded-xl"
            />
            <div className="mt-3 flex items-center justify-between px-1">
              <span className="text-xs font-semibold text-ink">{media.originalName || media.fileName}</span>
              <button
                type="button"
                onClick={() => setIsZoomOpen(false)}
                className="text-xs font-bold text-action hover:underline cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Linha de Tabela / Lista com Suporte a Capas de Documentos
 */
function ListRow({
  media,
  index,
  isCover,
  isRemoved,
  customCoverUrl,
  onSetCover,
  onSetDocumentCover,
  onRemoveDocumentCover,
  onToggleRemove,
  framing,
  onOpenFraming,
  captionPrefix,
  captionPlaceholder,
}: {
  media: StoredMedia;
  index: number;
  isCover: boolean;
  isRemoved: boolean;
  customCoverUrl?: string | null;
  onSetCover: () => void;
  onSetDocumentCover: (file: File) => void;
  onRemoveDocumentCover: () => void;
  onToggleRemove: () => void;
  framing: { focalPoint: { x: number; y: number }; fitMode: 'cover' | 'contain' };
  onOpenFraming: () => void;
  captionPrefix: string;
  captionPlaceholder: string;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: media.id,
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const mime = media.mimeType ?? '';
  const mediaType = resolveMediaType(media.mimeType, media.originalName || media.fileName || media.url);
  const isDirectImage = mediaType === MediaType.IMAGEM;
  const hasVisualCover = isDirectImage || !!customCoverUrl;

  const badgeLabel = getMediaBadgeLabel(media.mimeType, media.fileName || media.url);

  const cleanFileUrl = media.url.split('?')[0];
  const displayImageUrl = isDirectImage ? media.thumbnailUrl ?? media.url : customCoverUrl ?? null;

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex flex-col gap-2.5 rounded-2xl border p-3.5 transition-all duration-200 ${
        isDragging
          ? 'z-30 border-action bg-action/5 shadow-lg ring-2 ring-action scale-[1.01]'
          : isRemoved
          ? 'border-danger-ink/40 bg-danger-ink/5 opacity-75'
          : isCover
          ? 'border-action ring-1 ring-action bg-action/[0.02]'
          : 'border-line bg-raised hover:border-line-subtle'
      }`}
    >
      <div className="flex items-center gap-3.5">
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Reordenar ${media.fileName}`}
          className="cursor-grab touch-none text-ink-muted hover:text-ink active:cursor-grabbing p-1.5 rounded-lg hover:bg-surface-2-hover transition-colors"
        >
          <GripVertical size={18} />
        </button>

        <span className="font-mono text-xs font-bold text-ink-muted shrink-0 w-7 text-center bg-surface py-0.5 rounded border border-line-subtle">
          #{index + 1}
        </span>

        {hasVisualCover && displayImageUrl ? (
          <div className="relative">
            <MediaPreview url={displayImageUrl} name={media.fileName} framing={framing} />
            {!isDirectImage && (
              <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 py-0.2 text-[9px] font-bold uppercase text-white shadow-xs">
                {badgeLabel}
              </span>
            )}
          </div>
        ) : (
          <a
            href={cleanFileUrl}
            target="_blank"
            rel="noreferrer"
            title="Clique para abrir o documento"
            className="h-12 w-14 shrink-0 rounded-xl overflow-hidden border border-line-subtle block cursor-pointer"
          >
            <MediaPlaceholder
              kind={mediaType}
              label={badgeLabel}
            />
          </a>
        )}

        <div className="min-w-0 flex-1 flex flex-col">
          <a
            href={cleanFileUrl}
            target="_blank"
            rel="noreferrer"
            className="truncate text-sm font-semibold text-ink hover:text-link transition-colors"
          >
            {media.originalName || media.fileName}
          </a>
          <div className="flex items-center gap-2 text-[11px] text-ink-muted mt-0.5 font-mono">
            {media.originalName && media.originalName !== media.fileName && (
              <span className="truncate max-w-[200px]" title={`Arquivo: ${media.fileName}`}>
                {media.fileName}
              </span>
            )}
            {media.sizeBytes != null && (
              <span className="tabular-nums">
                {formatBytes(media.sizeBytes)}
              </span>
            )}
            {media.checksum && (
              <span
                className="rounded bg-sunken px-1.5 py-0.5 text-[10px] text-ink-muted border border-line-subtle"
                title={`SHA-256: ${media.checksum}`}
              >
                SHA: {media.checksum.slice(0, 8)}…
              </span>
            )}
          </div>
        </div>

        {/* Ações de Imagem: Foco, Capa e Remoção */}
        <div className="flex items-center gap-2 shrink-0">
          {hasVisualCover ? (
            <>
              <button
                type="button"
                onClick={onOpenFraming}
                title="Ajustar área de visualização e ponto focal"
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-page px-3 py-1.5 text-xs font-semibold text-ink-2 hover:border-action hover:text-action hover:bg-surface-2-hover transition-all cursor-pointer shadow-2xs whitespace-nowrap"
              >
                <Crosshair size={13} className="text-action" />
                <span>Área de foco</span>
              </button>

              {isCover ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-action px-3 py-1.5 text-xs font-bold text-on-action shadow-xs animate-in fade-in duration-150 whitespace-nowrap">
                  <Star size={12} className="fill-current" />
                  <span>Capa</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={onSetCover}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-page px-3 py-1.5 text-xs font-semibold text-ink-muted hover:border-action hover:text-action hover:bg-surface-2-hover transition-all cursor-pointer shadow-2xs whitespace-nowrap"
                >
                  <Star size={12} />
                  <span>Tornar capa</span>
                </button>
              )}

              {!isDirectImage && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }}
                    title="Trocar imagem de capa"
                    className="inline-flex items-center gap-1 rounded-full border border-line bg-page px-2.5 py-1.5 text-xs font-semibold text-ink-muted hover:text-action transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <ImagePlus size={12} />
                    <span>Trocar capa</span>
                  </button>
                  <button
                    type="button"
                    onClick={onRemoveDocumentCover}
                    title="Remover imagem de capa"
                    className="flex size-7 items-center justify-center rounded-full border border-line bg-page text-ink-muted hover:text-danger-ink hover:border-danger-ink/40 transition-colors cursor-pointer"
                    aria-label="Remover imagem de capa"
                  >
                    <ImageOff size={12} />
                  </button>
                </>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                e.preventDefault();
                fileInputRef.current?.click();
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-action/30 bg-action/5 hover:bg-action/10 px-3 py-1.5 text-xs font-semibold text-action transition-all cursor-pointer shadow-2xs whitespace-nowrap"
              title={`Definir imagem de capa para ${media.fileName}`}
            >
              <ImagePlus size={13} />
              <span>Definir capa</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleRemove}
            className={`flex shrink-0 items-center gap-1.5 text-xs font-semibold rounded-full border px-3 py-1.5 transition-all cursor-pointer ml-1 whitespace-nowrap ${
              isRemoved
                ? 'border-danger-ink bg-danger-ink/10 text-danger-ink font-bold'
                : 'border-line text-ink-muted hover:border-danger-ink hover:text-danger-ink hover:bg-danger-ink/5'
            }`}
          >
            {isRemoved ? <Undo2 size={13} /> : <Trash2 size={13} />}
            <span>{isRemoved ? 'Desfazer' : 'Remover'}</span>
          </button>
        </div>
      </div>

      <div className="pl-10 w-full min-w-0">
        <div className="relative">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-ink-muted">
            <Tag size={13} />
          </div>
          <input
            type="text"
            name={`${captionPrefix}${media.id}`}
            defaultValue={media.caption ?? ''}
            placeholder={captionPlaceholder}
            aria-label={`Legenda de ${media.fileName}`}
            className="w-full rounded-xl border border-line bg-page pl-8.5 pr-3 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-action focus:ring-1.5 focus:ring-action focus:outline-none transition-all"
          />
        </div>
      </div>

      {/* Input de arquivo invisível para envio de capa do documento */}
      <input
        ref={fileInputRef}
        type="file"
        name={`capaDocumento:${media.id}`}
        accept="image/jpeg,image/png,image/webp,image/avif"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onSetDocumentCover(f);
        }}
        className="sr-only"
      />
    </li>
  );
}

function MediaPreview({
  url,
  name,
  framing,
}: {
  url: string;
  name: string;
  framing: { focalPoint: { x: number; y: number }; fitMode: 'cover' | 'contain' };
}) {
  const { cleanUrl } = parseMediaFraming(url);
  return (
    <div className="relative h-12 w-14 shrink-0 overflow-hidden rounded-xl border border-line-subtle bg-sunken">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={cleanUrl || url}
        alt={name}
        style={{
          objectPosition: `${framing.focalPoint.x}% ${framing.focalPoint.y}%`,
          objectFit: framing.fitMode,
        }}
        className="h-full w-full"
      />
    </div>
  );
}
