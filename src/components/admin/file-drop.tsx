'use client';

import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { formatBytes } from '@/components/admin/ui';
import { MediaType } from '@/generated/prisma';
import { isImageMedia, resolveMediaType, getMediaThumbBadge, MEDIA_LABEL } from '@/lib/acervo';
import { UploadEngine, type UploadProgress } from '@/lib/uploads/upload-engine';
import { MAX_VIDEO_BYTES, MULTIPART_THRESHOLD } from '@/lib/schemas/media';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useBodyScrollLock } from '@/hooks/use-body-scroll-lock';
import {
  HiCheckCircle as CheckCircle2,
  HiOutlineExclamationTriangle as AlertCircle,
  HiArrowPath as Loader2,
  HiStar as Star,
  HiTrash as Trash2,
  HiArrowPath as RotateCcw,
  HiClock as Clock,
  HiXMark as X,
  HiFilm as Film,
  HiDocumentText as FileText,
} from 'react-icons/hi2';
import {
  LuGripVertical as GripVertical,
  LuCrosshair as Crosshair,
  LuImagePlus as ImagePlus,
} from 'react-icons/lu';
import { encodeFramingValue } from '@/lib/media/framing';
import { MediaFramingModal } from '@/components/admin/media-framing-modal';
import { MediaPlaceholder } from '@/components/admin/media-placeholder';
import { VideoPlayer } from '@/components/ui/video-player';
import { getPendingStagedUploads, deleteStagedUpload } from '@/app/actions/media/get-pending-staged-uploads';
import { toast } from 'sonner';
import { ClientPagination } from '@/components/admin/client-pagination';

interface Chosen {
  id: string;
  file: File;
  fileSize?: number;
  coverFile?: File | null;
  coverPreviewUrl?: string | null;
  caption: string;
  progress: number;
  status: 'pending' | 'queued' | 'uploading' | 'success' | 'error';
  /** Chave no S3 para uploads diretos via pre-signed URL. */
  fileKey?: string;
  /** Se true, o arquivo foi enviado diretamente ao storage. */
  isDirectUpload?: boolean;
  /** Velocidade de upload em bytes/segundo. */
  uploadSpeed?: number;
  /** Tempo estimado restante em segundos. */
  etaSeconds?: number;
  /** Posição na fila de upload (0 = ativo). */
  queuePosition?: number;
  /** Total de chunks para multipart upload. */
  chunksTotal?: number;
  /** Chunks completados. */
  chunksCompleted?: number;
  /** Retentativas acumuladas. */
  retryCount?: number;
  /** Mensagem de erro. */
  errorMessage?: string;
  focalPoint: { x: number; y: number };
  fitMode: 'cover' | 'contain';
}

