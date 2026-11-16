'use client';

import { useState, useMemo } from 'react';
import { HiArrowDownTray as DownloadIcon } from 'react-icons/hi2';
import {
  BulkDownloadModal,
  filterDownloadableFiles,
  type BulkDownloadItem,
  type BulkDownloadCollection,
} from './bulk-download-modal';

export type BulkDownloadButtonProps =
  | {
      readonly mode: 'collection';
      readonly title: string;
      readonly items: readonly BulkDownloadItem[];
      readonly collectionSlug?: string;
      readonly totalItemsCount?: number;
      readonly label?: string;
      readonly className?: string;
    }
  | {
      readonly mode: 'group';
      readonly title: string;
      readonly collections: readonly BulkDownloadCollection[];
      readonly groupSlug?: string;
      readonly label?: string;
      readonly className?: string;
    };

export function BulkDownloadButton(props: BulkDownloadButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [fullItems, setFullItems] = useState<readonly BulkDownloadItem[] | null>(null);
  const [fullCollections, setFullCollections] = useState<readonly BulkDownloadCollection[] | null>(
    null,
  );
  const [hasFetchedFull, setHasFetchedFull] = useState(false);

  const activeItems = props.mode === 'collection' ? (fullItems ?? props.items) : [];
  const activeCollections = props.mode === 'group' ? (fullCollections ?? props.collections) : [];

  const hasDownloadableFiles = useMemo(() => {
    if (props.mode === 'collection') {
      return activeItems.some((item) => filterDownloadableFiles(item.files).length > 0);
    }
    return activeCollections.some((col) =>
      col.items.some((item) => filterDownloadableFiles(item.files).length > 0),
    );
  }, [props.mode, activeItems, activeCollections]);

  if (!hasDownloadableFiles) return null;

  const handleOpen = async () => {
    setIsOpen(true);
    if (hasFetchedFull) return;

    if (
      props.mode === 'collection' &&
      props.collectionSlug &&
      (props.totalItemsCount ?? 0) > props.items.length
    ) {
      setHasFetchedFull(true);
      try {
        const res = await fetch(
          `/api/acervo/bulk-download?collectionSlug=${encodeURIComponent(props.collectionSlug)}`,
        );
        if (res.ok) {
          const data = (await res.json()) as { items?: BulkDownloadItem[] };
          if (Array.isArray(data.items) && data.items.length > 0) {
            setFullItems(data.items);
          }
        }
      } catch {
        // Mantém os itens já carregados na página como fallback
      }
    } else if (props.mode === 'group' && props.groupSlug) {
      setHasFetchedFull(true);
      try {
        const res = await fetch(
          `/api/acervo/bulk-download?groupSlug=${encodeURIComponent(props.groupSlug)}`,
        );
        if (res.ok) {
          const data = (await res.json()) as { collections?: BulkDownloadCollection[] };
          if (Array.isArray(data.collections) && data.collections.length > 0) {
            setFullCollections(data.collections);
          }
        }
      } catch {
        // Mantém as coleções já carregadas na página como fallback
      }
    }
  };

  const buttonLabel =
    props.label ||
    (props.mode === 'group' ? 'Download em Massa (.zip)' : 'Baixar Mídias da Coleção (.zip)');

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className={
          props.className ||
          'inline-flex items-center gap-2 rounded-pill border border-line bg-raised px-4 py-2 text-xs sm:text-sm font-semibold text-ink shadow-2xs transition-all hover:border-action hover:bg-action hover:text-on-action'
        }
      >
        <DownloadIcon size={16} />
        <span>{buttonLabel}</span>
      </button>

      {props.mode === 'collection' ? (
        <BulkDownloadModal
          key={fullItems ? 'full-collection' : 'initial-collection'}
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
          mode="collection"
          title={props.title}
          items={activeItems}
        />
      ) : (
        <BulkDownloadModal
          key={fullCollections ? 'full-group' : 'initial-group'}
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
          mode="group"
          title={props.title}
          collections={activeCollections}
        />
      )}
    </>
  );
}
