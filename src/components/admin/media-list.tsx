'use client';

import { useState, useSyncExternalStore } from 'react';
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
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import { formatBytes } from '@/components/admin/ui';
import { Checkbox as RadixCheckbox } from '@/components/ui/checkbox';

/**
 * Mídia já enviada: ordem, legenda e remoção.
 *
 * Serve tanto aos arquivos de um item quanto ao álbum de uma personalidade —
 * são a mesma tarefa sobre tabelas diferentes (`MediaFile` e
 * `PersonAlbumImage`), e o curador que aprendeu uma não precisa aprender a
 * outra.
 *
 * A ordem viaja num único campo escondido com os ids separados por vírgula, e
 * não numa posição por linha. Assim o servidor recebe a sequência inteira de
 * uma vez e regrava `position` como índice — sem números soltos que podem
 * chegar repetidos ou com buracos.
 */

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
  coverName,
  captionPlaceholder = 'Legenda (opcional)',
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
    setOrdered((prev) =>
      arrayMove(
        prev,
        prev.findIndex((m) => m.id === active.id),
        prev.findIndex((m) => m.id === over.id),
      ),
    );
  }

  if (ordered.length === 0) return null;

  return (
    <>
      <input type="hidden" name={orderName} value={ordered.map((m) => m.id).join(',')} />

      {isMounted ? (
        <DndContext id={orderName} sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={ordered.map((m) => m.id)} strategy={verticalListSortingStrategy}>
            <ul className="mb-4 flex flex-col gap-2">
              {ordered.map((media, index) => (
                <Row
                  key={media.id}
                  media={media}
                  isFirst={index === 0}
                  captionPrefix={captionPrefix}
                  removeName={removeName}
                  coverName={ordered.length > 1 ? coverName : undefined}
                  captionPlaceholder={captionPlaceholder}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      ) : (
        <ul className="mb-4 flex flex-col gap-2">
          {ordered.map((media) => (
            <li
              key={media.id}
              className="flex flex-col gap-2 rounded-sm border border-line-subtle bg-page p-3"
            >
              <div className="flex items-center gap-3">
                <span className="text-ink-muted">
                  <GripVertical size={20} />
                </span>
                <span className="text-sm font-medium text-ink truncate">{media.fileName}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Row({
  media,
  isFirst,
  captionPrefix,
  removeName,
  coverName,
  captionPlaceholder,
}: {
  media: StoredMedia;
  isFirst: boolean;
  captionPrefix: string;
  removeName: string;
  coverName?: string;
  captionPlaceholder: string;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: media.id,
  });

  const isImage = (media.mimeType ?? '').startsWith('image/');

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex flex-col gap-2 rounded-sm border p-3 ${
        isDragging ? 'z-10 border-action bg-action/5 shadow-md' : 'border-line-subtle bg-page'
      }`}
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Reordenar ${media.fileName}`}
          className="cursor-grab touch-none text-ink-muted hover:text-ink active:cursor-grabbing"
        >
          <GripVertical size={20} />
        </button>

        {isImage || media.thumbnailUrl ? (
          <MediaPreview url={media.thumbnailUrl ?? media.url} name={media.fileName} />
        ) : (
          <span
            aria-hidden
            className="grid size-12 shrink-0 place-items-center rounded-sm bg-sunken text-[10px] font-bold text-ink-muted"
          >
            {(media.fileName.split('.').pop() ?? '?').slice(0, 4).toUpperCase()}
          </span>
        )}

        <div className="min-w-0 flex-1 flex flex-col">
          <a
            href={media.url}
            target="_blank"
            rel="noreferrer"
            className="truncate text-sm font-medium text-ink hover:text-link"
          >
            {media.originalName || media.fileName}
          </a>
          <div className="flex items-center gap-2 text-[11px] text-ink-muted">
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
                className="rounded bg-sunken px-1 py-0.5 font-mono text-[10px] text-ink-muted"
                title={`SHA-256: ${media.checksum}`}
              >
                SHA: {media.checksum.slice(0, 8)}…
              </span>
            )}
          </div>
        </div>

        {coverName && (
          <label className="flex shrink-0 items-center gap-1.5 text-xs font-semibold text-ink-2">
            <input
              type="radio"
              name={coverName}
              value={media.id}
              defaultChecked={isFirst}
              className="size-3.5 accent-[var(--t-action-primary-bg)]"
            />
            Capa
          </label>
        )}

        <label className="flex shrink-0 items-center gap-2 text-xs font-semibold text-danger-ink cursor-pointer">
          <RadixCheckbox
            name={removeName}
            value={media.id}
            className="!text-danger-ink !border-danger-ink data-[state=checked]:!bg-danger-ink"
          />
          Remover
        </label>
      </div>

      {/*
        O id vai no nome do campo. É o que permite corrigir a legenda de um
        arquivo do meio da lista sem depender da ordem — e o que evita o
        desalinhamento por índice que já pôs uma legenda no arquivo errado.
      */}
      <div className="pl-8 w-full min-w-0">
        <input
          type="text"
          name={`${captionPrefix}${media.id}`}
          defaultValue={media.caption ?? ''}
          placeholder={captionPlaceholder}
          aria-label={`Legenda de ${media.fileName}`}
          className="w-full rounded-sm border border-line bg-page px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-muted focus:border-action focus:ring-1 focus:ring-action focus:outline-none"
          style={{ borderWidth: 'var(--t-border-width)' }}
        />
      </div>
    </li>
  );
}

function MediaPreview({ url, name }: { url: string; name: string }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        title="Clique para ampliar a imagem"
        className="group/thumb relative size-12 shrink-0 overflow-hidden rounded-sm border border-line-subtle bg-sunken focus:outline-none focus:ring-2 focus:ring-action"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={name} className="h-full w-full object-cover transition-transform group-hover/thumb:scale-105" />
        <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover/thumb:opacity-100">
          <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="size-4 text-white">
            <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setIsOpen(false)}
        >
          <div className="relative max-h-[90vh] max-w-[90vw] overflow-hidden rounded-card bg-raised p-2 shadow-overlay" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-line-subtle pb-2 px-3">
              <span className="truncate text-xs font-semibold text-ink">{name}</span>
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
              <img src={url} alt={name} className="max-h-[75vh] w-auto rounded-sm object-contain" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