export function FileDrop({
  name,
  accept,
  maxBytes,
  captionName,
  hasExistingFiles,
  coverName = 'capaArquivo',
  initialFiles,
}: {
  name: string;
  accept: string;
  maxBytes: number;
  captionName?: string;
  hasExistingFiles?: boolean;
  coverName?: string;
  /** Arquivos com legendas restaurados do rascunho. */
  initialFiles?: Array<{
    file: File;
    caption?: string;
    coverFile?: File | null;
    focalPoint?: { x: number; y: number };
    fitMode?: 'cover' | 'contain';
  }>;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<Chosen[]>(() => {
    if (!initialFiles?.length) return [];
    return initialFiles.map((item, idx) => ({
      id: `arquivo-${idx}`,
      file: item.file,
      caption: item.caption ?? '',
      coverFile: item.coverFile ?? null,
      coverPreviewUrl: item.coverFile ? URL.createObjectURL(item.coverFile) : null,
      progress: 100,
      status: 'success',
      focalPoint: item.focalPoint ?? { x: 50, y: 50 },
      fitMode: item.fitMode ?? 'cover',
    }));
  });
  const [dragging, setDragging] = useState(false);
  const [selectedCoverIndex, setSelectedCoverIndex] = useState<number | null>(() => {
    if (!initialFiles?.length || hasExistingFiles) return null;
    const firstImgIdx = initialFiles.findIndex(
      (f) => isImageMedia(f.file.type, f.file.name) || !!f.coverFile,
    );
    return firstImgIdx !== -1 ? firstImgIdx : null;
  });
  const [activeFramingId, setActiveFramingId] = useState<string | null>(null);
  const [restoredCount, setRestoredCount] = useState(0);

  // Sincroniza e recupera automaticamente uploads que já estão no storage
  useEffect(() => {
    let active = true;

    async function syncStaged() {
      try {
        const pending = await getPendingStagedUploads();
        if (!active || !pending || pending.length === 0) return;

        let addedCount = 0;

        setFiles((current) => {
          const existingKeys = new Set(current.map((f) => f.fileKey).filter(Boolean));
          const existingNames = new Set(current.map((f) => f.file.name));
          const toAdd: Chosen[] = [];

          for (const item of pending) {
            if (!existingKeys.has(item.fileKey) && !existingNames.has(item.fileName)) {
              toAdd.push({
                id: `staged-${item.fileKey.replace(/[^a-zA-Z0-9]/g, '_')}`,
                file: new File([], item.fileName, { type: item.fileType }),
                fileSize: item.fileSize,
                caption: '',
                progress: 100,
                status: 'success',
                isDirectUpload: true,
                fileKey: item.fileKey,
                focalPoint: { x: 50, y: 50 },
                fitMode: 'cover',
              });
            }
          }

          if (toAdd.length === 0) return current;
          addedCount = toAdd.length;
          return [...current, ...toAdd];
        });

        if (active) {
          setTimeout(() => {
            if (!active || addedCount === 0) return;
            setRestoredCount(addedCount);
            toast.success(
              `${addedCount} vídeo(s) recuperado(s) do storage e pronto(s) para salvar!`,
              {
                id: 'staged-restore-toast',
                duration: 5000,
              }
            );
          }, 50);
        }
      } catch {
        // Ignora silenciosamente se houver falha de rede
      }
    }

    void syncStaged();

    return () => {
      active = false;
    };
  }, []);

  const nextId = useRef(initialFiles?.length ?? 0);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function updateFile(id: string, partial: Partial<Chosen>) {
    setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, ...partial } : f)));
  }

  // Instância singleton do UploadEngine (persiste entre re-renders)
  const engineRef = useRef<UploadEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new UploadEngine();
  }
  const engine = engineRef.current;

  // Subscrever ao progresso do engine
  useEffect(() => {
    const unsubscribe = engine.onProgress((progress: UploadProgress) => {
      setFiles((prev) =>
        prev.map((f) => {
          if (f.id !== progress.id) return f;
          return {
            ...f,
            status: progress.status === 'queued' ? 'queued' : progress.status,
            progress: progress.progress,
            uploadSpeed: progress.speed,
            etaSeconds: progress.etaSeconds,
            queuePosition: progress.queuePosition,
            chunksTotal: progress.chunksTotal,
            chunksCompleted: progress.chunksCompleted,
            retryCount: progress.retryCount,
            fileKey: progress.fileKey ?? f.fileKey,
            isDirectUpload: progress.chunksTotal > 0,
            errorMessage: progress.errorMessage,
          };
        })
      );
    });
    return unsubscribe;
  }, [engine]);

  /**
   * Inicia o upload de um arquivo.
   * - Arquivos < 25 MB: marcados como 'success' (multipart form no submit).
   * - Arquivos ≥ 25 MB: enviados ao UploadEngine (fila + multipart S3).
   */
  const uploadFile = useCallback((chosenId: string, file: File) => {
    if (file.size < MULTIPART_THRESHOLD) {
      updateFile(chosenId, { status: 'success', progress: 100, isDirectUpload: false });
      return;
    }
    engine.enqueue(chosenId, file);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine]);

  function add(incoming: FileList | null) {
    if (!incoming?.length) return;
    const existing = new Set(files.map((c) => `${c.file.name}:${c.file.size}`));
    const newFiles: Chosen[] = [];

    for (const file of Array.from(incoming)) {
      if (!existing.has(`${file.name}:${file.size}`)) {
        const id = `arquivo-${nextId.current++}`;
        newFiles.push({
          id,
          file,
          caption: '',
          progress: 0,
          status: 'pending',
          focalPoint: { x: 50, y: 50 },
          fitMode: 'cover',
        });
      }
    }

    if (newFiles.length === 0) return;

    setFiles((prev) => {
      const updated = [...prev, ...newFiles];
      if (selectedCoverIndex === null && !hasExistingFiles) {
        const firstImgIdx = updated.findIndex(
          (f) => isImageMedia(f.file.type, f.file.name) || !!f.coverPreviewUrl,
        );
        if (firstImgIdx !== -1) {
          setSelectedCoverIndex(firstImgIdx);
        }
      }
      return updated;
    });
    newFiles.forEach((f) => uploadFile(f.id, f.file));
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = files.findIndex((f) => f.id === active.id);
      const newIndex = files.findIndex((f) => f.id === over.id);
      setFiles((prev) => arrayMove(prev, oldIndex, newIndex));
      if (selectedCoverIndex === oldIndex) {
        setSelectedCoverIndex(newIndex);
      }
    }
  }

  function setCaption(id: string, caption: string) {
    updateFile(id, { caption });
  }

  function handleSetDocumentCover(id: string, coverFile: File) {
    const coverPreviewUrl = URL.createObjectURL(coverFile);
    updateFile(id, { coverFile, coverPreviewUrl });
    const idx = files.findIndex((f) => f.id === id);
    if (idx !== -1) {
      setSelectedCoverIndex(idx);
    }
  }

  function handleRemoveDocumentCover(id: string) {
    updateFile(id, { coverFile: null, coverPreviewUrl: null });
  }

  function handleSaveFraming(id: string, focalPoint: { x: number; y: number }, fitMode: 'cover' | 'contain') {
    updateFile(id, { focalPoint, fitMode });
  }

  const isInitialMount = useRef(true);

  // Sincroniza os arquivos selecionados com o input file HTML para submissão multipart nativa
  useEffect(() => {
    if (!inputRef.current || typeof DataTransfer === 'undefined') return;
    const dt = new DataTransfer();
    files
      .filter((f) => !f.isDirectUpload && f.file.size > 0)
      .forEach((f) => dt.items.add(f.file));
    inputRef.current.files = dt.files;
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    inputRef.current.dispatchEvent(new Event('change', { bubbles: true }));
  }, [files]);

  function remove(id: string) {
    // Cancelar upload no engine se em andamento
    engine.cancel(id);

    setFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target?.fileKey?.startsWith('uploads/tmp/')) {
        void deleteStagedUpload(target.fileKey);
      }
      const idx = prev.findIndex((f) => f.id === id);
      const next = prev.filter((f) => f.id !== id);
      if (selectedCoverIndex === idx) {
        const firstImgIdx = next.findIndex(
          (f) => isImageMedia(f.file.type, f.file.name) || !!f.coverPreviewUrl,
        );
        setSelectedCoverIndex(firstImgIdx !== -1 && !hasExistingFiles ? firstImgIdx : null);
      } else if (selectedCoverIndex !== null && selectedCoverIndex > idx) {
        setSelectedCoverIndex(selectedCoverIndex - 1);
      }
      return next;
    });
  }

  const activeFramingChosen = files.find((f) => f.id === activeFramingId);
  const [activeFramingUrl, setActiveFramingUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!activeFramingChosen) {
      setActiveFramingUrl(null);
      return;
    }

    if (activeFramingChosen.coverPreviewUrl) {
      setActiveFramingUrl(activeFramingChosen.coverPreviewUrl);
      return;
    }

    if (!activeFramingChosen.file.type.startsWith('image/')) {
      setActiveFramingUrl(null);
      return;
    }

    let active = true;
    const reader = new FileReader();
    reader.onload = () => {
      if (active && typeof reader.result === 'string') {
        setActiveFramingUrl(reader.result);
      }
    };
    reader.readAsDataURL(activeFramingChosen.file);

    return () => {
      active = false;
    };
  }, [activeFramingChosen]);

  const fileDropContainerRef = useRef<HTMLDivElement>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<number | 'all'>(12);

  const totalItems = files.length;
  const effectivePageSize = pageSize === 'all' ? totalItems : pageSize;
  const totalPages = pageSize === 'all' ? 1 : Math.max(1, Math.ceil(totalItems / effectivePageSize));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);

  const paginatedFiles = useMemo(() => {
    if (pageSize === 'all') return files;
    const startIndex = (safeCurrentPage - 1) * effectivePageSize;
    return files.slice(startIndex, startIndex + effectivePageSize);
  }, [files, safeCurrentPage, effectivePageSize, pageSize]);

  return (
    <div ref={fileDropContainerRef} className="flex flex-col gap-4">
      {/* Campos escondidos de enquadramento enviados junto com o form */}
      {files.map((chosen) => (
        <input
          key={`framing-${chosen.id}`}
          type="hidden"
          name="framing"
          value={encodeFramingValue(chosen.focalPoint, chosen.fitMode)}
        />
      ))}

      {/* Legendas de todos os novos arquivos para envio no formulário */}
      {captionName &&
        files.map((chosen) => (
          <input
            key={`caption-root-${chosen.id}`}
            type="hidden"
            name={captionName}
            value={chosen.caption}
          />
        ))}

      {/* Metadados de uploads diretos (vídeos grandes enviados ao S3 em segundo plano) */}
      {files
        .map((chosen, index) => ({ chosen, index }))
        .filter(({ chosen }) => chosen.isDirectUpload && chosen.status === 'success' && chosen.fileKey)
        .map(({ chosen, index }) => (
          <input
            key={`staged-${chosen.id}`}
            type="hidden"
            name="stagedUpload"
            value={JSON.stringify({
              fileKey: chosen.fileKey,
              fileName: chosen.file.name,
              fileType: chosen.file.type,
              fileSize: chosen.fileSize ?? chosen.file.size,
              caption: chosen.caption || undefined,
              index,
            })}
          />
        ))}

      {/* Identificador da capa selecionada para novo arquivo (indexado) */}
      {selectedCoverIndex !== null && (
        <input type="hidden" name={coverName} value={`novo:${selectedCoverIndex}`} />
      )}

      {/* Banner informativo de restauração do storage */}
      {restoredCount > 0 && (
        <div className="flex items-center justify-between rounded-card border border-action/40 bg-action/5 p-3.5 text-xs text-ink shadow-xs animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="size-4 text-action shrink-0" />
            <span>
              <strong>{restoredCount} vídeo(s)</strong> enviados anteriormente foram recuperados do storage e estão prontos para salvar!
            </span>
          </div>
          <button
            type="button"
            onClick={() => setRestoredCount(0)}
            className="text-ink-muted hover:text-ink text-xs underline cursor-pointer"
          >
            Dispensar
          </button>
        </div>
      )}

      {/* Drag & Drop Area */}
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          add(event.dataTransfer.files);
        }}
        className={`rounded-card border-2 border-dashed p-8 text-center transition-colors ${
          dragging ? 'border-focus bg-brand-soft' : 'border-line bg-page'
        }`}
      >
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          className="mx-auto size-8 text-ink-muted"
        >
          <path d="M12 16V4m0 0L8 8m4-4 4 4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" strokeLinecap="round" />
        </svg>

        <p className="mt-3 text-sm font-semibold text-ink">
          Arraste os arquivos ou{' '}
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="text-link underline underline-offset-4 cursor-pointer hover:opacity-80"
          >
            escolha do computador
          </button>
        </p>
        <p className="mt-1 text-xs text-ink-muted">
          Imagens, PDF, áudio · até {Math.round(maxBytes / 1024 / 1024)} MB | Vídeos · até {Math.round(MAX_VIDEO_BYTES / 1024 / 1024 / 1024)} GB (upload em fila)
        </p>

        <input
          ref={inputRef}
          type="file"
          name={name}
          multiple
          accept={accept}
          onChange={(event) => add(event.target.files)}
          className="sr-only"
        />
      </div>

      {files.length > 0 && (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={paginatedFiles.map((f) => f.id)} strategy={verticalListSortingStrategy}>
            <ul className="flex flex-col gap-2">
              {paginatedFiles.map((chosen, index) => {
                const globalIndex = pageSize === 'all' ? index : (safeCurrentPage - 1) * effectivePageSize + index;
                return (
                  <SortableFile
                    key={chosen.id}
                    id={chosen.id}
                    index={globalIndex}
                    chosen={chosen}
                    isCover={selectedCoverIndex === globalIndex}
                    onSetCover={() => setSelectedCoverIndex(globalIndex)}
                    onSetDocumentCover={(f) => handleSetDocumentCover(chosen.id, f)}
                    onRemoveDocumentCover={() => handleRemoveDocumentCover(chosen.id)}
                    onOpenFraming={() => setActiveFramingId(chosen.id)}
                    captionName={captionName}
                    onCaptionChange={(c) => setCaption(chosen.id, c)}
                    onRemove={() => remove(chosen.id)}
                    onRetry={() => engine.retry(chosen.id)}
                  />
                );
              })}
            </ul>
          </SortableContext>
        </DndContext>
      )}

      {/* Paginação de Novos Arquivos Selecionados */}
      {totalItems > 12 && (
        <ClientPagination
          currentPage={safeCurrentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={(page) => {
            setCurrentPage(page);
            if (typeof fileDropContainerRef.current?.scrollIntoView === 'function') {
              fileDropContainerRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
          }}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
          itemLabelSingular="novo arquivo"
          itemLabelPlural="novos arquivos"
        />
      )}

      {/* Modal de Ajuste de Área de Foco para novos arquivos */}
      {activeFramingChosen && activeFramingUrl && (
        <MediaFramingModal
          isOpen={true}
          onClose={() => setActiveFramingId(null)}
          imageUrl={activeFramingUrl}
          fileName={activeFramingChosen.file.name}
          initialFocalPoint={activeFramingChosen.focalPoint}
          initialFitMode={activeFramingChosen.fitMode}
          onSave={(focalPoint, fitMode) => handleSaveFraming(activeFramingChosen.id, focalPoint, fitMode)}
        />
      )}
    </div>
  );
}

