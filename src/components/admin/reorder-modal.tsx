'use client';

import { useState, useTransition } from 'react';
import { createPortal } from 'react-dom';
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
import { LuGripVertical as GripVertical } from 'react-icons/lu';
import { HiXMark as X } from 'react-icons/hi2';
import { useBodyScrollLock } from '@/hooks/use-body-scroll-lock';

import { parseMediaFraming } from '@/lib/media/framing';

export interface ReorderItem {
  id: string;
  label: string;
  subtitle?: string;
  coverUrl?: string | null;
}

interface ReorderModalProps {
  title: string;
  items: ReorderItem[];
  onSave: (orderedIds: string[]) => Promise<void>;
  onClose: () => void;
}

export function ReorderModal({ title, items: initialItems, onSave, onClose }: ReorderModalProps) {
  useBodyScrollLock(true);
  const [items, setItems] = useState(initialItems);
  const [isPending, startTransition] = useTransition();

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setItems((items) => {
        const oldIndex = items.findIndex((i) => i.id === active.id);
        const newIndex = items.findIndex((i) => i.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  }

  function handleSave() {
    startTransition(async () => {
      await onSave(items.map((i) => i.id));
      onClose();
    });
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="flex max-h-[80vh] w-full max-w-lg flex-col rounded-card border border-line-subtle bg-page shadow-xl">
        <header className="flex items-center justify-between border-b border-line-subtle p-4">
          <h3 className="text-lg font-bold text-ink">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-ink-muted hover:bg-raised hover:text-ink"
          >
            <X size={20} />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-4">
          <DndContext
            id="reorder-modal-dnd"
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={items} strategy={verticalListSortingStrategy}>
              <ul className="flex flex-col gap-2">
                {items.map((item) => (
                  <SortableItem key={item.id} id={item.id} item={item} />
                ))}
              </ul>
            </SortableContext>
          </DndContext>
        </div>

        <footer className="border-t border-line-subtle p-4 flex justify-end gap-3 bg-raised rounded-b-card">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="rounded-pill px-4 py-2 text-sm font-semibold text-ink-2 transition-colors hover:bg-page disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isPending}
            className="rounded-pill bg-action px-5 py-2 text-sm font-semibold text-on-action transition-colors hover:bg-action-hover disabled:bg-action-disabled"
          >
            {isPending ? 'Salvando...' : 'Salvar ordem'}
          </button>
        </footer>
      </div>
    </div>,
    document.body
  );
}

function SortableItem({ id, item }: { id: string; item: ReorderItem }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-3 rounded-sm border p-3 ${
        isDragging
          ? 'z-10 border-action bg-action/5 shadow-md'
          : 'border-line-subtle bg-raised hover:border-line'
      }`}
    >
      <button
        type="button"
        className="cursor-grab touch-none text-ink-muted hover:text-ink active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <GripVertical size={20} />
      </button>
      {item.coverUrl && (
        <div className="h-11 w-16 shrink-0 overflow-hidden rounded-md border border-line-subtle bg-surface-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={parseMediaFraming(item.coverUrl).cleanUrl || item.coverUrl}
            alt={item.label}
            style={parseMediaFraming(item.coverUrl).style}
            className="size-full object-cover"
          />
        </div>
      )}
      <div className="flex min-w-0 flex-col">
        <span className="text-sm font-bold text-ink truncate">{item.label}</span>
        {item.subtitle && <span className="text-xs text-ink-muted truncate">{item.subtitle}</span>}
      </div>
    </li>
  );
}
