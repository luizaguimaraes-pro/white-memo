'use client';

import { useEffect, useRef, useState } from 'react';
import { formatBytes } from '@/components/admin/ui';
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
import { GripVertical, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

interface Chosen {
  id: string; // Needed for dnd-kit
  file: File;
  caption: string;
  progress: number;
  status: 'pending' | 'uploading' | 'success' | 'error';
  fileKey?: string;
}

export function FileDrop({
  name,
  accept,
  maxBytes,
  captionName,
  hasExistingFiles,
}: {
  name: string;
  accept: string;
  maxBytes: number;
  captionName?: string;
  hasExistingFiles?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<Chosen[]>([]);
  const [dragging, setDragging] = useState(false);

  const nextId = useRef(0);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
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
        });
      }
    }
    
    if (newFiles.length === 0) return;
    
    setFiles((prev) => [...prev, ...newFiles]);
    newFiles.forEach((f) => uploadFile(f.id));
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = files.findIndex((f) => f.id === active.id);
      const newIndex = files.findIndex((f) => f.id === over.id);
      setFiles((prev) => arrayMove(prev, oldIndex, newIndex));
    }
  }

  function setCaption(id: string, caption: string) {
    updateFile(id, { caption });
  }

  // Sincroniza os arquivos selecionados com o input file HTML para submissão multipart nativa
  useEffect(() => {
    if (!inputRef.current) return;
    const dt = new DataTransfer();
    files.forEach((f) => dt.items.add(f.file));
    inputRef.current.files = dt.files;
  }, [files]);

  function remove(id: string) {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  }

  return (
    <div className="flex flex-col gap-3">
      {/* 
        Injetamos chaves do S3 em inputs hidden para contornar o upload de buffers.
        O formulário pai receberá essas strings em vez de objetos File no FormData. 
      */}
      {files.filter(f => f.status === 'success' && f.fileKey).map((f) => (
        <input key={f.id} type="hidden" name={name} value={f.fileKey} />
      ))}
      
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
            className="text-link underline underline-offset-4"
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
                  chosen={chosen}
                  isCover={index === 0 && !hasExistingFiles}
                  captionName={captionName}
                  onCaptionChange={(c) => setCaption(chosen.id, c)}
                  onRemove={() => remove(chosen.id)}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}

function SortableFile({
  id,
  chosen,
  isCover,
  captionName,
  onCaptionChange,
  onRemove,
}: {
  id: string;
  chosen: Chosen;
  isCover: boolean;
  captionName?: string;
  onCaptionChange: (c: string) => void;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`flex flex-col gap-2 rounded-sm border p-3 ${
        isDragging
          ? 'z-10 border-action bg-action/5 shadow-md'
          : 'border-line-subtle bg-raised hover:border-line'
      }`}
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          className="cursor-grab touch-none text-ink-muted hover:text-ink active:cursor-grabbing"
          {...attributes}
          {...listeners}
        >
          <GripVertical size={20} />
        </button>
        <div className="relative">
          <Preview file={chosen.file} />
          {isCover && (
            <span className="absolute -bottom-2 -right-2 rounded-sm bg-brand-main px-1.5 py-0.5 text-[9px] font-bold uppercase text-white shadow-sm ring-1 ring-white">
              Capa
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1 flex flex-col justify-center">
          <span className="truncate text-sm font-medium">{chosen.file.name}</span>
          
          {/* Feedback Visual de Estado da Rede */}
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
                <span className="text-xs text-success-ink">Enviado</span>
              </>
            )}
            {chosen.status === 'error' && (
              <>
                <AlertCircle size={12} className="text-danger-ink" />
                <span className="text-xs text-danger-ink">Falha na rede</span>
              </>
            )}
          </div>
        </div>
        <span className="shrink-0 text-xs text-ink-muted tabular-nums">
          {formatBytes(chosen.file.size)}
        </span>
        <button
          type="button"
          onClick={onRemove}
          className="shrink-0 rounded-sm px-2 py-1 text-xs font-semibold text-danger-ink hover:bg-danger"
        >
          Remover
        </button>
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
            className="w-full rounded-sm border border-line bg-page px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-muted focus:border-action focus:ring-1 focus:ring-action focus:outline-none"
            style={{ borderWidth: 'var(--t-border-width)' }}
          />
        </div>
      )}
    </li>
  );
}

function Preview({ file }: { file: File }) {
  const [isOpen, setIsOpen] = useState(false);
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const isImage = file.type.startsWith('image/');

  useEffect(() => {
    if (!isImage) return;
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
  }, [file, isImage]);

  if (dataUrl) {
    return (
      <>
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          title="Clique para ampliar a imagem"
          className="group/thumb relative size-12 shrink-0 overflow-hidden rounded-sm border border-line-subtle bg-sunken focus:outline-none focus:ring-2 focus:ring-action"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={dataUrl} alt={file.name} className="h-full w-full object-cover transition-transform group-hover/thumb:scale-105" />
          <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover/thumb:opacity-100">
            <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="size-4 text-white">
              <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </button>

        {/* Modal para ver de perto (Ampliar imagem) */}
        {isOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            onClick={() => setIsOpen(false)}
          >
            <div className="relative max-h-[90vh] max-w-[90vw] overflow-hidden rounded-card bg-raised p-2 shadow-overlay" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between border-b border-line-subtle pb-2 px-3">
                <span className="truncate text-xs font-semibold text-ink">{file.name}</span>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="rounded-pill p-1 text-ink-muted hover:bg-surface-2-hover hover:text-ink"
                >
                  ✕
                </button>
              </div>
              <div className="mt-2 max-h-[80vh] overflow-auto flex justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={dataUrl} alt={file.name} className="max-h-[75vh] w-auto rounded-sm object-contain" />
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <span
      aria-hidden
      className="grid size-12 shrink-0 place-items-center rounded-sm bg-sunken text-[10px] font-bold text-ink-muted"
    >
      {(file.name.split('.').pop() ?? '?').slice(0, 4).toUpperCase()}
    </span>
  );
}