function SortableFile({
  id,
  index,
  chosen,
  isCover,
  onSetCover,
  onSetDocumentCover,
  onRemoveDocumentCover,
  onOpenFraming,
  captionName,
  onCaptionChange,
  onRemove,
  onRetry,
}: {
  id: string;
  index: number;
  chosen: Chosen;
  isCover: boolean;
  onSetCover: () => void;
  onSetDocumentCover: (file: File) => void;
  onRemoveDocumentCover: () => void;
  onOpenFraming: () => void;
  captionName?: string;
  onCaptionChange: (c: string) => void;
  onRemove: () => void;
  onRetry: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const coverInputRef = useRef<HTMLInputElement>(null);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const isDirectImage = isImageMedia(chosen.file.type, chosen.file.name);
  const hasVisualCover = isDirectImage || !!chosen.coverPreviewUrl;

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`flex flex-col gap-2.5 rounded-lg border p-3.5 transition-colors ${
        isDragging
          ? 'z-10 border-action bg-action/5 shadow-md'
          : isCover
          ? 'border-action/40 bg-action/[0.02] shadow-2xs'
          : 'border-line-subtle bg-raised hover:border-line'
      }`}
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          className="cursor-grab touch-none text-ink-muted hover:text-ink active:cursor-grabbing p-1 rounded-sm hover:bg-surface-2-hover"
          {...attributes}
          {...listeners}
        >
          <GripVertical size={18} />
        </button>
        <Preview
          file={chosen.file}
          fileKey={chosen.fileKey}
          fileSize={chosen.fileSize}
          customCoverUrl={chosen.coverPreviewUrl}
          framing={{ focalPoint: chosen.focalPoint, fitMode: chosen.fitMode }}
        />

        <div className="min-w-0 flex-1 flex flex-col justify-center">
          <span className="truncate text-sm font-semibold text-ink">{chosen.file.name}</span>

          {/* Feedback Visual de Estado */}
          <div className="flex items-center gap-2 mt-0.5">
            {chosen.status === 'queued' && (
              <>
                <Clock size={12} className="text-ink-muted" />
                <span className="text-xs text-ink-muted font-medium">
                  Na fila{chosen.queuePosition ? ` (º${chosen.queuePosition})` : ''}
                </span>
              </>
            )}
            {chosen.status === 'uploading' && (
              <>
                <Loader2 size={12} className="animate-spin text-ink-muted" />
                <div className="w-full h-1.5 bg-line rounded-full overflow-hidden">
                  <div
                    className="h-full bg-brand-main transition-all duration-300"
                    style={{ width: `${chosen.progress}%` }}
                  />
                </div>
                <span className="text-[10px] text-ink-muted w-8 tabular-nums">{chosen.progress}%</span>
                {chosen.chunksTotal && chosen.chunksTotal > 1 && (
                  <span className="text-[10px] text-ink-muted tabular-nums">
                    {chosen.chunksCompleted ?? 0}/{chosen.chunksTotal}
                  </span>
                )}
                {chosen.uploadSpeed !== undefined && chosen.uploadSpeed > 0 && (
                  <span className="text-[10px] text-ink-muted">
                    {chosen.uploadSpeed > 1024 * 1024
                      ? `${(chosen.uploadSpeed / 1024 / 1024).toFixed(1)} MB/s`
                      : `${Math.round(chosen.uploadSpeed / 1024)} KB/s`}
                  </span>
                )}
                {chosen.etaSeconds !== undefined && chosen.etaSeconds > 0 && (
                  <span className="text-[10px] text-ink-muted">
                    ~{chosen.etaSeconds >= 60
                      ? `${Math.round(chosen.etaSeconds / 60)} min`
                      : `${chosen.etaSeconds}s`}
                  </span>
                )}
                {chosen.retryCount !== undefined && chosen.retryCount > 0 && (
                  <span className="text-[10px] text-warning-ink" title="Chunks re-tentados">
                    ⚠ {chosen.retryCount}×
                  </span>
                )}
              </>
            )}
            {chosen.status === 'success' && (
              <>
                <CheckCircle2 size={12} className="text-success-ink" />
                <span className="text-xs text-success-ink font-medium">
                  {chosen.isDirectUpload ? 'Enviado ao storage' : 'Pronto para envio'}
                </span>
              </>
            )}
            {chosen.status === 'error' && (
              <>
                <AlertCircle size={12} className="text-danger-ink" />
                <span className="text-xs text-danger-ink">
                  {chosen.errorMessage ?? 'Falha no upload'}
                </span>
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex items-center gap-1 rounded-pill border border-line bg-page px-2 py-0.5 text-[10px] font-semibold text-ink-muted hover:border-action hover:text-action transition-all cursor-pointer"
                >
                  <RotateCcw size={10} />
                  Tentar novamente
                </button>
              </>
            )}
          </div>
        </div>

        <span className="shrink-0 text-xs text-ink-muted tabular-nums">
          {formatBytes(chosen.fileSize ?? chosen.file.size)}
        </span>

        {/* Ações de Imagem: Foco e Capa */}
        <div className="flex items-center gap-2 shrink-0">
          {hasVisualCover && (
            <button
              type="button"
              onClick={onOpenFraming}
              title="Ajustar área de visualização e ponto focal"
              className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-page px-2.5 py-1 text-xs font-semibold text-ink-2 hover:border-action hover:text-action hover:bg-surface-2-hover transition-all cursor-pointer shadow-2xs"
            >
              <Crosshair size={13} className="text-action" />
              <span>Área de foco</span>
            </button>
          )}

          {hasVisualCover ? (
            isCover ? (
              <span className="inline-flex items-center gap-1.5 rounded-pill bg-action px-2.5 py-1 text-xs font-bold text-on-action shadow-xs animate-in fade-in-50 duration-150">
                <Star size={12} className="fill-current" />
                <span>Capa</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={onSetCover}
                className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-page px-2.5 py-1 text-xs font-semibold text-ink-muted hover:border-action hover:text-action hover:bg-surface-2-hover transition-all cursor-pointer shadow-2xs"
              >
                <Star size={12} />
                <span>Definir como capa</span>
              </button>
            )
          ) : (
            <button
              type="button"
              onClick={() => coverInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-pill border border-action/30 bg-action/5 hover:bg-action/10 px-2.5 py-1 text-xs font-semibold text-action transition-all cursor-pointer shadow-2xs"
              title={`Adicionar imagem de capa para ${chosen.file.name}`}
            >
              <ImagePlus size={12} />
              <span>Definir capa</span>
            </button>
          )}

          {!isDirectImage && chosen.coverPreviewUrl && (
            <button
              type="button"
              onClick={onRemoveDocumentCover}
              className="text-xs text-ink-muted hover:text-danger-ink underline cursor-pointer"
            >
              Remover capa
            </button>
          )}

          <button
            type="button"
            onClick={onRemove}
            className="shrink-0 rounded-sm px-2 py-1 text-xs font-semibold text-danger-ink hover:bg-danger cursor-pointer transition-colors"
          >
            Remover
          </button>
        </div>
      </div>

      {captionName && (
        <div className="pl-8 w-full min-w-0">
          <input
            type="text"
            value={chosen.caption}
            onChange={(e) => onCaptionChange(e.target.value)}
            placeholder="Legenda (opcional) — ex.: verso da folha 3"
            aria-label={`Legenda de ${chosen.file.name}`}
            className="w-full rounded-md border border-line bg-page px-3 py-1.5 text-xs text-ink placeholder:text-ink-muted focus:border-action focus:ring-1 focus:ring-action focus:outline-none transition-colors"
            style={{ borderWidth: 'var(--t-border-width)' }}
          />
        </div>
      )}

      {/* Input de capa para o novo documento */}
      {!isDirectImage && (
        <input
          ref={coverInputRef}
          type="file"
          name={`capaNovoArquivo:${index}`}
          accept="image/jpeg,image/png,image/webp,image/avif"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onSetDocumentCover(f);
          }}
          className="sr-only"
        />
      )}
    </li>
  );
}

