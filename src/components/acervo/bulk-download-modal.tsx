'use client';

import { useState, useMemo } from 'react';
import {
  HiXMark as XIcon,
  HiArrowDownTray as DownloadIcon,
  HiCheckCircle as CheckSquareIcon,
  HiStop as SquareIcon,
  HiOutlinePhoto as ImageIcon,
  HiOutlineDocumentText as DocIcon,
  HiOutlineFilm as VideoIcon,
  HiOutlineMusicalNote as AudioIcon,
  HiOutlineFolder as FolderIcon,
  HiCheck as CheckIcon,
} from 'react-icons/hi2';
import { MediaType } from '@/generated/prisma';
import { resolveMediaType, getMediaThumbBadge } from '@/lib/acervo';
import { MediaPlaceholder } from '@/components/admin/media-placeholder';
import { createZipBlob, sanitizeZipSegment, type ZipEntryInput } from '@/lib/media/zip-builder';

export interface BulkDownloadFile {
  readonly id: string;
  readonly url: string;
  readonly fileName: string;
  readonly originalName?: string | null;
  readonly thumbnailUrl?: string | null;
  readonly caption?: string | null;
  readonly mimeType?: string | null;
}

export interface BulkDownloadItem {
  readonly id: string;
  readonly title: string;
  readonly type: MediaType;
  readonly coverUrl?: string | null;
  readonly files: readonly BulkDownloadFile[];
}

export interface BulkDownloadCollection {
  readonly id: string;
  readonly title: string;
  readonly coverUrl?: string | null;
  readonly items: readonly BulkDownloadItem[];
}

export type BulkFilterType = 'ALL' | 'IMAGEM' | 'DOCUMENTO' | 'VIDEO' | 'AUDIO';

export type BulkDownloadModalProps =
  | {
      readonly isOpen: boolean;
      readonly onClose: () => void;
      readonly mode: 'collection';
      readonly title: string;
      readonly items: readonly BulkDownloadItem[];
    }
  | {
      readonly isOpen: boolean;
      readonly onClose: () => void;
      readonly mode: 'group';
      readonly title: string;
      readonly collections: readonly BulkDownloadCollection[];
    };

export function filterDownloadableFiles(files: readonly BulkDownloadFile[]): BulkDownloadFile[] {
  return (files || []).filter(
    (f) =>
      Boolean(f.url) &&
      f.caption !== '$$custom_cover$$' &&
      f.fileName !== '$$custom_cover$$' &&
      f.originalName !== '$$custom_cover$$',
  );
}

function matchesMediaFilter(itemType: MediaType, filter: BulkFilterType): boolean {
  if (filter === 'ALL') return true;
  if (filter === 'DOCUMENTO') {
    return itemType === MediaType.DOCUMENTO || itemType === MediaType.LIVRO;
  }
  return itemType === filter;
}

function inferExtensionFromUrlOrMime(url: string, mimeType?: string | null, fallbackName?: string): string {
  const candidate = fallbackName || url.split('?')[0] || '';
  const match = candidate.match(/\.([a-zA-Z0-9]{2,5})$/);
  if (match) return `.${match[1].toLowerCase()}`;

  const mime = (mimeType || '').toLowerCase();
  if (mime.includes('pdf')) return '.pdf';
  if (mime.includes('png')) return '.png';
  if (mime.includes('webp')) return '.webp';
  if (mime.includes('jpeg') || mime.includes('jpg')) return '.jpg';
  if (mime.includes('mp4')) return '.mp4';
  if (mime.includes('mpeg') || mime.includes('mp3')) return '.mp3';
  return '';
}

function buildEntryFileName(file: BulkDownloadFile, fallbackTitle: string, index: number): string {
  const rawName = (file.originalName || file.fileName || '').trim();
  if (rawName && rawName.includes('.')) {
    return sanitizeZipSegment(rawName);
  }
  const ext = inferExtensionFromUrlOrMime(file.url, file.mimeType, rawName);
  const base = sanitizeZipSegment(rawName || fallbackTitle || `arquivo-${index + 1}`);
  return ext && !base.toLowerCase().endsWith(ext) ? `${base}${ext}` : base;
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}

const FILTER_OPTIONS: readonly { readonly value: BulkFilterType; readonly label: string }[] = [
  { value: 'ALL', label: 'Todos' },
  { value: 'IMAGEM', label: 'Imagens' },
  { value: 'DOCUMENTO', label: 'Documentos e Livros' },
  { value: 'VIDEO', label: 'Vídeos' },
  { value: 'AUDIO', label: 'Áudios' },
] as const;

