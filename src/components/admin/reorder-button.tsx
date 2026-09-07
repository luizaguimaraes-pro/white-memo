'use client';

import { useState, useTransition } from 'react';
import { HiArrowsUpDown, HiArrowPath } from 'react-icons/hi2';
import { ReorderModal, ReorderItem } from './reorder-modal';

interface ReorderButtonProps {
  label: string;
  fetchItems: () => Promise<ReorderItem[]>;
  onSave: (orderedIds: string[]) => Promise<void>;
}

export function ReorderButton({ label, fetchItems, onSave }: ReorderButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [items, setItems] = useState<ReorderItem[]>([]);
  const [isPending, startTransition] = useTransition();

  const handleOpen = () => {
    startTransition(async () => {
      const fetchedItems = await fetchItems();
      setItems(fetchedItems);
      setIsOpen(true);
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        disabled={isPending}
        className="flex items-center gap-2 rounded-pill border border-line-strong bg-page px-4 py-2 text-sm font-semibold text-ink transition-all hover:-translate-y-0.5 hover:border-ink hover:shadow-sm disabled:opacity-50"
      >
        {isPending ? <HiArrowPath size={16} className="animate-spin" /> : <HiArrowsUpDown size={16} />}
        Reordenar {label}
      </button>

      {isOpen && (
        <ReorderModal
          title={`Reordenar ${label}`}
          items={items}
          onSave={onSave}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  );
}