function Preview({
  file,
  fileKey,
  fileSize,
  customCoverUrl,
  framing,
}: {
  file: File;
  fileKey?: string;
  fileSize?: number;
  customCoverUrl?: string | null;
  framing?: { focalPoint: { x: number; y: number }; fitMode: 'cover' | 'contain' };
}) {
  const [isOpen, setIsOpen] = useState(false);
  useBodyScrollLock(isOpen);
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const mediaType = resolveMediaType(file.type, file.name);
  const isDirectImage = mediaType === MediaType.IMAGEM;
  const isVideo = mediaType === MediaType.VIDEO;
  const isPdf = file.type.includes('pdf') || file.name.toLowerCase().endsWith('.pdf');

  // Extrair thumbnail de imagens via FileReader
  useEffect(() => {
    if (!isDirectImage || file.size === 0) return;
    let active = true;
    const reader = new FileReader();
    reader.onload = () => {
      if (active && typeof reader.result === 'string') {
        setDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);

    return () => {
      active = false;
    };
  }, [file, isDirectImage]);

  // Extrair primeiro frame de vídeos via <video> + <canvas> (seja de arquivo local ou stream do S3)
  useEffect(() => {
    if (!isVideo) return;
    let active = true;
    let localBlobUrl: string | null = null;
    let sourceUrl = '';

    if (file.size > 0) {
      localBlobUrl = URL.createObjectURL(file);
      sourceUrl = localBlobUrl;
    } else if (fileKey) {
      sourceUrl = `/api/media/${fileKey}`;
    } else {
      return;
    }

    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    video.crossOrigin = 'anonymous';

    const cleanUp = () => {
      if (localBlobUrl) {
        URL.revokeObjectURL(localBlobUrl);
        localBlobUrl = null;
      }
    };

    video.addEventListener('loadeddata', () => {
      // Pular para 0.5s para evitar frames pretos em alguns codecs
      video.currentTime = Math.min(0.5, video.duration || 0.5);
    });

    video.addEventListener('seeked', () => {
      if (!active) return;
      try {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth || 320;
        canvas.height = video.videoHeight || 180;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const thumb = canvas.toDataURL('image/jpeg', 0.7);
          if (active) setDataUrl(thumb);
        }
      } catch {
        // Fallback silencioso caso o canvas não consiga capturar o frame
      } finally {
        cleanUp();
      }
    });

    video.addEventListener('error', () => {
      cleanUp();
    });

    video.src = sourceUrl;

    return () => {
      active = false;
      cleanUp();
    };
  }, [file, isVideo, fileKey]);

  // URL do vídeo sob demanda ao abrir o modal
  const [videoModalUrl, setVideoModalUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !isVideo) {
      if (videoModalUrl && videoModalUrl.startsWith('blob:')) {
        URL.revokeObjectURL(videoModalUrl);
      }
      setVideoModalUrl(null);
      return;
    }

    if (file.size > 0) {
      const url = URL.createObjectURL(file);
      setVideoModalUrl(url);
      return () => {
        URL.revokeObjectURL(url);
      };
    } else if (fileKey) {
      setVideoModalUrl(`/api/media/${fileKey}`);
    }
  }, [isOpen, isVideo, file, fileKey]);

  // URL do documento PDF sob demanda ao abrir o modal
  const [pdfModalUrl, setPdfModalUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !isPdf) {
      if (pdfModalUrl && pdfModalUrl.startsWith('blob:')) {
        URL.revokeObjectURL(pdfModalUrl);
      }
      setPdfModalUrl(null);
      return;
    }

    if (file.size > 0) {
      const url = URL.createObjectURL(file);
      setPdfModalUrl(url);
      return () => {
        URL.revokeObjectURL(url);
      };
    } else if (fileKey) {
      setPdfModalUrl(`/api/media/${fileKey}`);
    }
  }, [isOpen, isPdf, file, fileKey]);

  // Fechar com tecla ESC
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const activeUrl = customCoverUrl ?? dataUrl;
  const canPreview = Boolean(activeUrl || isVideo || isPdf);
  const displayBytes = fileSize ?? file.size;

  return (
    <div className="relative">
      {canPreview ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="relative size-12 shrink-0 cursor-zoom-in overflow-hidden rounded-md border border-line bg-surface hover:opacity-90 transition-opacity flex items-center justify-center"
          title={`Visualizar ${file.name}`}
        >
          {activeUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={activeUrl}
              alt={file.name}
              style={{
                objectPosition: framing ? `${framing.focalPoint.x}% ${framing.focalPoint.y}%` : 'center',
                objectFit: framing?.fitMode || 'cover',
              }}
              className="size-full"
            />
          ) : (
            <MediaPlaceholder kind={mediaType} />
          )}

          {/* Badge de tipo sobre a thumbnail */}
          {!isDirectImage && (
            <span className="absolute -bottom-1 -right-1 rounded bg-black/80 px-1 py-0.2 text-[8px] font-bold uppercase text-white shadow-xs">
              {getMediaThumbBadge(file.type, file.name)}
            </span>
          )}
        </button>
      ) : (
        <div className="relative size-12 shrink-0 rounded-md overflow-hidden border border-line bg-sunken flex items-center justify-center">
          <MediaPlaceholder kind={mediaType} />
          {!isDirectImage && (
            <span className="absolute -bottom-1 -right-1 rounded bg-black/80 px-1 py-0.2 text-[8px] font-bold uppercase text-white shadow-xs">
              {getMediaThumbBadge(file.type, file.name)}
            </span>
          )}
        </div>
      )}

      {/* Modal de visualização cinema */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 sm:p-6 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="relative flex flex-col max-h-[92vh] max-w-[95vw] md:max-w-4xl w-full overflow-hidden rounded-2xl border border-white/15 bg-neutral-950/95 shadow-[0_25px_60px_rgba(0,0,0,0.85),0_0_35px_color-mix(in_srgb,var(--t-action-primary-bg)_20%,transparent)] backdrop-blur-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Linha de Destaque com Gradiente Dinâmico da Marca (Aparência) */}
            <div
              className="h-1 w-full shrink-0"
              style={{
                background: 'linear-gradient(90deg, transparent 0%, var(--t-action-primary-bg) 30%, var(--t-accent-500, var(--t-action-primary-bg)) 70%, transparent 100%)',
              }}
            />

            {/* Cabeçalho do Modal no estilo Estúdio Cinema */}
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5 bg-white/[0.03]">
              <div className="flex items-center gap-3 min-w-0 pr-4">
                <span
                  className="inline-flex items-center gap-1.5 rounded-pill px-3 py-1 text-2xs font-bold uppercase tracking-wider shadow-xs shrink-0"
                  style={{
                    background: 'linear-gradient(135deg, color-mix(in srgb, var(--t-action-primary-bg) 25%, transparent), color-mix(in srgb, var(--t-accent-500, var(--t-action-primary-bg)) 20%, transparent))',
                    border: '1px solid color-mix(in srgb, var(--t-action-primary-bg) 45%, transparent)',
                    color: '#ffffff',
                  }}
                >
                  {isVideo ? <Film size={12} style={{ color: 'var(--t-action-primary-bg)' }} /> : isPdf ? <FileText size={12} style={{ color: 'var(--t-action-primary-bg)' }} /> : null}
                  {isPdf ? 'Documento PDF' : MEDIA_LABEL[mediaType]}
                </span>
                <span className="truncate text-sm font-semibold text-white/95" title={file.name}>
                  {file.name}
                </span>
                <span className="text-2xs text-white/50 font-mono shrink-0">
                  ({formatBytes(displayBytes)})
                </span>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Fechar visualização (Esc)"
                title="Fechar (Esc)"
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/70 hover:bg-white/20 hover:text-white transition-all hover:scale-105 active:scale-95 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Corpo do Modal de Preview */}
            <div className="relative flex items-center justify-center bg-black overflow-hidden">
              {isVideo && videoModalUrl ? (
                <div className="w-full aspect-video max-h-[75vh] flex items-center justify-center">
                  <VideoPlayer
                    src={videoModalUrl}
                    title={file.name}
                    poster={dataUrl ?? undefined}
                    autoPlay={false}
                    className="w-full h-full rounded-none"
                  />
                </div>
              ) : isPdf && pdfModalUrl ? (
                <div className="w-full h-[78vh] min-h-[500px] flex flex-col bg-sunken">
                  <iframe
                    src={`${pdfModalUrl}#toolbar=1&navpanes=0&page=1&view=FitH`}
                    title={file.name}
                    className="h-full w-full border-0 bg-sunken"
                  />
                </div>
              ) : activeUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={activeUrl}
                  alt={file.name}
                  className="max-h-[75vh] max-w-full object-contain shadow-2xl p-4"
                />
              ) : (
                <div className="p-12 text-center text-white/60">
                  <div className="size-48 mx-auto rounded-xl overflow-hidden border border-white/10 shadow-2xl">
                    <MediaPlaceholder kind={mediaType} />
                  </div>
                  <p className="mt-4 text-xs font-semibold text-white/90">{file.name}</p>
                </div>
              )}
            </div>

            {/* Rodapé com Dicas de Atalhos e Identidade Visual */}
            {isVideo && (
              <div className="hidden sm:flex items-center justify-between border-t border-white/5 bg-black/60 px-5 py-2 text-2xs text-white/40 font-mono">
                <span>Espaço: Play/Pausa · ← / →: ±10s · M: Mudo · F: Tela Cheia</span>
                <span className="flex items-center gap-1.5 text-white/60">
                  <span
                    className="size-1.5 rounded-full animate-pulse"
                    style={{ backgroundColor: 'var(--t-action-primary-bg)' }}
                  />
                  Estúdio White Memo
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