export function BulkDownloadModal(props: BulkDownloadModalProps) {
  const { isOpen, onClose, mode, title } = props;

  // Normaliza itens (modo coleção) removendo itens sem arquivos baixáveis
  const normalizedItems = useMemo(() => {
    if (mode !== 'collection') return [];
    return props.items
      .map((item) => ({
        ...item,
        files: filterDownloadableFiles(item.files),
      }))
      .filter((item) => item.files.length > 0);
  }, [mode, props]);

  // Normaliza coleções (modo agrupamento) removendo coleções sem arquivos baixáveis
  const normalizedCollections = useMemo(() => {
    if (mode !== 'group') return [];
    return props.collections
      .map((col) => {
        const cleanItems = col.items
          .map((item) => ({
            ...item,
            files: filterDownloadableFiles(item.files),
          }))
          .filter((item) => item.files.length > 0);
        return {
          ...col,
          items: cleanItems,
        };
      })
      .filter((col) => col.items.length > 0);
  }, [mode, props]);

  const [filterType, setFilterType] = useState<BulkFilterType>('ALL');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => {
    if (mode === 'collection') {
      return new Set(normalizedItems.map((i) => i.id));
    }
    return new Set(normalizedCollections.map((c) => c.id));
  });

  const [isDownloading, setIsDownloading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filtra itens ou coleções visíveis de acordo com a pílula de tipo de mídia
  const visibleItems = useMemo(() => {
    if (mode !== 'collection') return [];
    return normalizedItems.filter((item) => matchesMediaFilter(item.type, filterType));
  }, [mode, normalizedItems, filterType]);

  const visibleCollections = useMemo(() => {
    if (mode !== 'group') return [];
    return normalizedCollections
      .map((col) => {
        const matchingItems = col.items.filter((item) => matchesMediaFilter(item.type, filterType));
        const totalFiles = matchingItems.reduce((acc, item) => acc + item.files.length, 0);
        return {
          ...col,
          matchingItems,
          totalFiles,
        };
      })
      .filter((col) => col.matchingItems.length > 0);
  }, [mode, normalizedCollections, filterType]);

  if (!isOpen) return null;

  const visibleIds =
    mode === 'collection'
      ? visibleItems.map((i) => i.id)
      : visibleCollections.map((c) => c.id);

  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedIds.has(id));

  const toggleSelectAllVisible = () => {
    const next = new Set(selectedIds);
    if (allVisibleSelected) {
      visibleIds.forEach((id) => next.delete(id));
    } else {
      visibleIds.forEach((id) => next.add(id));
    }
    setSelectedIds(next);
  };

  const toggleSelectOne = (id: string) => {
    if (isDownloading) return;
    const next = new Set(selectedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedIds(next);
  };

  // Calcula quantos arquivos reais serão empacotados
  const plannedDownloads = (() => {
    const list: Array<{ path: string; url: string }> = [];
    if (mode === 'collection') {
      const chosen = visibleItems.filter((item) => selectedIds.has(item.id));
      for (const item of chosen) {
        const itemFolder = sanitizeZipSegment(item.title, 'item');
        item.files.forEach((file, idx) => {
          const fileName = buildEntryFileName(file, item.title, idx);
          const entryPath = item.files.length > 1 ? `${itemFolder}/${fileName}` : fileName;
          list.push({ path: entryPath, url: file.url });
        });
      }
    } else {
      const chosenCols = visibleCollections.filter((col) => selectedIds.has(col.id));
      for (const col of chosenCols) {
        const colFolder = sanitizeZipSegment(col.title, 'colecao');
        for (const item of col.matchingItems) {
          const itemFolder = sanitizeZipSegment(item.title, 'item');
          item.files.forEach((file, idx) => {
            const fileName = buildEntryFileName(file, item.title, idx);
            const entryPath =
              item.files.length > 1
                ? `${colFolder}/${itemFolder}/${fileName}`
                : `${colFolder}/${fileName}`;
            list.push({ path: entryPath, url: file.url });
          });
        }
      }
    }
    return list;
  })();

  const selectedCount =
    mode === 'collection'
      ? visibleItems.filter((i) => selectedIds.has(i.id)).length
      : visibleCollections.filter((c) => selectedIds.has(c.id)).length;

  const handleDownloadZip = async () => {
    if (plannedDownloads.length === 0 || isDownloading) return;
    setIsDownloading(true);
    setProgress(0);
    setErrorMessage(null);
    setStatusMessage('Preparando arquivos para compactação...');

    try {
      const zipEntries: ZipEntryInput[] = [];
      let completed = 0;

      for (const target of plannedDownloads) {
        setStatusMessage(`Baixando arquivo ${completed + 1} de ${plannedDownloads.length}...`);
        try {
          const response = await fetch(target.url);
          if (response.ok) {
            const arrayBuffer = await response.arrayBuffer();
            zipEntries.push({
              name: target.path,
              data: new Uint8Array(arrayBuffer),
            });
          }
        } catch {
          // Continua com os demais arquivos caso algum link externo falhe
        }

        completed++;
        setProgress(Math.round((completed / plannedDownloads.length) * 100));
      }

      if (zipEntries.length === 0) {
        setErrorMessage('Não foi possível baixar os arquivos selecionados. Verifique sua conexão.');
        setIsDownloading(false);
        setStatusMessage('');
        return;
      }

      setStatusMessage('Gerando pacote .zip...');
      const zipBlob = createZipBlob(zipEntries);
      const safeTitle = sanitizeZipSegment(title, 'acervo').toLowerCase().replace(/\s+/g, '_');
      const suffix = mode === 'group' ? 'agrupamento' : 'colecao';
      triggerBlobDownload(zipBlob, `${safeTitle}_${suffix}.zip`);

      setStatusMessage('Download concluído!');
      setTimeout(() => {
        setIsDownloading(false);
        setProgress(0);
        setStatusMessage('');
        onClose();
      }, 900);
    } catch {
      setErrorMessage('Ocorreu um erro ao gerar o arquivo .zip.');
      setIsDownloading(false);
      setStatusMessage('');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-download-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2 sm:p-4 backdrop-blur-xs"
      onClick={() => {
        if (!isDownloading) onClose();
      }}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-line bg-page text-ink shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho */}
        <div className="flex items-center justify-between gap-2 border-b border-line-subtle bg-raised px-4 py-3 sm:px-6 sm:py-4">
          <div className="min-w-0 pr-2 sm:pr-4">
            <h2 id="bulk-download-modal-title" className="text-base sm:text-xl font-bold text-ink truncate">
              {mode === 'group' ? 'Download do Agrupamento' : 'Download da Coleção'}
            </h2>
            <p className="truncate text-xs sm:text-sm text-ink-muted mt-0.5">
              {mode === 'group' ? 'Agrupamento' : 'Coleção'}:{' '}
              <span className="font-semibold text-ink">{title}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isDownloading}
            aria-label="Fechar modal de download em massa"
            className="flex size-9 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-sunken hover:text-ink disabled:opacity-50"
          >
            <XIcon size={22} />
          </button>
        </div>

        {/* Barra de Filtros e Seleção */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2.5 sm:gap-3 border-b border-line-subtle bg-sunken/40 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            {FILTER_OPTIONS.map((opt) => {
              const active = filterType === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={isDownloading}
                  onClick={() => setFilterType(opt.value)}
                  className={`rounded-pill px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-action text-on-action shadow-2xs'
                      : 'border border-line bg-raised text-ink-muted hover:text-ink'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={isDownloading || visibleIds.length === 0}
            onClick={toggleSelectAllVisible}
            className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-pill border border-line bg-raised px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-surface-2-hover disabled:opacity-50 shrink-0"
          >
            {allVisibleSelected ? (
              <CheckSquareIcon size={15} className="text-action" />
            ) : (
              <SquareIcon size={15} className="text-ink-muted" />
            )}
            {allVisibleSelected ? 'Desmarcar visíveis' : 'Selecionar visíveis'}
          </button>
        </div>

        {/* Corpo com grade de seleção */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {errorMessage && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              {errorMessage}
            </div>
          )}

          {mode === 'collection' ? (
            visibleItems.length === 0 ? (
              <div className="py-12 text-center text-sm text-ink-muted">
                Nenhum item encontrado para o filtro de mídia selecionado.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                {visibleItems.map((item) => {
                  const isSelected = selectedIds.has(item.id);
                  const leadFile = item.files[0];
                  const thumbType = resolveMediaType(leadFile?.mimeType, leadFile?.fileName || leadFile?.url);
                  const badge = getMediaThumbBadge(leadFile?.mimeType, leadFile?.fileName || leadFile?.url);
                  const thumbUrl =
                    item.coverUrl ||
                    leadFile?.thumbnailUrl ||
                    (thumbType === MediaType.IMAGEM ? leadFile?.url : null);

                  return (
                    <div
                      key={item.id}
                      onClick={() => toggleSelectOne(item.id)}
                      className={`group relative flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-all ${
                        isSelected
                          ? 'border-action bg-action/5 shadow-xs'
                          : 'border-line-subtle bg-raised hover:border-line'
                      }`}
                    >
                      <div className="relative size-14 shrink-0 overflow-hidden rounded-lg border border-line-subtle bg-sunken">
                        {thumbUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={thumbUrl}
                            alt=""
                            className="size-full object-cover"
                          />
                        ) : (
                          <MediaPlaceholder kind={item.type} label={badge} className="size-full" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs sm:text-sm font-semibold text-ink" title={item.title}>
                          {item.title}
                        </p>
                        <div className="mt-1 flex items-center gap-2 text-[11px] text-ink-muted">
                          <span className="inline-flex items-center gap-1 font-medium uppercase">
                            {item.type === MediaType.IMAGEM && <ImageIcon size={12} />}
                            {(item.type === MediaType.DOCUMENTO || item.type === MediaType.LIVRO) && (
                              <DocIcon size={12} />
                            )}
                            {item.type === MediaType.VIDEO && <VideoIcon size={12} />}
                            {item.type === MediaType.AUDIO && <AudioIcon size={12} />}
                            {badge}
                          </span>
                          <span>•</span>
                          <span>
                            {item.files.length} {item.files.length === 1 ? 'arquivo' : 'arquivos'}
                          </span>
                        </div>
                      </div>

                      <div
                        className={`flex size-5 shrink-0 items-center justify-center rounded-sm transition-colors ${
                          isSelected
                            ? 'bg-action text-on-action'
                            : 'border border-line bg-page text-transparent'
                        }`}
                      >
                        <CheckIcon size={12} strokeWidth={2.5} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : visibleCollections.length === 0 ? (
            <div className="py-12 text-center text-sm text-ink-muted">
              Nenhuma coleção com arquivos disponíveis para o filtro selecionado.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {visibleCollections.map((col) => {
                const isSelected = selectedIds.has(col.id);
                const leadItem = col.matchingItems[0];
                const leadFile = leadItem?.files[0];
                const thumbUrl =
                  col.coverUrl ||
                  leadItem?.coverUrl ||
                  leadFile?.thumbnailUrl ||
                  (leadFile && resolveMediaType(leadFile.mimeType, leadFile.url) === MediaType.IMAGEM
                    ? leadFile.url
                    : null);

                return (
                  <div
                    key={col.id}
                    onClick={() => toggleSelectOne(col.id)}
                    className={`group relative flex cursor-pointer items-center gap-3.5 rounded-xl border p-3.5 transition-all ${
                      isSelected
                        ? 'border-action bg-action/5 shadow-xs'
                        : 'border-line-subtle bg-raised hover:border-line'
                    }`}
                  >
                    <div className="relative size-14 shrink-0 overflow-hidden rounded-lg border border-line-subtle bg-sunken flex items-center justify-center">
                      {thumbUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={thumbUrl} alt="" className="size-full object-cover" />
                      ) : (
                        <FolderIcon size={24} className="text-ink-muted" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink" title={col.title}>
                        {col.title}
                      </p>
                      <p className="mt-1 text-xs text-ink-muted">
                        {col.matchingItems.length}{' '}
                        {col.matchingItems.length === 1 ? 'item' : 'itens'} • {col.totalFiles}{' '}
                        {col.totalFiles === 1 ? 'arquivo' : 'arquivos'}
                      </p>
                    </div>

                    <div
                      className={`flex size-5 shrink-0 items-center justify-center rounded-sm transition-colors ${
                        isSelected
                          ? 'bg-action text-on-action'
                          : 'border border-line bg-page text-transparent'
                      }`}
                    >
                      <CheckIcon size={12} strokeWidth={2.5} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Rodapé com barra de progresso e botão de ação */}
        <div className="border-t border-line-subtle bg-raised px-4 py-3 sm:px-6 sm:py-4">
          {isDownloading ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-ink">
                <span>{statusMessage}</span>
                <span>{progress}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-sunken">
                <div
                  className="h-full bg-action transition-all duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3">
              <div className="text-xs sm:text-sm text-ink-muted">
                <strong className="font-bold text-ink">{selectedCount}</strong>{' '}
                {mode === 'group'
                  ? selectedCount === 1
                    ? 'coleção selecionada'
                    : 'coleções selecionadas'
                  : selectedCount === 1
                    ? 'item selecionado'
                    : 'itens selecionados'}{' '}
                ({plannedDownloads.length}{' '}
                {plannedDownloads.length === 1 ? 'arquivo' : 'arquivos'})
              </div>

              <div className="flex w-full sm:w-auto flex-wrap items-center justify-end gap-2 sm:gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 sm:flex-initial rounded-pill border border-line bg-page px-4 py-2 text-xs sm:text-sm font-semibold text-ink text-center transition-colors hover:bg-surface-2-hover whitespace-nowrap"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={plannedDownloads.length === 0}
                  onClick={handleDownloadZip}
                  className="inline-flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-pill bg-action px-4 sm:px-5 py-2 text-xs sm:text-sm font-semibold text-on-action shadow-sm transition-colors hover:bg-action-hover disabled:opacity-50 whitespace-nowrap"
                >
                  <DownloadIcon size={16} />
                  Baixar Selecionados (.zip)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

