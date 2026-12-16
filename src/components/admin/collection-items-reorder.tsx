'use client';

import { useState, useTransition, useEffect } from 'react';
import Link from 'next/link';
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
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { LuGripVertical as GripVertical } from 'react-icons/lu';
import {
  HiArrowsUpDown,
  HiOutlineChevronUp,
  HiOutlineChevronDown,
  HiOutlinePhoto,
  HiOutlineDocumentText,
  HiOutlineFilm,
  HiOutlineMusicalNote,
  HiOutlineBookOpen,
  HiOutlineSquare3Stack3D,
  HiOutlineFolder,
  HiArrowTopRightOnSquare,
  HiOutlineArrowUturnLeft,
  HiCheck,
} from 'react-icons/hi2';
import { toast } from 'sonner';
import { Card, StatusBadge } from '@/components/admin/ui';
import { MEDIA_LABEL } from '@/lib/acervo';
import { parseMediaFraming } from '@/lib/media/framing';
import type { MediaType, PublishStatus } from '@/generated/prisma';

export interface CollectionReorderItem {
  readonly id: string;
  readonly slug?: string;
  readonly title: string;
  readonly status: PublishStatus;
  readonly type?: string;
  readonly subtitle?: string | null;
  readonly coverUrl?: string | null;
}

interface CollectionItemsReorderProps {
  readonly collectionId: string;
  readonly initialItems: CollectionReorderItem[];
  readonly onSaveOrder: (orderedIds: string[]) => Promise<void>;
  readonly title?: string;
  readonly hint?: string;
  readonly emptyTitle?: string;
  readonly emptyDescription?: string;
  readonly singularLabel?: string;
  readonly pluralLabel?: string;
  readonly hiddenInputName?: string;
  readonly editHrefBase?: string;
  readonly successMessage?: string;
  readonly dndId?: string;
}

function MediaTypeFallbackIcon({ type }: { type?: string }) {
  switch (type) {
    case 'COLECAO':
      return <HiOutlineFolder className="size-5 text-ink-muted/70" />;
    case 'IMAGEM':
      return <HiOutlinePhoto className="size-5 text-ink-muted/70" />;
    case 'VIDEO':
      return <HiOutlineFilm className="size-5 text-ink-muted/70" />;
    case 'AUDIO':
      return <HiOutlineMusicalNote className="size-5 text-ink-muted/70" />;
    case 'LIVRO':
      return <HiOutlineBookOpen className="size-5 text-ink-muted/70" />;
    case 'MULTIMIDIA':
      return <HiOutlineSquare3Stack3D className="size-5 text-ink-muted/70" />;
    default:
      return <HiOutlineDocumentText className="size-5 text-ink-muted/70" />;
  }
}

function ItemCoverThumb({ item }: { item: CollectionReorderItem }) {
  const [failed, setFailed] = useState(false);
  const framing = item.coverUrl ? parseMediaFraming(item.coverUrl) : null;
  const src = framing?.cleanUrl || item.coverUrl || '';

  return (
    <div className="relative h-14 w-20 sm:h-16 sm:w-24 shrink-0 overflow-hidden rounded-lg border border-line-subtle bg-surface-2 flex items-center justify-center">
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={item.title}
          loading="lazy"
          draggable={false}
          style={framing?.style}
          onError={() => setFailed(true)}
          className="size-full object-cover select-none"
        />
      ) : (
        <MediaTypeFallbackIcon type={item.type} />
      )}
    </div>
  );
}

