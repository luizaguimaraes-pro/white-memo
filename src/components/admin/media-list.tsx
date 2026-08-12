'use client';

import { useState } from 'react';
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
  mimeType?: string | null;
  sizeBytes?: number | null;
  caption: string | null;
}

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

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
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
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={media.thumbnailUrl ?? media.url}
            alt=""
            className="size-10 shrink-0 rounded-sm object-cover"
          />
        ) : (
          <span
            aria-hidden
            className="grid size-10 shrink-0 place-items-center rounded-sm bg-sunken text-[10px] font-bold text-ink-muted"
          >
            {(media.fileName.split('.').pop() ?? '?').slice(0, 4).toUpperCase()}
          </span>
        )}

        <a
          href={media.url}
          target="_blank"
          rel="noreferrer"
          className="min-w-0 flex-1 truncate text-sm hover:text-link"
        >
          {media.fileName}
        </a>

        {media.sizeBytes != null && (
          <span className="shrink-0 text-xs text-ink-muted tabular-nums">
            {formatBytes(media.sizeBytes)}
          </span>
        )}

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
      <input
        type="text"
        name={`${captionPrefix}${media.id}`}
        defaultValue={media.caption ?? ''}
        placeholder={captionPlaceholder}
        aria-label={`Legenda de ${media.fileName}`}
        className="ml-8 w-full rounded-sm border border-line bg-page px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-muted"
        style={{ borderWidth: 'var(--t-border-width)' }}
      />
    </li>
  );
}
