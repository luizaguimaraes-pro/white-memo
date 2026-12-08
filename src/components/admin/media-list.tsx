'use client';

import { useState, useSyncExternalStore, useMemo, useRef, useEffect } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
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
  HiStar as Star,
  HiSquares2X2 as LayoutGrid,
  HiQueueList as List,
  HiTrash as Trash2,
  HiCheckCircle as CheckSquare,
  HiStop as Square,
  HiMagnifyingGlassPlus as ZoomIn,
  HiCheck as Check,
  HiArrowUturnLeft as Undo2,
  HiArrowTopRightOnSquare as ExternalLink,
  HiTag as Tag,
  HiChevronLeft as ChevronLeft,
  HiChevronRight as ChevronRight,
  HiMagnifyingGlass as Search,
  HiXMark as XMark,
  HiVideoCamera as VideoCamera,
  HiPlus as PlusIcon,
} from 'react-icons/hi2';
import {
  LuGripVertical as GripVertical,
  LuCrosshair as Crosshair,
  LuImagePlus as ImagePlus,
  LuImageOff as ImageOff,
  LuImage,
  LuZoomIn,
  LuZoomOut,
  LuRotateCcw,
  LuX,
} from 'react-icons/lu';
import { formatBytes } from '@/components/admin/ui';
import {
  isImageMedia,
  resolveMediaType,
  getMediaBadgeLabel,
  isExternalVideoUrl,
  detectVideoPlatform,
  getYoutubeThumbnail,
} from '@/lib/acervo';
import { ExternalMediaDialog, type ExternalMediaEntry } from '@/components/admin/external-media-dialog';
import { MediaType } from '@/generated/prisma';
import { parseMediaFraming, encodeFramingValue } from '@/lib/media/framing';
import { generatePdfThumbnailFile } from '@/lib/media/pdf-thumbnail';
import { MediaFramingModal } from '@/components/admin/media-framing-modal';
import { MediaCaptionDialog, type MediaExtraMetadata } from '@/components/admin/media-caption-dialog';
import { MediaPlaceholder } from '@/components/admin/media-placeholder';
import { ClientPagination } from '@/components/admin/client-pagination';
import { useUrlPagination } from '@/hooks/use-url-pagination';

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
  event?: string | null;
  locationState?: string | null;
  locationCity?: string | null;
  dateText?: string | null;
  peopleText?: string | null;
  rights?: string | null;
}

const emptySubscribe = () => () => {};

function isPendingUploadId(id: string): boolean {
  return id.startsWith('novo:') || id.startsWith('staged:');
}

function isPdfMedia(media: {
  mimeType?: string | null;
  originalName?: string | null;
  fileName?: string | null;
  url: string;
}): boolean {
  if (media.mimeType?.toLowerCase().includes('pdf')) return true;
  const clean = (media.originalName || media.fileName || media.url).toLowerCase().split(/[?#]/)[0];
  return clean.endsWith('.pdf');
}

function SyncedDocCoverInput({ name, file }: { name: string; file: File }) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const input = inputRef.current;
    if (!input || typeof DataTransfer === 'undefined') return;
    try {
      const dt = new DataTransfer();
      dt.items.add(file);
      input.files = dt.files;
    } catch {
      // Ambiente sem suporte completo a DataTransfer (ex.: jsdom)
    }
  }, [file]);

  return <input ref={inputRef} type="file" name={name} className="sr-only" tabIndex={-1} aria-hidden="true" readOnly />;
}

