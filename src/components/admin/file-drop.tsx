'use client';

import { useEffect, useRef, useState } from 'react';
import { formatBytes } from '@/components/admin/ui';
import { isImageMedia } from '@/lib/acervo';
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
  GripVertical,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Star,
  Crosshair,
  ImagePlus,
  Trash2,
} from 'lucide-react';
import { encodeFramingValue } from '@/lib/media/framing';
import { MediaFramingModal } from '@/components/admin/media-framing-modal';
import { MediaPlaceholder } from '@/components/admin/media-placeholder';

interface Chosen {
  id: string; // Needed for dnd-kit
  file: File;
  coverFile?: File | null;
  coverPreviewUrl?: string | null;
  caption: string;
  progress: number;
  status: 'pending' | 'uploading' | 'success' | 'error';
  fileKey?: string;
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

  const nextId = useRef(initialFiles?.length ?? 0);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function updateFile(id: string, partial: Partial<Chosen>) {
    setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, ...partial } : f)));
  }

  async function uploadFile(chosenId: string) {
    try {
      updateFile(chosenId, { status: 'uploading', progress: 0 });
      // Upload local via formulário multipart: o arquivo é enviado quando o usuário clica em "Criar item"
      updateFile(chosenId, { status: 'success', progress: 100 });
    } catch {
      updateFile(chosenId, { status: 'error', progress: 0 });
    }
  }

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
    newFiles.forEach((f) => uploadFile(f.id));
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
    files.forEach((f) => dt.items.add(f.file));
    inputRef.current.files = dt.files;
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    inputRef.current.dispatchEvent(new Event('change', { bubbles: true }));
  }, [files]);

  function remove(id: string) {
    setFiles((prev) => {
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

  return (
    <div className="flex flex-col gap-4">
      {/* Campos escondidos de enquadramento enviados junto com o form */}
      {files.map((chosen) => (
        <input
          key={`framing-${chosen.id}`}
          type="hidden"
          name="framing"
          value={encodeFramingValue(chosen.focalPoint, chosen.fitMode)}
        />
      ))}

      {/* Identificador da capa selecionada para novo arquivo (indexado) */}
      {selectedCoverIndex !== null && (
        <input type="hidden" name={coverName} value={`novo:${selectedCoverIndex}`} />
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
          Imagens, PDF, vídeo e áudio · até {Math.round(maxBytes / 1024 / 1024)} MB por arquivo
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
          <SortableContext items={files.map((f) => f.id)} strategy={verticalListSortingStrategy}>
            <ul className="flex flex-col gap-2">
              {files.map((chosen, index) => (
                <SortableFile
                  key={chosen.id}
                  id={chosen.id}
                  index={index}
                  chosen={chosen}
                  isCover={selectedCoverIndex === index}
                  onSetCover={() => setSelectedCoverIndex(index)}
                  onSetDocumentCover={(f) => handleSetDocumentCover(chosen.id, f)}
                  onRemoveDocumentCover={() => handleRemoveDocumentCover(chosen.id)}
                  onOpenFraming={() => setActiveFramingId(chosen.id)}
                  captionName={captionName}
                  onCaptionChange={(c) => setCaption(chosen.id, c)}
                  onRemove={() => remove(chosen.id)}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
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
          customCoverUrl={chosen.coverPreviewUrl}
          framing={{ focalPoint: chosen.focalPoint, fitMode: chosen.fitMode }}
        />

        <div className="min-w-0 flex-1 flex flex-col justify-center">
          <span className="truncate text-sm font-semibold text-ink">{chosen.file.name}</span>

          {/* Feedback Visual de Estado */}
          <div className="flex items-center gap-2 mt-0.5">
            {chosen.status === 'uploading' && (
              <>
                <Loader2 size={12} className="animate-spin text-ink-muted" />
                <div className="w-full h-1.5 bg-line rounded-full overflow-hidden">
                  <div
                    className="h-full bg-brand-main transition-all duration-300"
                    style={{ width: `${chosen.progress}%` }}
                  />
                </div>
                <span className="text-[10px] text-ink-muted w-8">{chosen.progress}%</span>
              </>
            )}
            {chosen.status === 'success' && (
              <>
                <CheckCircle2 size={12} className="text-success-ink" />
                <span className="text-xs text-success-ink font-medium">Pronto para envio</span>
              </>
            )}
            {chosen.status === 'error' && (
              <>
                <AlertCircle size={12} className="text-danger-ink" />
                <span className="text-xs text-danger-ink">Falha na leitura</span>
              </>
            )}
          </div>
        </div>

        <span className="shrink-0 text-xs text-ink-muted tabular-nums">
          {formatBytes(chosen.file.size)}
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
            name={captionName}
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
  customCoverUrl,
  framing,
}: {
  file: File;
  customCoverUrl?: string | null;
  framing?: { focalPoint: { x: number; y: number }; fitMode: 'cover' | 'contain' };
}) {
  const [isOpen, setIsOpen] = useState(false);
  useBodyScrollLock(isOpen);
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const isDirectImage = file.type.startsWith('image/');
  const isPdf = file.type.includes('pdf') || file.name.toLowerCase().endsWith('.pdf');

  useEffect(() => {
    if (!isDirectImage) return;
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

  const activeUrl = customCoverUrl ?? dataUrl;

  if (activeUrl) {
    return (
      <div className="relative">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="relative size-12 shrink-0 cursor-zoom-in overflow-hidden rounded-md border border-line bg-surface hover:opacity-90 transition-opacity"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={activeUrl}
            alt={file.name}
            style={{
              objectPosition: framing ? `${framing.focalPoint.x}% ${framing.focalPoint.y}%` : 'center',
              objectFit: framing?.fitMode || 'cover',
            }}
            className="size-full"
          />
        </button>

        {!isDirectImage && (
          <span className="absolute -bottom-1 -right-1 rounded bg-black/80 px-1 py-0.2 text-[8px] font-bold uppercase text-white shadow-xs">
            {isPdf ? 'PDF' : 'DOC'}
          </span>
        )}

        {isOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
            onClick={() => setIsOpen(false)}
          >
            <div
              className="relative max-h-[90vh] max-w-[90vw] overflow-hidden rounded-lg bg-raised p-2 shadow-overlay"
              onClick={(e) => e.stopPropagation()}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeUrl}
                alt={file.name}
                className="max-h-[85vh] max-w-[85vw] object-contain rounded-md"
              />
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="mt-2 block w-full text-center text-xs font-semibold text-action hover:underline"
              >
                Fechar
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="size-12 shrink-0 rounded-md overflow-hidden border border-line bg-sunken flex items-center justify-center">
      <MediaPlaceholder kind={isPdf ? 'DOCUMENTO' : 'DOCUMENTO'} label={isPdf ? 'PDF' : 'DOC'} />
    </div>
  );
}