function ItemRowContent({
  item,
  index,
  total,
  isOverlay = false,
  editHrefBase = '/admin/itens',
  dragHandleProps,
  onMoveUp,
  onMoveDown,
}: {
  item: CollectionReorderItem;
  index: number;
  total: number;
  isOverlay?: boolean;
  editHrefBase?: string;
  dragHandleProps?: React.ButtonHTMLAttributes<HTMLButtonElement>;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
}) {
  const mediaLabel =
    item.subtitle ??
    (item.type && item.type in MEDIA_LABEL
      ? MEDIA_LABEL[item.type as MediaType]
      : null);

  return (
    <>
      <button
        type="button"
        aria-label={`Arrastar ${item.title}`}
        className="flex h-9 w-7 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink active:cursor-grabbing"
        {...dragHandleProps}
      >
        <GripVertical size={18} />
      </button>

      <span className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-surface-2 px-1.5 text-[11px] font-bold font-mono text-ink-muted border border-line-subtle">
        {index + 1}
      </span>

      <ItemCoverThumb item={item} />

      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-ink leading-snug line-clamp-2 break-words">
          {item.title}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          <StatusBadge status={item.status} />
          {mediaLabel && (
            <span className="text-[11px] font-medium text-ink-muted">
              {mediaLabel}
            </span>
          )}
        </div>
      </div>

      {!isOverlay && (
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onMoveUp}
            disabled={index === 0}
            title="Mover para cima"
            aria-label={`Mover ${item.title} para cima`}
            className="flex size-7 items-center justify-center rounded-md border border-transparent text-ink-muted transition-colors hover:border-line-subtle hover:bg-surface-2 hover:text-ink disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
          >
            <HiOutlineChevronUp className="size-4" />
          </button>
          <button
            type="button"
            onClick={onMoveDown}
            disabled={index === total - 1}
            title="Mover para baixo"
            aria-label={`Mover ${item.title} para baixo`}
            className="flex size-7 items-center justify-center rounded-md border border-transparent text-ink-muted transition-colors hover:border-line-subtle hover:bg-surface-2 hover:text-ink disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
          >
            <HiOutlineChevronDown className="size-4" />
          </button>
          <Link
            href={`${editHrefBase}/${item.id}`}
            target="_blank"
            rel="noopener noreferrer"
            title="Abrir em nova aba"
            aria-label={`Editar ${item.title}`}
            className="flex size-7 items-center justify-center rounded-md border border-transparent text-ink-muted transition-colors hover:border-line-subtle hover:bg-surface-2 hover:text-action"
          >
            <HiArrowTopRightOnSquare className="size-3.5" />
          </Link>
        </div>
      )}
    </>
  );
}