export function MediaList({
  items,
  pendingItems = [],
  orderName,
  captionPrefix,
  metadataPrefix,
  removeName,
  coverName = 'capaArquivo',
  showCover = true,
  hideEmptyUrlPrompt = false,
  compactToolbar = false,
  galleryMode = false,
  onAddFilesClick,
  captionPlaceholder = 'Informe a legenda explicativa...',
  onDropNewFiles,
  onRemovePending,
  onUpdatePendingCaption,
  onUpdatePendingFraming,
}: {
  items: StoredMedia[];
  /** Arquivos recém-anexados na sessão que entram diretamente no álbum para ordenação unificada. */
  pendingItems?: StoredMedia[];
  /** Campo escondido que leva a ordem final, ids separados por vírgula. */
  orderName: string;
  /** Prefixo do campo de legenda. O id entra no nome: `legenda:<id>`. */
  captionPrefix: string;
  /** Prefixo opcional para ficha técnica extra (evento, localização, data, pessoas, direitos). Ex.: `albumMeta:`. */
  metadataPrefix?: string;
  /** Campo de remoção. Cada marcado manda o id. */
  removeName: string;
  /** Quando informado, mostra a escolha de capa. O primeiro da ordem é o padrão. */
  coverName?: string | null;
  /** Controla se a funcionalidade de capa do acervo é exibida. Padrão: true. Desative para álbuns pessoais. */
  showCover?: boolean;
  /** Quando true, não exibe a faixa "+ Adicionar por URL" quando a lista está vazia (evita duplicidade com a aba de Vídeo por Link). */
  hideEmptyUrlPrompt?: boolean;
  /** Quando true, oculta a barra pesada de busca/lote quando houver menos de 4 arquivos. */
  compactToolbar?: boolean;
  /** Quando true, renderiza grade visual compacta estilo galeria com card inline "+ Adicionar arquivo". */
  galleryMode?: boolean;
  /** Callback acionado ao clicar no card inline "+ Adicionar arquivo" no galleryMode. */
  onAddFilesClick?: () => void;
  captionPlaceholder?: string;
  /** Callback disparado ao soltar arquivos do computador diretamente sobre a grade/lista do álbum. */
  onDropNewFiles?: (files: FileList | File[]) => void;
  onRemovePending?: (tempId: string) => void;
  onUpdatePendingCaption?: (tempId: string, caption: string) => void;
  onUpdatePendingFraming?: (tempId: string, focalPoint: { x: number; y: number }, fitMode: 'cover' | 'contain') => void;
}) {
  const [ordered, setOrdered] = useState<StoredMedia[]>(() => [...items, ...pendingItems]);
  const [isOsDraggingOver, setIsOsDraggingOver] = useState(false);
  const osDragCounterRef = useRef(0);

  useEffect(() => {
    setOrdered((prev) => {
      const pendingById = new Map(pendingItems.map((p) => [p.id, p]));
      const kept = prev
        .filter((m) => !isPendingUploadId(m.id) || pendingById.has(m.id))
        .map((m) => (isPendingUploadId(m.id) ? { ...m, ...pendingById.get(m.id)! } : m));
      const existingIds = new Set(kept.map((m) => m.id));
      const newlyAdded = pendingItems.filter((p) => !existingIds.has(p.id));
      if (newlyAdded.length === 0 && kept.length === prev.length && kept.every((k, idx) => k === prev[idx])) {
        return prev;
      }
      return [...kept, ...newlyAdded];
    });
  }, [pendingItems]);
  const firstVisualItem = items.find(
    (m) =>
      isImageMedia(m.mimeType, m.originalName || m.fileName || m.url) ||
      isPdfMedia(m) ||
      !!m.thumbnailUrl ||
      !!getYoutubeThumbnail(m.url),
  );
  const [selectedCoverId, setSelectedCoverId] = useState<string>(firstVisualItem?.id ?? items[0]?.id ?? '');
  const [explicitCoverId, setExplicitCoverId] = useState<string>('');
  const [removedIds, setRemovedIds] = useState<Set<string>>(new Set());

  // Capas personalizadas atribuídas nesta sessão para arquivos de documento (ex: PDFs)
  const [docCovers, setDocCovers] = useState<Record<string, { file?: File; previewUrl: string }>>({});
  const [removedDocCoverIds, setRemovedDocCoverIds] = useState<Set<string>>(new Set());
  const autoPdfAttemptedRef = useRef<Set<string>>(new Set());

  // Modal para adicionar ou editar mídia externa (YouTube, Vimeo, IPTVMax)
  const [isExternalMediaOpen, setIsExternalMediaOpen] = useState(false);

  function handleSaveExternalMedia(entry: ExternalMediaEntry) {
    if (entry.id) {
      setOrdered((prev) =>
        prev.map((m) =>
          m.id === entry.id
            ? {
                ...m,
                url: entry.url,
                caption: entry.caption ?? null,
                thumbnailUrl: entry.thumbnailUrl ?? m.thumbnailUrl,
                mimeType: entry.mimeType ?? m.mimeType,
              }
            : m
        )
      );
      if (entry.caption !== undefined) {
        setCaptions((prev) => ({ ...prev, [entry.id!]: entry.caption ?? '' }));
      }
      return;
    }

    const tempId = `external:${Date.now()}`;
    const detected = detectVideoPlatform(entry.url);
    const autoYtThumb = (entry.url.includes('youtube') || entry.url.includes('youtu.be')) ? getYoutubeThumbnail(entry.url) : null;
    const newMedia: StoredMedia = {
      id: tempId,
      url: entry.url,
      thumbnailUrl: entry.thumbnailUrl ?? autoYtThumb,
      fileName: `video-${Date.now()}`,
      originalName: entry.caption || `Vídeo (${detected?.label ?? 'Externo'})`,
      mimeType: entry.mimeType ?? 'video/youtube',
      sizeBytes: null,
      checksum: null,
      caption: entry.caption ?? null,
    };

    setOrdered((prev) => [...prev, newMedia]);
    if (entry.caption) {
      setCaptions((prev) => ({ ...prev, [tempId]: entry.caption! }));
    }
  }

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

  // Legendas gerenciadas localmente por id do arquivo
  const [captions, setCaptions] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    items.forEach((item) => {
      if (item.caption) map[item.id] = item.caption;
    });
    return map;
  });

  // Metadados extras por id do arquivo (usado em álbuns de personalidades)
  const [metadataById, setMetadataById] = useState<Record<string, MediaExtraMetadata>>(() => {
    const map: Record<string, MediaExtraMetadata> = {};
    items.forEach((item) => {
      if (
        item.event ||
        item.locationState ||
        item.locationCity ||
        item.dateText ||
        item.peopleText ||
        item.rights
      ) {
        map[item.id] = {
          event: item.event ?? null,
          locationState: item.locationState ?? null,
          locationCity: item.locationCity ?? null,
          dateText: item.dateText ?? null,
          peopleText: item.peopleText ?? null,
          rights: item.rights ?? null,
        };
      }
    });
    return map;
  });

  // Modal de definição de legenda ativo
  const [activeCaptionMedia, setActiveCaptionMedia] = useState<StoredMedia | null>(null);

  function handleSaveCaption(mediaId: string, newCaption: string, newMetadata?: MediaExtraMetadata) {
    setCaptions((prev) => ({
      ...prev,
      [mediaId]: newCaption,
    }));
    if (newMetadata) {
      setMetadataById((prev) => ({
        ...prev,
        [mediaId]: newMetadata,
      }));
    }
    if (isPendingUploadId(mediaId)) {
      onUpdatePendingCaption?.(mediaId, newCaption);
    }
  }

  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const [activeDragId, setActiveDragId] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      document.documentElement.removeAttribute('data-dragging');
    };
  }, []);

  function onDragStart(event: DragStartEvent) {
    setActiveDragId(String(event.active.id));
    document.documentElement.setAttribute('data-dragging', 'true');
  }

  function onDragCancel() {
    setActiveDragId(null);
    document.documentElement.removeAttribute('data-dragging');
  }

  function onDragEnd(event: DragEndEvent) {
    setActiveDragId(null);
    document.documentElement.removeAttribute('data-dragging');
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
      setExplicitCoverId(target.id);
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
  }

  // Se o 1º arquivo do acervo for um PDF sem capa, extrai automaticamente a 1ª página sem mudar a ordem.
  const firstOrderedItem = ordered[0];
  useEffect(() => {
    if (!firstOrderedItem || isPendingUploadId(firstOrderedItem.id)) return;
    if (!isPdfMedia(firstOrderedItem)) return;
    if (firstOrderedItem.thumbnailUrl || docCovers[firstOrderedItem.id] || removedDocCoverIds.has(firstOrderedItem.id)) {
      return;
    }
    if (autoPdfAttemptedRef.current.has(firstOrderedItem.id)) return;
    autoPdfAttemptedRef.current.add(firstOrderedItem.id);

    let cancelled = false;
    const cleanUrl = firstOrderedItem.url.split(/[?#]/)[0];
    void generatePdfThumbnailFile(cleanUrl, firstOrderedItem.originalName || firstOrderedItem.fileName).then((thumb) => {
      if (cancelled || !thumb) return;
      handleSetDocumentCover(firstOrderedItem.id, thumb.file);
    });
    return () => {
      cancelled = true;
    };
  }, [firstOrderedItem, docCovers, removedDocCoverIds]);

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
    if (isPendingUploadId(mediaId)) {
      onUpdatePendingFraming?.(mediaId, focalPoint, fitMode);
    }
  }

  const toggleRemove = (id: string) => {
    if (isPendingUploadId(id)) {
      onRemovePending?.(id);
      return;
    }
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
    let videoCount = 0;
    let otherCount = 0;

    ordered.forEach((m) => {
      if (m.sizeBytes) totalBytes += m.sizeBytes;
      const mime = m.mimeType ?? '';
      if (mime.startsWith('image/')) imageCount++;
      else if (mime.startsWith('video/') || isExternalVideoUrl(m.url)) videoCount++;
      else if (mime.includes('pdf') || mime.includes('document') || mime.includes('text')) docCount++;
      else otherCount++;
    });

    return { totalBytes, imageCount, docCount, videoCount, otherCount, total: ordered.length };
  }, [ordered]);

  const mediaListContainerRef = useRef<HTMLDivElement>(null);

  // Sincronização avançada de Estado na URL para Curadoria Profissional
  const {
    page: currentPage,
    pageSize,
    viewMode,
    search,
    setPage: setCurrentPage,
    setPageSize,
    setViewMode,
    setSearch,
  } = useUrlPagination({
    defaultPage: 1,
    defaultPageSize: 12,
    defaultViewMode: 'grid',
    totalItems: ordered.length,
  });

  // Filtro de busca textual em tempo real nas mídias (por nome do arquivo ou legenda)
  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return ordered;

    return ordered.filter((m) => {
      const name = (m.originalName || m.fileName || '').toLowerCase();
      const cap = (captions[m.id] ?? m.caption ?? '').toLowerCase();
      return name.includes(q) || cap.includes(q);
    });
  }, [ordered, search, captions]);

  const totalItems = filteredItems.length;
  const effectivePageSize = pageSize === 'all' ? totalItems : pageSize;
  const totalPages = pageSize === 'all' ? 1 : Math.max(1, Math.ceil(totalItems / effectivePageSize));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);

  const paginatedItems = useMemo(() => {
    if (pageSize === 'all') return filteredItems;
    const startIndex = (safeCurrentPage - 1) * effectivePageSize;
    return filteredItems.slice(startIndex, startIndex + effectivePageSize);
  }, [filteredItems, safeCurrentPage, effectivePageSize, pageSize]);

  const handleOsDragEnter = (e: React.DragEvent) => {
    if (!onDropNewFiles || !e.dataTransfer?.types?.includes('Files')) return;
    e.preventDefault();
    e.stopPropagation();
    osDragCounterRef.current += 1;
    setIsOsDraggingOver(true);
  };

  const handleOsDragOver = (e: React.DragEvent) => {
    if (!onDropNewFiles || !e.dataTransfer?.types?.includes('Files')) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleOsDragLeave = (e: React.DragEvent) => {
    if (!onDropNewFiles || !e.dataTransfer?.types?.includes('Files')) return;
    e.preventDefault();
    e.stopPropagation();
    osDragCounterRef.current -= 1;
    if (osDragCounterRef.current <= 0) {
      osDragCounterRef.current = 0;
      setIsOsDraggingOver(false);
    }
  };

  const handleOsDrop = (e: React.DragEvent) => {
    if (!onDropNewFiles || !e.dataTransfer?.files?.length) return;
    e.preventDefault();
    e.stopPropagation();
    osDragCounterRef.current = 0;
    setIsOsDraggingOver(false);
    onDropNewFiles(e.dataTransfer.files);
  };

  if (ordered.length === 0) {
    if (hideEmptyUrlPrompt) {
      return null;
    }
    return (
      <div
        onDragEnter={handleOsDragEnter}
        onDragOver={handleOsDragOver}
        onDragLeave={handleOsDragLeave}
        onDrop={handleOsDrop}
        className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-2xl border border-dashed transition-colors ${
          isOsDraggingOver ? 'border-action bg-action/10 ring-2 ring-action/30' : 'border-line bg-surface-1/40'
        }`}
      >
        <div className="flex items-center gap-2.5 text-xs text-ink-muted">
          <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-action-subtle text-action shrink-0">
            <VideoCamera size={14} />
          </div>
          <span>Você também pode anexar vídeos do YouTube, Vimeo ou transmissões por URL.</span>
        </div>
        <button
          type="button"
          onClick={() => setIsExternalMediaOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-action bg-action-subtle hover:bg-action/20 border border-action/20 rounded-lg transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
        >
          <PlusIcon size={14} />
          <span>+ Adicionar por URL</span>
        </button>
        <ExternalMediaDialog
          isOpen={isExternalMediaOpen}
          onClose={() => setIsExternalMediaOpen(false)}
          onSave={handleSaveExternalMedia}
        />
      </div>
    );
  }

  const firstVisualInOrder = ordered.find(
    (m) =>
      isImageMedia(m.mimeType, m.originalName || m.fileName || m.url) ||
      (!!m.thumbnailUrl && !removedDocCoverIds.has(m.id)) ||
      !!getYoutubeThumbnail(m.url) ||
      !!docCovers[m.id],
  );

  const effectiveCoverId =
    ordered[0] &&
    (isImageMedia(ordered[0].mimeType, ordered[0].originalName || ordered[0].fileName || ordered[0].url) ||
      isPdfMedia(ordered[0]) ||
      (!!ordered[0].thumbnailUrl && !removedDocCoverIds.has(ordered[0].id)) ||
      !!getYoutubeThumbnail(ordered[0].url) ||
      !!docCovers[ordered[0].id])
      ? ordered[0].id
      : firstVisualInOrder?.id ?? selectedCoverId;

  return (
    <div
      ref={mediaListContainerRef}
      onDragEnter={handleOsDragEnter}
      onDragOver={handleOsDragOver}
      onDragLeave={handleOsDragLeave}
      onDrop={handleOsDrop}
      className={`relative space-y-4 rounded-2xl transition-colors ${
        isOsDraggingOver ? 'ring-2 ring-action ring-offset-2 bg-action/[0.04]' : ''
      }`}
    >
      {isOsDraggingOver && (
        <div className="pointer-events-none sticky top-4 z-30 flex items-center justify-center rounded-xl border-2 border-dashed border-action bg-raised/95 px-4 py-3 text-xs font-bold text-action shadow-lg backdrop-blur-sm">
          Solte as fotos aqui para adicionar direto ao álbum
        </div>
      )}
      {/* Hidden inputs para formulário: ordem exata e capa (capaArquivo só vai se escolhida explicitamente) */}
      <input type="hidden" name={orderName} value={ordered.map((m) => m.id).join(',')} />
      {showCover && coverName && explicitCoverId && (
        <input type="hidden" name={coverName} value={explicitCoverId} />
      )}

      {/* Inputs sincronizados de capa de documento para sobreviver à paginação e extração automática de PDF */}
      {Object.entries(docCovers).map(([mediaId, cover]) =>
        cover.file ? (
          <SyncedDocCoverInput key={`doc-cover-root-${mediaId}`} name={`capaDocumento:${mediaId}`} file={cover.file} />
        ) : null,
      )}

      {/* Hidden input para novos vídeos externos adicionados nesta sessão */}
      <input
        type="hidden"
        name="externalMediaJson"
        value={JSON.stringify(
          ordered
            .filter((m) => m.id.startsWith('external:') && !removedIds.has(m.id))
            .map((m) => ({
              tempId: m.id,
              url: m.url,
              caption: captions[m.id] ?? m.caption ?? null,
              thumbnailUrl: m.thumbnailUrl ?? null,
              mimeType: m.mimeType ?? null,
            }))
        )}
      />

      {/* Hidden inputs para legendas de TODAS as mídias já salvas (pendentes vão via FileDrop) */}
      {ordered
        .filter((media) => !isPendingUploadId(media.id))
        .map((media) => (
          <input
            key={`caption-root-${media.id}`}
            type="hidden"
            name={`${captionPrefix}${media.id}`}
            value={captions[media.id] ?? media.caption ?? ''}
          />
        ))}

      {/* Hidden inputs para metadados extras (evento, localização, data, pessoas, direitos) de cada mídia */}
      {metadataPrefix &&
        ordered.map((media) => {
          const meta = metadataById[media.id] ?? {
            event: media.event ?? null,
            locationState: media.locationState ?? null,
            locationCity: media.locationCity ?? null,
            dateText: media.dateText ?? null,
            peopleText: media.peopleText ?? null,
            rights: media.rights ?? null,
          };
          return (
            <input
              key={`meta-root-${media.id}`}
              type="hidden"
              name={`${metadataPrefix}${media.id}`}
              value={JSON.stringify(meta)}
            />
          );
        })}

      {/* Hidden inputs para persistir as diretivas de enquadramento de cada mídia já salva */}
      {ordered
        .filter((media) => !isPendingUploadId(media.id))
        .map((media) => {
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

      {/* Barra de Ferramentas: Modo galeria enxuto / Modo enxuto (< 4 arquivos) / Barra Executiva Completa */}
      {galleryMode && ordered.length < 4 && !search.trim() ? (
        <div className="flex items-center justify-between px-0.5 text-xs text-ink-muted">
          <span>
            <strong className="font-semibold text-ink">{stats.total}</strong>{' '}
            {stats.total === 1 ? 'arquivo anexado' : 'arquivos anexados'} · Arraste para ordenar
          </span>
        </div>
      ) : compactToolbar && ordered.length < 4 && !search.trim() ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line-subtle bg-surface-1/60 px-3.5 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-ink-muted">
            <span className="font-bold text-action">
              {stats.total} {stats.total === 1 ? 'arquivo anexado' : 'arquivos anexados'}
            </span>
            <span>•</span>
            <span>Arraste para ordenar{showCover ? ' · ★ A estrela define a capa' : ''}</span>
          </div>
          <div className="inline-flex h-8 items-center gap-1 rounded-lg border border-line-subtle bg-surface p-0.5 ml-auto">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Visualização em Grade"
              className={`flex h-6.5 items-center gap-1 rounded-md px-2 text-xs font-semibold transition-all cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-raised text-ink shadow-xs border border-line/60'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <LayoutGrid size={12} />
              <span>Grade</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="Visualização em Lista"
              className={`flex h-6.5 items-center gap-1 rounded-md px-2 text-xs font-semibold transition-all cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-raised text-ink shadow-xs border border-line/60'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <List size={12} />
              <span>Lista</span>
            </button>
          </div>
        </div>
      ) : (
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-raised p-3.5 sm:p-4 shadow-2xs">
        {/* Linha 1: Resumo dos Arquivos e Alternador Grade/Lista */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Badge Resumo do Lote */}
          <div className="inline-flex h-9 items-center gap-2 rounded-xl border border-line-subtle bg-surface px-3 text-xs shadow-2xs shrink-0">
            <span className="font-bold text-action whitespace-nowrap">
              {search.trim() ? `${filteredItems.length} de ` : ''}
              {stats.total} {stats.total === 1 ? 'arquivo' : 'arquivos'}
            </span>
            <span className="text-ink-muted/50">•</span>
            <span className="text-2xs text-ink-muted whitespace-nowrap">
              {stats.imageCount > 0 && `${stats.imageCount} ${stats.imageCount === 1 ? 'foto' : 'fotos'}`}
              {stats.videoCount > 0 && `${stats.imageCount > 0 ? ', ' : ''}${stats.videoCount} vídeo(s)`}
              {stats.docCount > 0 && `${stats.imageCount > 0 || stats.videoCount > 0 ? ', ' : ''}${stats.docCount} doc(s)`}
              {stats.otherCount > 0 && `, ${stats.otherCount} outro(s)`} • {formatBytes(stats.totalBytes)}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0 ml-auto">
            {/* Alternador de Visualização (Grade / Lista, h-9 com altura e cantos combinando) */}
            <div className="inline-flex h-9 items-center gap-1 rounded-xl border border-line-subtle bg-surface p-1 shadow-2xs">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Visualização em Grade"
                className={`flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-all cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-raised text-ink shadow-xs border border-line/60'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <LayoutGrid size={13} />
                <span>Grade</span>
              </button>

              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-label="Visualização em Lista"
                className={`flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-all cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-raised text-ink shadow-xs border border-line/60'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <List size={13} />
                <span>Lista</span>
              </button>
            </div>
          </div>
        </div>

        {/* Linha 2: Campo de Busca Full-Width */}
        <div className="relative flex h-9.5 w-full items-center">
          <Search size={15} className="absolute left-3 text-ink-muted pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrar arquivos por nome ou legenda..."
            className="h-full w-full rounded-xl border border-line-subtle bg-surface pl-9 pr-8 text-xs text-ink placeholder:text-ink-muted focus:border-action focus:outline-none transition-colors shadow-2xs"
            aria-label="Filtrar arquivos deste acervo"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2.5 text-ink-muted hover:text-ink cursor-pointer"
              aria-label="Limpar filtro de arquivos"
            >
              <XMark size={14} />
            </button>
          )}
        </div>

        {/* Linha 3: Barra de Ações Rápidas & Paginação Superior */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2.5 border-t border-line-subtle/50">
          <div className="flex flex-wrap items-center gap-2">
            {/* Ação em lote de remoção */}
            <button
              type="button"
              onClick={toggleSelectAllRemoval}
              className={`inline-flex h-8.5 items-center gap-2 rounded-xl border px-3 text-xs font-medium transition-all cursor-pointer shadow-2xs active:scale-98 whitespace-nowrap ${
                removedIds.size === ordered.length
                  ? 'border-danger-ink/30 bg-danger-ink/10 text-danger-ink font-semibold'
                  : removedIds.size > 0
                  ? 'border-action/30 bg-action/10 text-action font-semibold'
                  : 'border-line-subtle bg-surface text-ink-2 hover:bg-surface-2-hover hover:text-ink'
              }`}
            >
              {removedIds.size === ordered.length ? (
                <CheckSquare size={14} className="text-danger-ink shrink-0" />
              ) : removedIds.size > 0 ? (
                <CheckSquare size={14} className="text-action shrink-0" />
              ) : (
                <Square size={14} className="text-ink-muted shrink-0" />
              )}
              <span>
                {removedIds.size === ordered.length
                  ? 'Desmarcar todos'
                  : removedIds.size > 0
                  ? `${removedIds.size} selecionado(s)`
                  : 'Selecionar todos para remoção'}
              </span>
            </button>

            {/* Botão de Adicionar Vídeo ou Transmissão por URL */}
            <button
              type="button"
              onClick={() => setIsExternalMediaOpen(true)}
              className="inline-flex h-8.5 items-center gap-1.5 rounded-xl border border-action/30 bg-action-subtle px-3 text-xs font-semibold text-action transition-all hover:bg-action/20 active:scale-98 cursor-pointer shadow-2xs whitespace-nowrap"
            >
              <VideoCamera size={14} />
              <span>+ Adicionar por URL</span>
            </button>
          </div>

          {/* Mini Paginação no Topo (alinhada à direita na Linha 3 quando houver múltiplas páginas) */}
          {totalPages > 1 && (
            <div className="inline-flex h-8.5 items-center gap-1.5 rounded-xl border border-line-subtle bg-surface px-2 shadow-2xs ml-auto shrink-0">
              <button
                type="button"
                onClick={() => setCurrentPage(Math.max(1, safeCurrentPage - 1))}
                disabled={safeCurrentPage <= 1}
                aria-label="Página anterior"
                className="flex size-6 items-center justify-center rounded-lg border border-line/60 bg-raised text-ink hover:bg-surface-2-hover disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-all active:scale-95 shadow-2xs"
              >
                <ChevronLeft size={13} />
              </button>
              <span className="px-1 text-xs font-semibold text-ink whitespace-nowrap select-none">
                Pág. {safeCurrentPage}/{totalPages}
              </span>
              <button
                type="button"
                onClick={() => setCurrentPage(Math.min(totalPages, safeCurrentPage + 1))}
                disabled={safeCurrentPage >= totalPages}
                aria-label="Próxima página"
                className="flex size-6 items-center justify-center rounded-lg border border-line/60 bg-raised text-ink hover:bg-surface-2-hover disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-all active:scale-95 shadow-2xs"
              >
                <ChevronRight size={13} />
              </button>
            </div>
          )}
        </div>
      </div>
      )}

      {/* Renderização Responsiva com dnd-kit */}
      {isMounted ? (
        filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-10 rounded-2xl border border-dashed border-line bg-surface/40 text-center space-y-3">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-sunken text-ink-muted">
              <Search size={22} />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-ink">Nenhum arquivo encontrado</p>
              <p className="text-xs text-ink-muted max-w-sm">
                Nenhum arquivo deste acervo corresponde ao termo &ldquo;{search}&rdquo;.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSearch('')}
              className="mt-1 inline-flex items-center gap-1.5 rounded-lg border border-line bg-raised px-3.5 py-1.5 text-xs font-semibold text-action hover:bg-surface-2-hover cursor-pointer transition-colors shadow-2xs"
            >
              <XMark size={14} />
              <span>Limpar busca</span>
            </button>
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            autoScroll={{ threshold: { x: 0.2, y: 0.3 }, acceleration: 28, interval: 5 }}
            onDragStart={onDragStart}
            onDragCancel={onDragCancel}
            onDragEnd={onDragEnd}
          >
            {viewMode === 'grid' ? (
              <SortableContext items={paginatedItems.map((m) => m.id)} strategy={rectSortingStrategy}>
                <div className={galleryMode ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 items-stretch' : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4'}>
                  {paginatedItems.map((media, index) => {
                    const globalIndex = pageSize === 'all' ? index : (safeCurrentPage - 1) * effectivePageSize + index;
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
                        index={globalIndex}
                        isCover={showCover && effectiveCoverId === media.id}
                        showCover={showCover}
                        minimalCard={galleryMode}
                        isRemoved={removedIds.has(media.id)}
                        customCoverUrl={activeCoverUrl}
                        customCoverFile={docCover?.file ?? null}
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
                        currentCaption={captions[media.id] ?? media.caption ?? ''}
                        hasMetadataFields={Boolean(metadataPrefix)}
                        currentMetadata={metadataById[media.id]}
                        onOpenCaption={() => setActiveCaptionMedia(media)}
                      />
                    );
                  })}
                  {galleryMode && onAddFilesClick && (
                    <button
                      type="button"
                      onClick={onAddFilesClick}
                      className="group flex h-full min-h-[200px] w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line bg-surface-1/40 hover:border-action/60 hover:bg-action/[0.04] p-4 text-center transition-all cursor-pointer"
                    >
                      <div className="flex size-11 items-center justify-center rounded-full bg-action/10 text-action group-hover:scale-110 transition-transform">
                        <PlusIcon size={20} />
                      </div>
                      <div className="space-y-0.5">
                        <span className="block text-xs font-semibold text-ink group-hover:text-action transition-colors">
                          Adicionar arquivo
                        </span>
                        <span className="block text-[11px] text-ink-muted">
                          Foto, PDF, áudio ou vídeo
                        </span>
                      </div>
                    </button>
                  )}
                </div>
              </SortableContext>
            ) : (
              <SortableContext items={paginatedItems.map((m) => m.id)} strategy={verticalListSortingStrategy}>
                <ul className="flex flex-col gap-2.5">
                  {paginatedItems.map((media, index) => {
                    const globalIndex = pageSize === 'all' ? index : (safeCurrentPage - 1) * effectivePageSize + index;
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
                        index={globalIndex}
                        isCover={showCover && effectiveCoverId === media.id}
                        showCover={showCover}
                        isRemoved={removedIds.has(media.id)}
                        customCoverUrl={activeCoverUrl}
                        customCoverFile={docCover?.file ?? null}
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
                        currentCaption={captions[media.id] ?? media.caption ?? ''}
                        hasMetadataFields={Boolean(metadataPrefix)}
                        currentMetadata={metadataById[media.id]}
                        onOpenCaption={() => setActiveCaptionMedia(media)}
                      />
                    );
                  })}
                </ul>
              </SortableContext>
            )}
            <DragOverlay dropAnimation={null}>
              {activeDragId ? (() => {
                const draggedIndex = ordered.findIndex((m) => m.id === activeDragId);
                const dragged = draggedIndex !== -1 ? ordered[draggedIndex] : null;
                if (!dragged) return null;
                const draggedDocCover = docCovers[dragged.id];
                const draggedCoverUrl = draggedDocCover
                  ? draggedDocCover.previewUrl
                  : removedDocCoverIds.has(dragged.id)
                  ? null
                  : dragged.thumbnailUrl;
                const draggedIsImg = resolveMediaType(dragged.mimeType, dragged.originalName || dragged.fileName || dragged.url) === MediaType.IMAGEM;
                const previewSrc = draggedIsImg ? (dragged.thumbnailUrl ?? dragged.url) : draggedCoverUrl ?? getYoutubeThumbnail(dragged.url);
                return (
                  <div className="pointer-events-none w-64 rounded-2xl border-2 border-action bg-raised shadow-2xl overflow-hidden ring-4 ring-action/20">
                    <div className="flex items-center justify-end px-3 py-2 bg-surface border-b border-line-subtle">
                      <GripVertical size={15} className="text-action" />
                    </div>
                    {previewSrc && (
                      <div className="h-28 w-full bg-sunken overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={previewSrc.split('?')[0]}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                    <div className="px-3 py-2 text-xs font-semibold text-ink truncate">
                      {dragged.originalName || dragged.fileName}
                    </div>
                  </div>
                );
              })() : null}
            </DragOverlay>
          </DndContext>
        )
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {paginatedItems.map((media, index) => (
            <div key={media.id} className="rounded-2xl border border-line bg-raised p-4 h-64 animate-pulse">
              <div className="h-40 bg-sunken rounded-xl mb-3" />
              <div className="h-4 bg-line-subtle rounded w-3/4 mb-2" />
              <div className="h-3 bg-line-subtle rounded w-1/2" />
            </div>
          ))}
        </div>
      )}

      {/* Paginação do Lote de Mídias */}
      {totalItems > 12 && (
        <ClientPagination
          currentPage={safeCurrentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={(page) => {
            setCurrentPage(page);
            if (typeof mediaListContainerRef.current?.scrollIntoView === 'function') {
              mediaListContainerRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
          }}
          onPageSizeChange={(size) => {
            setPageSize(size);
          }}
          itemLabelSingular="arquivo"
          itemLabelPlural="arquivos"
        />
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

      {/* Modal Altamente Profissional de Definição de Legenda */}
      {activeCaptionMedia && (
        <MediaCaptionDialog
          isOpen={true}
          onClose={() => setActiveCaptionMedia(null)}
          onSave={(newCaption, newMetadata) => handleSaveCaption(activeCaptionMedia.id, newCaption, newMetadata)}
          fileName={activeCaptionMedia.fileName}
          originalName={activeCaptionMedia.originalName}
          url={activeCaptionMedia.url}
          previewUrl={docCovers[activeCaptionMedia.id]?.previewUrl || activeCaptionMedia.thumbnailUrl}
          thumbnailUrl={activeCaptionMedia.thumbnailUrl}
          mimeType={activeCaptionMedia.mimeType}
          sizeBytes={activeCaptionMedia.sizeBytes}
          checksum={activeCaptionMedia.checksum}
          initialCaption={captions[activeCaptionMedia.id] ?? activeCaptionMedia.caption ?? ''}
          placeholder={captionPlaceholder}
          enableMetadataFields={Boolean(metadataPrefix)}
          initialMetadata={
            metadataById[activeCaptionMedia.id] ?? {
              event: activeCaptionMedia.event ?? null,
              locationState: activeCaptionMedia.locationState ?? null,
              locationCity: activeCaptionMedia.locationCity ?? null,
              dateText: activeCaptionMedia.dateText ?? null,
              peopleText: activeCaptionMedia.peopleText ?? null,
              rights: activeCaptionMedia.rights ?? null,
            }
          }
        />
      )}

      {/* Modal de Mídia Externa (YouTube, Vimeo, IPTVMax) */}
      <ExternalMediaDialog
        isOpen={isExternalMediaOpen}
        onClose={() => setIsExternalMediaOpen(false)}
        onSave={handleSaveExternalMedia}
      />
    </div>
  );
}

/**
 * Card Elegante, Espaçoso e Limpo (Zero Sobreposição, Sem Cortes)
 */
function GridCard({
  media,
  index: _index,
  isCover,
  showCover = true,
  minimalCard = false,
  isRemoved,
  customCoverUrl,
  customCoverFile,
  onSetCover,
  onSetDocumentCover,
  onRemoveDocumentCover,
  onToggleRemove,
  framing,
  onOpenFraming,
  captionPrefix,
  captionPlaceholder,
  currentCaption,
  hasMetadataFields = false,
  currentMetadata,
  onOpenCaption,
}: {
  media: StoredMedia;
  index: number;
  isCover: boolean;
  showCover?: boolean;
  isRemoved: boolean;
  customCoverUrl?: string | null;
  customCoverFile?: File | null;
  onSetCover: () => void;
  onSetDocumentCover: (file: File) => void;
  onRemoveDocumentCover: () => void;
  onToggleRemove: () => void;
  framing: { focalPoint: { x: number; y: number }; fitMode: 'cover' | 'contain' };
  onOpenFraming: () => void;
  captionPrefix: string;
  captionPlaceholder: string;
  currentCaption: string;
  hasMetadataFields?: boolean;
  currentMetadata?: MediaExtraMetadata;
  minimalCard?: boolean;
  onOpenCaption: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: media.id,
    transition: {
      duration: 150,
      easing: 'cubic-bezier(0.25, 1, 0.5, 1)',
    },
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isExtractingPdfCover, setIsExtractingPdfCover] = useState(false);

  useEffect(() => {
    if (!fileInputRef.current || typeof DataTransfer === 'undefined') return;
    if (!customCoverFile) return;
    const dt = new DataTransfer();
    if (customCoverFile.size > 0) {
      dt.items.add(customCoverFile);
    }
    fileInputRef.current.files = dt.files;
  }, [customCoverFile]);
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const [zoomScale, setZoomScale] = useState(1);
  const [zoomPosition, setZoomPosition] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef({ x: 0, y: 0 });
  const zoomContainerRef = useRef<HTMLDivElement>(null);
  useBodyScrollLock(isZoomOpen);

  const handleCloseZoom = () => {
    setIsZoomOpen(false);
    setZoomScale(1);
    setZoomPosition({ x: 0, y: 0 });
    setIsPanning(false);
  };

  useEffect(() => {
    if (!isZoomOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleCloseZoom();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isZoomOpen]);

  useEffect(() => {
    const container = zoomContainerRef.current;
    if (!container || !isZoomOpen) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = -e.deltaY * 0.002;
      setZoomScale((prev) => {
        const next = Math.min(5, Math.max(1, Math.round((prev + delta) * 100) / 100));
        if (next === 1) {
          setZoomPosition({ x: 0, y: 0 });
        }
        return next;
      });
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => container.removeEventListener('wheel', handleWheel);
  }, [isZoomOpen]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (zoomScale <= 1) return;
    e.preventDefault();
    setIsPanning(true);
    panStartRef.current = { x: e.clientX - zoomPosition.x, y: e.clientY - zoomPosition.y };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isPanning || zoomScale <= 1) return;
    setZoomPosition({
      x: e.clientX - panStartRef.current.x,
      y: e.clientY - panStartRef.current.y,
    });
  };

  const handleMouseUp = () => {
    setIsPanning(false);
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (zoomScale > 1) {
      setZoomScale(1);
      setZoomPosition({ x: 0, y: 0 });
    } else {
      setZoomScale(2.5);
    }
  };

  const mediaType = resolveMediaType(media.mimeType, media.originalName || media.fileName || media.url);
  const isDirectImage = mediaType === MediaType.IMAGEM;
  const isPdfMedia =
    Boolean(media.mimeType?.toLowerCase().includes('pdf')) ||
    (media.originalName || media.fileName || media.url).toLowerCase().split('?')[0].endsWith('.pdf');
  const detectedPlatform = detectVideoPlatform(media.url);
  const autoYtThumb = getYoutubeThumbnail(media.url);
  const effectiveCustomCover = customCoverUrl ?? autoYtThumb;
  const hasVisualCover = isDirectImage || !!effectiveCustomCover;

  const badgeLabel = detectedPlatform ? detectedPlatform.label : getMediaBadgeLabel(media.mimeType, media.fileName || media.url);

  const cleanFileUrl = media.url.split('?')[0];
  const displayImageUrl = isDirectImage ? media.thumbnailUrl ?? media.url : effectiveCustomCover ?? null;
  const cleanDisplayImageUrl = displayImageUrl ? parseMediaFraming(displayImageUrl).cleanUrl : null;

  const handleExtractPdfFirstPage = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (isExtractingPdfCover) return;
    setIsExtractingPdfCover(true);
    try {
      const thumb = await generatePdfThumbnailFile(cleanFileUrl, media.originalName || media.fileName);
      if (thumb) {
        onSetDocumentCover(thumb.file);
      }
    } finally {
      setIsExtractingPdfCover(false);
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: isDragging ? undefined : CSS.Translate.toString(transform),
        transition: isDragging ? undefined : transition,
      }}
      className={`group relative flex h-full flex-col rounded-2xl border bg-raised overflow-hidden shadow-2xs ${
        isDragging
          ? 'opacity-35 border-dashed border-action bg-action/5'
          : isRemoved
          ? 'transition-colors duration-150 border-danger-ink/40 bg-danger-ink/5 opacity-75'
          : isCover && showCover
          ? 'transition-colors duration-150 border-action ring-1.5 ring-action shadow-xs'
          : 'transition-colors duration-150 border-line hover:border-line-subtle hover:shadow-xs'
      }`}
    >
      {/* 1. Header do Card (todo o cabeçalho funciona como alça de arraste rápida) — oculto em minimalCard */}
      {!minimalCard && (
      <div
        {...attributes}
        {...listeners}
        title="Arrastar para reordenar posição"
        className={`flex items-center justify-between px-3 py-2 bg-surface/50 border-b border-line-subtle touch-none select-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div className="flex items-center gap-1.5">
          {isPendingUploadId(media.id) && (
            <span className="inline-flex items-center rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide whitespace-nowrap">
              Novo
            </span>
          )}

          {showCover && isCover && hasVisualCover && (
            <span className="inline-flex items-center gap-1 rounded-full bg-action/10 border border-action/20 text-action px-2 py-0.5 text-[11px] font-bold whitespace-nowrap">
              <Star size={11} className="fill-current" />
              <span>Capa do Acervo</span>
            </span>
          )}
        </div>

        <span
          aria-label={`Reordenar ${media.fileName}`}
          className="rounded-lg p-1 text-ink-muted group-hover:text-ink transition-colors"
        >
          <GripVertical size={15} />
        </span>
      </div>
      )}

      {/* 2. Área de Mídia / Imagem ou Placeholder Blueprint */}
      <div className={`relative w-full bg-sunken overflow-hidden flex items-center justify-center border-b border-line-subtle ${minimalCard ? 'aspect-[4/3]' : 'h-44'}`}>
        {minimalCard && (
          <>
            <div className="absolute top-2 left-2 z-20 flex items-center gap-1 pointer-events-none">
              {isPendingUploadId(media.id) && (
                <span className="rounded-full bg-emerald-600/90 px-2 py-0.5 text-[10px] font-bold text-white">
                  Novo
                </span>
              )}
              {showCover && isCover && hasVisualCover && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-action px-2 py-0.5 text-[10px] font-bold text-on-action">
                  <Star size={10} className="fill-current" />
                  <span>Capa</span>
                </span>
              )}
            </div>
            <button
              type="button"
              {...attributes}
              {...listeners}
              title="Arrastar para reordenar"
              aria-label={`Reordenar ${media.fileName}`}
              className={`absolute top-2 right-2 z-40 rounded-lg bg-black/55 p-1 text-white/90 hover:bg-black/75 backdrop-blur-xs touch-none select-none ${
                isDragging ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            >
              <GripVertical size={14} />
            </button>
          </>
        )}
        {hasVisualCover && displayImageUrl ? (
          <div className="relative h-full w-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={cleanDisplayImageUrl || displayImageUrl}
              alt={media.fileName}
              draggable={false}
              style={{
                objectPosition: `${framing.focalPoint.x}% ${framing.focalPoint.y}%`,
                objectFit: framing.fitMode,
              }}
              className={`h-full w-full ${
                isDragging ? '' : 'transition-transform duration-300 group-hover:scale-105'
              }`}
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
      {minimalCard ? (
        <div className="flex flex-1 flex-col justify-between gap-2.5 p-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <a
                href={cleanFileUrl}
                target="_blank"
                rel="noreferrer"
                title={media.originalName || media.fileName}
                className="truncate text-xs font-semibold text-ink hover:text-action transition-colors"
              >
                {media.originalName || media.fileName}
              </a>
              {media.sizeBytes ? (
                <span className="text-[11px] text-ink-muted shrink-0 font-mono">
                  {formatBytes(media.sizeBytes)}
                </span>
              ) : null}
            </div>

            {currentCaption ? (
              <button
                type="button"
                onClick={onOpenCaption}
                className="group/cap w-full rounded-xl border border-action/25 bg-action/5 hover:bg-action/10 p-2 text-left transition-colors cursor-pointer space-y-1"
                title="Clique para editar a legenda"
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1 font-semibold text-action">
                    <Tag size={11} className="shrink-0" />
                    <span>Legenda</span>
                  </span>
                  <span className="font-semibold text-action group-hover/cap:underline">
                    Editar legenda
                  </span>
                </div>
                <p className="line-clamp-2 text-xs text-ink leading-snug">
                  {currentCaption}
                </p>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenCaption}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-line hover:border-action/60 bg-surface hover:bg-surface-2/60 px-2.5 py-2 text-xs font-medium text-ink-muted hover:text-action transition-colors cursor-pointer"
              >
                <Tag size={12} className="shrink-0" />
                <span>Adicionar legenda</span>
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-line-subtle pt-2 text-xs">
            {showCover && hasVisualCover ? (
              isCover ? (
                <span className="inline-flex items-center gap-1 font-semibold text-action">
                  <Check size={13} />
                  <span>Capa ativa</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={onSetCover}
                  className="inline-flex items-center gap-1 font-medium text-ink-muted hover:text-action transition-colors cursor-pointer"
                >
                  <Star size={13} />
                  <span>Tornar capa</span>
                </button>
              )
            ) : (
              <span />
            )}

            <button
              type="button"
              onClick={onToggleRemove}
              title={isRemoved ? 'Desfazer remoção' : 'Remover arquivo'}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium transition-colors cursor-pointer ${
                isRemoved
                  ? 'bg-danger-ink/10 text-danger-ink font-semibold'
                  : 'text-ink-muted hover:bg-danger-ink/10 hover:text-danger-ink'
              }`}
            >
              {isRemoved ? <Undo2 size={13} /> : <Trash2 size={13} />}
              <span>{isRemoved ? 'Desfazer' : 'Remover'}</span>
            </button>
          </div>
        </div>
      ) : (
      <div className="flex flex-1 flex-col p-3 justify-between gap-2.5">
        <div>
          <div className="flex items-start justify-between gap-1.5">
            <a
              href={cleanFileUrl}
              target="_blank"
              rel="noreferrer"
              title={media.originalName || media.fileName}
              className="line-clamp-2 break-all text-xs font-semibold text-ink hover:text-action transition-colors flex-1 leading-snug"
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

        {/* Trigger de Legenda Amplo e Profissional */}
        <div className="relative">
          {(() => {
            const metaBadges = hasMetadataFields
              ? [
                  currentMetadata?.event ? `Evento: ${currentMetadata.event}` : null,
                  currentMetadata?.dateText ? `Data: ${currentMetadata.dateText}` : null,
                  currentMetadata?.locationCity || currentMetadata?.locationState
                    ? [currentMetadata?.locationCity, currentMetadata?.locationState].filter(Boolean).join(', ')
                    : null,
                  currentMetadata?.peopleText ? `Pessoas` : null,
                  currentMetadata?.rights ? `Direitos` : null,
                ].filter(Boolean) as string[]
              : [];
            const hasFilledInfo = Boolean(currentCaption || metaBadges.length > 0);
            if (hasFilledInfo) {
              return (
                <button
                  type="button"
                  onClick={onOpenCaption}
                  className="group/cap flex w-full items-start gap-2 rounded-xl border border-line bg-surface-2/60 hover:bg-surface-2 hover:border-action/40 p-2.5 text-left text-xs transition-all cursor-pointer shadow-2xs hover:shadow-xs"
                  title={
                    hasMetadataFields
                      ? 'Clique para editar legenda, evento, localização, data, pessoas e direitos autorais'
                      : 'Clique para editar a legenda no modal profissional'
                  }
                >
                  <div className="flex size-5 shrink-0 items-center justify-center rounded-md bg-action/10 text-action mt-0.5">
                    <Tag size={12} />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-action">
                        {hasMetadataFields ? 'Legenda e metadados' : 'Legenda'}
                      </span>
                      <span className="text-[10px] font-semibold text-action group-hover/cap:underline">Editar</span>
                    </div>
                    {currentCaption && (
                      <p className="line-clamp-2 text-xs font-medium text-ink leading-relaxed">
                        "{currentCaption}"
                      </p>
                    )}
                    {metaBadges.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {metaBadges.slice(0, 3).map((badge) => (
                          <span
                            key={badge}
                            className="inline-block max-w-full truncate rounded bg-page px-1.5 py-0.5 text-[10px] font-medium text-ink-2 border border-line-subtle"
                          >
                            {badge}
                          </span>
                        ))}
                        {metaBadges.length > 3 && (
                          <span className="inline-block rounded bg-page px-1.5 py-0.5 text-[10px] font-semibold text-ink-muted border border-line-subtle">
                            +{metaBadges.length - 3}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </button>
              );
            }
            return (
              <button
                type="button"
                onClick={onOpenCaption}
                className="group/cap flex w-full items-center gap-2 rounded-xl border border-dashed border-line hover:border-action/60 bg-page hover:bg-surface-2/60 px-2.5 py-1.5 text-left text-xs text-ink-muted hover:text-ink transition-all cursor-pointer shadow-2xs"
                title={
                  hasMetadataFields
                    ? 'Clique para definir legenda, evento, localização, data, pessoas e direitos autorais'
                    : 'Clique para definir a legenda no modal profissional'
                }
              >
                <Tag size={12} className="shrink-0 text-ink-muted group-hover/cap:text-action transition-colors" />
                <span className="truncate text-xs">
                  {hasMetadataFields ? 'Legenda, evento, data, direitos...' : captionPlaceholder || 'Adicionar legenda...'}
                </span>
                <span className="ml-auto shrink-0 rounded-md bg-action/10 px-2 py-0.5 text-[10px] font-bold text-action opacity-90 group-hover/cap:opacity-100 transition-all">
                  Definir
                </span>
              </button>
            );
          })()}
        </div>

        {/* 4. Rodapé Limpo e Compacto com Zero Cortes */}
        <div className="flex items-center justify-between border-t border-line-subtle pt-2 text-xs gap-1 min-h-[30px]">
          {/* Lado Esquerdo: Capa (se habilitado) */}
          {showCover && (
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
                <div className="flex items-center gap-1">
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
                  {isPdfMedia && (
                    <button
                      type="button"
                      disabled={isExtractingPdfCover}
                      onClick={handleExtractPdfFirstPage}
                      className="inline-flex items-center gap-1 rounded-md border border-line bg-surface hover:border-action hover:text-action px-2 py-0.5 text-xs font-semibold text-ink-2 transition-all cursor-pointer shadow-2xs disabled:opacity-50"
                      title="Extrair 1ª página do PDF como capa"
                    >
                      <span>{isExtractingPdfCover ? 'Gerando…' : '1ª pág.'}</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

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
      )}

      {/* Input de arquivo invisível para escolha manual de capa do documento */}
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

      {/* Modal de Zoom para Imagens com Design Integrado e Harmonioso */}
      {isZoomOpen && displayImageUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Visualização ampliada da imagem"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 sm:p-6 backdrop-blur-md animate-in fade-in duration-150"
          onClick={handleCloseZoom}
        >
          {/* Container Integrado do Modal */}
          <div
            className="relative flex flex-col max-h-[92vh] max-w-[94vw] overflow-hidden rounded-2xl bg-raised border border-line shadow-2xl animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Cabeçalho do Modal: Integrado, elegante e com o ÚNICO botão Fechar vermelho no topo */}
            <div className="flex items-center justify-between border-b border-line-subtle bg-surface/95 px-4 sm:px-6 py-3.5 gap-3 backdrop-blur-sm">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex size-8 items-center justify-center rounded-xl bg-action/10 text-action shrink-0">
                  <LuImage size={17} />
                </span>
                <span
                  className="truncate text-sm sm:text-base font-semibold text-ink"
                  title={media.originalName || media.fileName}
                >
                  {media.originalName || media.fileName}
                </span>
              </div>

              {/* Botão de Fechar Vermelho no Topo (Mais encorpado e chamativo) */}
              <button
                type="button"
                onClick={handleCloseZoom}
                aria-label="Fechar visualização"
                title="Fechar janela (ESC)"
                className="group inline-flex items-center gap-2.5 rounded-xl bg-action hover:bg-action-hover text-on-action px-5 py-2.5 text-sm font-bold shadow-md shadow-action/30 hover:shadow-lg hover:shadow-action/40 hover:-translate-y-0.5 active:scale-95 transition-all cursor-pointer shrink-0"
              >
                <span>Fechar</span>
                <LuX size={16} className="stroke-[3] transition-transform duration-150 group-hover:rotate-90" />
              </button>
            </div>

            {/* Imagem Centralizada com Zoom Interativo (Roda do Mouse, Drag e Toolbar) */}
            <div
              ref={zoomContainerRef}
              className="relative flex items-center justify-center overflow-hidden bg-sunken/40 min-h-[340px] h-[72vh] w-full select-none"
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              style={{
                cursor: zoomScale > 1 ? (isPanning ? 'grabbing' : 'grab') : 'zoom-in',
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={displayImageUrl}
                alt={media.fileName}
                onDoubleClick={handleDoubleClick}
                draggable={false}
                style={{
                  transform: `translate(${zoomPosition.x}px, ${zoomPosition.y}px) scale(${zoomScale})`,
                  transition: isPanning ? 'none' : 'transform 180ms ease-out',
                }}
                className="max-h-[70vh] max-w-[88vw] object-contain rounded-xl shadow-xs pointer-events-auto"
              />

              {/* Toolbar Flutuante de Zoom */}
              <div
                className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 rounded-full bg-surface/90 border border-line-subtle px-2.5 py-1 shadow-lg backdrop-blur-md"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => {
                    setZoomScale((s) => {
                      const next = Math.max(1, Math.round((s - 0.5) * 10) / 10);
                      if (next === 1) setZoomPosition({ x: 0, y: 0 });
                      return next;
                    });
                  }}
                  disabled={zoomScale <= 1}
                  title="Diminuir zoom (-)"
                  aria-label="Diminuir zoom"
                  className="flex size-7 items-center justify-center rounded-full text-ink hover:bg-surface-2 disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer"
                >
                  <LuZoomOut size={15} />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setZoomScale(1);
                    setZoomPosition({ x: 0, y: 0 });
                  }}
                  title="Restaurar zoom original (100%)"
                  className="px-2 py-0.5 text-xs font-bold text-ink hover:text-action transition-colors cursor-pointer min-w-[50px] text-center"
                >
                  {Math.round(zoomScale * 100)}%
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setZoomScale((s) => Math.min(5, Math.round((s + 0.5) * 10) / 10));
                  }}
                  disabled={zoomScale >= 5}
                  title="Aumentar zoom (+)"
                  aria-label="Aumentar zoom"
                  className="flex size-7 items-center justify-center rounded-full text-ink hover:bg-surface-2 disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer"
                >
                  <LuZoomIn size={15} />
                </button>

                {zoomScale > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      setZoomScale(1);
                      setZoomPosition({ x: 0, y: 0 });
                    }}
                    title="Redefinir visualização"
                    aria-label="Redefinir visualização"
                    className="flex size-7 items-center justify-center rounded-full text-ink-muted hover:text-ink hover:bg-surface-2 transition-all cursor-pointer border-l border-line-subtle ml-0.5 pl-0.5"
                  >
                    <LuRotateCcw size={13} />
                  </button>
                )}
              </div>
            </div>

            {/* Rodapé Informativo */}
            <div className="flex items-center justify-between border-t border-line-subtle bg-surface/95 px-4 sm:px-5 py-2.5">
              <span className="text-2xs text-ink-muted">
                Use a rolagem do mouse ou clique duplo para dar zoom • Arraste para mover • Pressione <kbd className="rounded border border-line bg-sunken px-1.5 py-0.5 text-[10px] font-mono font-semibold text-ink">ESC</kbd> para fechar
              </span>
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
  index: _index,
  isCover,
  showCover = true,
  minimalCard = false,
  isRemoved,
  customCoverUrl,
  customCoverFile,
  onSetCover,
  onSetDocumentCover,
  onRemoveDocumentCover,
  onToggleRemove,
  framing,
  onOpenFraming,
  captionPrefix,
  captionPlaceholder,
  currentCaption,
  hasMetadataFields = false,
  currentMetadata,
  onOpenCaption,
}: {
  media: StoredMedia;
  index: number;
  isCover: boolean;
  showCover?: boolean;
  isRemoved: boolean;
  customCoverUrl?: string | null;
  customCoverFile?: File | null;
  onSetCover: () => void;
  onSetDocumentCover: (file: File) => void;
  onRemoveDocumentCover: () => void;
  onToggleRemove: () => void;
  framing: { focalPoint: { x: number; y: number }; fitMode: 'cover' | 'contain' };
  onOpenFraming: () => void;
  captionPrefix: string;
  captionPlaceholder: string;
  currentCaption: string;
  hasMetadataFields?: boolean;
  currentMetadata?: MediaExtraMetadata;
  minimalCard?: boolean;
  onOpenCaption: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: media.id,
    transition: {
      duration: 150,
      easing: 'cubic-bezier(0.25, 1, 0.5, 1)',
    },
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!fileInputRef.current || typeof DataTransfer === 'undefined') return;
    if (!customCoverFile) return;
    const dt = new DataTransfer();
    if (customCoverFile.size > 0) {
      dt.items.add(customCoverFile);
    }
    fileInputRef.current.files = dt.files;
  }, [customCoverFile]);
  const mediaType = resolveMediaType(media.mimeType, media.originalName || media.fileName || media.url);
  const isDirectImage = mediaType === MediaType.IMAGEM;
  const detectedPlatform = detectVideoPlatform(media.url);
  const autoYtThumb = getYoutubeThumbnail(media.url);
  const effectiveCustomCover = customCoverUrl ?? autoYtThumb;
  const hasVisualCover = isDirectImage || !!effectiveCustomCover;

  const badgeLabel = detectedPlatform ? detectedPlatform.label : getMediaBadgeLabel(media.mimeType, media.fileName || media.url);

  const cleanFileUrl = media.url.split('?')[0];
  const displayImageUrl = isDirectImage ? media.thumbnailUrl ?? media.url : effectiveCustomCover ?? null;

  return (
    <li
      ref={setNodeRef}
      style={{
        transform: isDragging ? undefined : CSS.Translate.toString(transform),
        transition: isDragging ? undefined : transition,
      }}
      className={`flex flex-col gap-2.5 rounded-2xl border p-3.5 ${
        isDragging
          ? 'opacity-35 border-dashed border-action bg-action/5'
          : isRemoved
          ? 'transition-colors duration-150 border-danger-ink/40 bg-danger-ink/5 opacity-75'
          : isCover && showCover
          ? 'transition-colors duration-150 border-action ring-1 ring-action bg-action/[0.02]'
          : 'transition-colors duration-150 border-line bg-raised hover:border-line-subtle'
      }`}
    >
      {/* Linha Superior Responsiva: Título com Espaço e Toolbar Sem Sobreposições */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 min-w-0">
        {/* Lado Esquerdo: Alça, Posição, Thumbnail e Metadados do Arquivo */}
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <button
            type="button"
            {...attributes}
            {...listeners}
            aria-label={`Reordenar ${media.fileName}`}
            className="cursor-grab touch-none text-ink-muted hover:text-ink active:cursor-grabbing p-1.5 rounded-lg hover:bg-surface-2-hover transition-colors shrink-0"
          >
            <GripVertical size={18} />
          </button>

          {hasVisualCover && displayImageUrl ? (
            <div className="relative shrink-0">
              <MediaPreview url={displayImageUrl} name={media.fileName} framing={framing} />
              {!isDirectImage && (
                <span className="absolute bottom-1.5 right-1.5 rounded-md bg-neutral-900/90 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-xs border border-white/20 backdrop-blur-xs leading-tight pointer-events-none">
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

          <div className="min-w-0 flex-1 flex flex-col justify-center gap-0.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <a
                href={cleanFileUrl}
                target="_blank"
                rel="noreferrer"
                className="truncate text-sm font-semibold text-ink hover:text-action transition-colors"
                title={media.originalName || media.fileName}
              >
                {media.originalName || media.fileName}
              </a>
              <a
                href={cleanFileUrl}
                target="_blank"
                rel="noreferrer"
                className="shrink-0 text-ink-muted hover:text-action transition-colors p-0.5"
                title="Abrir arquivo em nova aba"
              >
                <ExternalLink size={12} />
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px] text-ink-muted font-mono">
              {media.originalName && media.originalName !== media.fileName && (
                <span className="truncate max-w-[180px] text-ink-muted" title={`Arquivo: ${media.fileName}`}>
                  {media.fileName}
                </span>
              )}
              {media.sizeBytes != null && (
                <span className="tabular-nums whitespace-nowrap font-medium text-ink-2">
                  {formatBytes(media.sizeBytes)}
                </span>
              )}
              {media.sizeBytes != null && media.checksum && <span>•</span>}
              {media.checksum && (
                <span
                  className="rounded bg-sunken px-1.5 py-0.5 text-[10px] text-ink-muted border border-line-subtle whitespace-nowrap"
                  title={`SHA-256: ${media.checksum}`}
                >
                  SHA: {media.checksum.slice(0, 8)}…
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Lado Direito: Toolbar de Ações Limpa e Sem Quebras Indesejadas */}
        <div className="flex flex-wrap items-center justify-start lg:justify-end gap-1.5 shrink-0 pl-11 lg:pl-0">
          {hasVisualCover ? (
            <>
              <button
                type="button"
                onClick={onOpenFraming}
                title="Ajustar área de visualização e ponto focal"
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-page px-2.5 py-1 text-xs font-semibold text-ink-2 hover:border-action hover:text-action hover:bg-surface-2-hover transition-all cursor-pointer shadow-2xs whitespace-nowrap"
              >
                <Crosshair size={13} className="text-action" />
                <span>Área de foco</span>
              </button>

              {showCover && (
                isCover ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-action px-3 py-1 text-xs font-bold text-on-action shadow-xs animate-in fade-in duration-150 whitespace-nowrap">
                    <Star size={12} className="fill-current" />
                    <span>Capa</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={onSetCover}
                    className="inline-flex items-center gap-1.5 rounded-full border border-line bg-page px-2.5 py-1 text-xs font-semibold text-ink-muted hover:border-action hover:text-action hover:bg-surface-2-hover transition-all cursor-pointer shadow-2xs whitespace-nowrap"
                  >
                    <Star size={12} />
                    <span>Tornar capa</span>
                  </button>
                )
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
                    className="inline-flex items-center gap-1 rounded-full border border-line bg-page px-2.5 py-1 text-xs font-semibold text-ink-muted hover:text-action transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <ImagePlus size={12} />
                    <span>Trocar capa</span>
                  </button>
                  <button
                    type="button"
                    onClick={onRemoveDocumentCover}
                    title="Remover imagem de capa"
                    className="flex size-6 items-center justify-center rounded-full border border-line bg-page text-ink-muted hover:text-danger-ink hover:border-danger-ink/40 transition-colors cursor-pointer"
                    aria-label="Remover imagem de capa"
                  >
                    <ImageOff size={11} />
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
              className="inline-flex items-center gap-1.5 rounded-full border border-action/30 bg-action/5 hover:bg-action/10 px-3 py-1 text-xs font-semibold text-action transition-all cursor-pointer shadow-2xs whitespace-nowrap"
              title={`Definir imagem de capa para ${media.fileName}`}
            >
              <ImagePlus size={13} />
              <span>Definir capa</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleRemove}
            className={`flex shrink-0 items-center gap-1.5 text-xs font-semibold rounded-full border px-2.5 py-1 transition-all cursor-pointer whitespace-nowrap ${
              isRemoved
                ? 'border-danger-ink bg-danger-ink/10 text-danger-ink font-bold'
                : 'border-line text-ink-muted hover:border-danger-ink hover:text-danger-ink hover:bg-danger-ink/5'
            }`}
          >
            {isRemoved ? <Undo2 size={12} /> : <Trash2 size={12} />}
            <span>{isRemoved ? 'Desfazer' : 'Remover'}</span>
          </button>
        </div>
      </div>

      {/* Linha de Legenda Integrada: Alinhada, com Prévia e Abertura do Modal Profissional */}
      <div className="pl-0 sm:pl-11 w-full min-w-0 pt-2 border-t border-line-subtle/50">
        {(() => {
          const metaBadges = hasMetadataFields
            ? [
                currentMetadata?.event ? `Evento: ${currentMetadata.event}` : null,
                currentMetadata?.dateText ? `Data: ${currentMetadata.dateText}` : null,
                currentMetadata?.locationCity || currentMetadata?.locationState
                  ? [currentMetadata?.locationCity, currentMetadata?.locationState].filter(Boolean).join(', ')
                  : null,
                currentMetadata?.peopleText ? `Pessoas: ${currentMetadata.peopleText}` : null,
                currentMetadata?.rights ? `Direitos: ${currentMetadata.rights}` : null,
              ].filter(Boolean) as string[]
            : [];
          const hasFilledInfo = Boolean(currentCaption || metaBadges.length > 0);
          if (hasFilledInfo) {
            return (
              <button
                type="button"
                onClick={onOpenCaption}
                className="group/cap flex w-full items-start gap-2.5 rounded-xl border border-line bg-surface-2/60 hover:bg-surface-2 hover:border-action/40 p-2.5 text-left text-xs transition-all cursor-pointer shadow-2xs hover:shadow-xs"
                title={
                  hasMetadataFields
                    ? 'Clique para editar legenda, evento, localização, data, pessoas e direitos autorais'
                    : 'Clique para editar a legenda no modal profissional'
                }
              >
                <div className="flex size-5 shrink-0 items-center justify-center rounded-md bg-action/10 text-action mt-0.5">
                  <Tag size={12} />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-action">
                      {hasMetadataFields ? 'Legenda e metadados' : 'Legenda Definida'}
                    </span>
                    <span className="text-[10px] font-semibold text-action group-hover/cap:underline">
                      {hasMetadataFields ? 'Editar dados' : 'Editar legenda'}
                    </span>
                  </div>
                  {currentCaption && (
                    <p className="line-clamp-2 text-xs font-medium text-ink leading-relaxed">
                      "{currentCaption}"
                    </p>
                  )}
                  {metaBadges.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {metaBadges.map((badge) => (
                        <span
                          key={badge}
                          className="inline-block max-w-full truncate rounded bg-page px-2 py-0.5 text-[10px] font-medium text-ink-2 border border-line-subtle"
                        >
                          {badge}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </button>
            );
          }
          return (
            <button
              type="button"
              onClick={onOpenCaption}
              className="group/cap flex w-full items-center gap-2 rounded-xl border border-dashed border-line hover:border-action/60 bg-page hover:bg-surface-2/60 px-3 py-1.5 text-left text-xs text-ink-muted hover:text-ink transition-all cursor-pointer shadow-2xs"
              title={
                hasMetadataFields
                  ? 'Clique para definir legenda, evento, localização, data, pessoas e direitos autorais'
                  : 'Clique para definir a legenda no modal profissional'
              }
            >
              <Tag size={12} className="shrink-0 text-ink-muted group-hover/cap:text-action transition-colors" />
              <span className="truncate text-xs font-medium">
                {hasMetadataFields
                  ? 'Adicionar legenda, evento, localização, data, pessoas e direitos autorais...'
                  : captionPlaceholder || 'Adicionar legenda detalhada...'}
              </span>
              <span className="ml-auto shrink-0 rounded-md bg-action/10 px-2 py-0.5 text-[10px] font-bold text-action opacity-90 group-hover/cap:opacity-100 transition-all">
                {hasMetadataFields ? 'Definir dados' : 'Definir Legenda'}
              </span>
            </button>
          );
        })()}
      </div>

      {/* Input de arquivo invisível para escolha manual de capa do documento */}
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