function SortableCollectionRow({
  item,
  index,
  total,
  editHrefBase,
  onMoveUp,
  onMoveDown,
}: {
  item: CollectionReorderItem;
  index: number;
  total: number;
  editHrefBase: string;
  onMoveUp: () => void;
  onMoveDown: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-3 rounded-xl border p-2.5 sm:p-3 transition-colors ${
        isDragging
          ? 'z-10 border-action/40 bg-action/5 opacity-40 shadow-sm'
          : 'border-line-subtle bg-surface-1/60 hover:border-line hover:bg-raised'
      }`}
    >
      <ItemRowContent
        item={item}
        index={index}
        total={total}
        editHrefBase={editHrefBase}
        dragHandleProps={{ ...attributes, ...listeners }}
        onMoveUp={onMoveUp}
        onMoveDown={onMoveDown}
      />
    </li>
  );
}

/**
 * Reordenação inline de itens ou coleções vinculados a uma entidade do acervo.
 * Exibe a capa de cada registro e oculta rascunhos.
 */
export function CollectionItemsReorder({
  collectionId,
  initialItems,
  onSaveOrder,
  title = 'Reordenar Itens do Acervo',
  hint = 'Arraste os itens ou use as setas para definir a ordem de exibição desta coleção no portal. Itens em rascunho não aparecem nesta lista.',
  emptyTitle = 'Nenhum item disponível para reordenação.',
  emptyDescription = 'Apenas itens que não estão em rascunho aparecem aqui para ordenação na coleção.',
  singularLabel = 'item',
  pluralLabel = 'itens',
  hiddenInputName = 'orderedItemIds',
  editHrefBase = '/admin/itens',
  successMessage = 'Ordem dos itens do acervo salva com sucesso!',
  dndId,
}: CollectionItemsReorderProps) {
  const [savedOrder, setSavedOrder] = useState<CollectionReorderItem[]>(initialItems);
  const [items, setItems] = useState<CollectionReorderItem[]>(initialItems);
  const [prevInitialItems, setPrevInitialItems] = useState<CollectionReorderItem[]>(initialItems);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (initialItems !== prevInitialItems) {
    setPrevInitialItems(initialItems);
    setSavedOrder(initialItems);
    setItems(initialItems);
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const isDirty =
    items.length === savedOrder.length &&
    items.some((item, idx) => item.id !== savedOrder[idx]?.id);

  const activeIndex = activeId ? items.findIndex((i) => i.id === activeId) : -1;
  const activeItem = activeIndex >= 0 ? items[activeIndex] : null;

  function setSmoothScrollDisabled(disabled: boolean) {
    if (typeof document === 'undefined') return;
    document.documentElement.style.scrollBehavior = disabled ? 'auto' : '';
  }

  function handleDragStart(event: DragStartEvent) {
    setSmoothScrollDisabled(true);
    setActiveId(String(event.active.id));
  }

  function handleDragEnd(event: DragEndEvent) {
    setSmoothScrollDisabled(false);
    setActiveId(null);
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setItems((prev) => {
        const oldIndex = prev.findIndex((i) => i.id === active.id);
        const newIndex = prev.findIndex((i) => i.id === over.id);
        if (oldIndex < 0 || newIndex < 0) return prev;
        return arrayMove(prev, oldIndex, newIndex);
      });
    }
  }

  function handleDragCancel() {
    setSmoothScrollDisabled(false);
    setActiveId(null);
  }

  function moveItem(fromIndex: number, toIndex: number) {
    if (toIndex < 0 || toIndex >= items.length) return;
    setItems((prev) => arrayMove(prev, fromIndex, toIndex));
  }

  function handleReset() {
    setItems(savedOrder);
  }

  function handleSave() {
    const orderedIds = items.map((i) => i.id);
    startTransition(async () => {
      try {
        await onSaveOrder(orderedIds);
        setSavedOrder(items);
        toast.success(successMessage);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Não foi possível salvar a ordem.';
        toast.error(msg);
      }
    });
  }

  return (
    <Card
      title={title}
      hint={hint}
      icon={<HiArrowsUpDown className="size-4 text-action" />}
      badge={
        <div className="flex items-center gap-2">
          {isDirty && (
            <span className="inline-flex items-center gap-1 rounded-pill bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300 border border-amber-500/25">
              Alterações não salvas
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-pill bg-action/10 px-2.5 py-0.5 text-[11px] font-semibold text-action border border-action/20">
            {items.length} {items.length === 1 ? singularLabel : pluralLabel}
          </span>
        </div>
      }
    >
      {/* Sincroniza a nova ordem com o FormData caso o curador salve pelo botão principal do formulário */}
      {isDirty &&
        items.map((item) => (
          <input key={`order-${hiddenInputName}-${item.id}`} type="hidden" name={hiddenInputName} value={item.id} />
        ))}

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line-subtle bg-surface-1/40 px-5 py-8 text-center">
          <p className="text-sm font-medium text-ink-2">
            {emptyTitle}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            {emptyDescription}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <DndContext
            id={dndId ?? `collection-items-reorder-${collectionId}`}
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onDragCancel={handleDragCancel}
          >
            <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
              <ul className="flex max-h-[560px] flex-col gap-2.5 overflow-y-auto pr-1">
                {items.map((item, index) => (
                  <SortableCollectionRow
                    key={item.id}
                    item={item}
                    index={index}
                    total={items.length}
                    editHrefBase={editHrefBase}
                    onMoveUp={() => moveItem(index, index - 1)}
                    onMoveDown={() => moveItem(index, index + 1)}
                  />
                ))}
              </ul>
            </SortableContext>

            <DragOverlay>
              {activeItem ? (
                <div className="flex items-center gap-3 rounded-xl border border-action bg-raised p-2.5 sm:p-3 shadow-xl ring-2 ring-action/20">
                  <ItemRowContent
                    item={activeItem}
                    index={activeIndex}
                    total={items.length}
                    isOverlay
                  />
                </div>
              ) : null}
            </DragOverlay>
          </DndContext>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-subtle pt-3">
            <p className="text-xs text-ink-muted">
              {isDirty
                ? 'Clique em "Salvar ordem" ou em "Salvar alterações" no rodapé para aplicar.'
                : 'A ordem atual já está sincronizada com o portal.'}
            </p>
            <div className="flex items-center gap-2 ml-auto">
              {isDirty && (
                <button
                  type="button"
                  onClick={handleReset}
                  disabled={isPending}
                  className="inline-flex items-center gap-1.5 rounded-pill border border-line px-3.5 py-1.5 text-xs font-semibold text-ink-2 transition-colors hover:bg-surface-2 disabled:opacity-50 cursor-pointer"
                >
                  <HiOutlineArrowUturnLeft className="size-3.5" />
                  <span>Desfazer</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleSave}
                disabled={isPending || !isDirty}
                className="inline-flex items-center gap-1.5 rounded-pill bg-action px-4 py-1.5 text-xs font-semibold text-on-action transition-colors hover:bg-action-hover disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                <HiCheck className="size-3.5" />
                <span>{isPending ? 'Salvando ordem...' : 'Salvar ordem'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
