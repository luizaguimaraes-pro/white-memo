'use client';

import { useState, useMemo } from 'react';
import {
  HiArrowDownTray as Download,
  HiCheck as Check,
  HiCheckCircle as CheckSquare,
  HiStop as Square,
  HiSquares2X2 as GridIcon,
  HiListBullet as ListIcon,
} from 'react-icons/hi2';
import { MediaPlaceholder } from '@/components/admin/media-placeholder';
import { resolveMediaType, getMediaThumbBadge, resolvePublicFileLabel } from '@/lib/acervo';
import { MediaType } from '@/generated/prisma';
import { createZipBlob, sanitizeZipSegment, type ZipEntryInput } from '@/lib/media/zip-builder';

export interface FileItem {
  id: string;
  url: string;
  fileName: string;
  originalName?: string | null;
  thumbnailUrl?: string | null;
  caption?: string | null;
  mimeType?: string | null;
}

function DownloadFileThumbnail({
  file,
  index,
  compact = false,
}: {
  file: FileItem;
  index: number;
  compact?: boolean;
}) {
  const [imgError, setImgError] = useState(false);

  const thumbMediaType = resolveMediaType(file.mimeType, file.fileName || file.url);
  const isThumbImage = thumbMediaType === MediaType.IMAGEM;
  const isThumbVideo = thumbMediaType === MediaType.VIDEO;
  const badgeLabel = getMediaThumbBadge(file.mimeType, file.fileName || file.url);

  // Apenas usa file.url como imagem se for de fato uma imagem reconhecida
  const imageSrc = file.thumbnailUrl || (isThumbImage ? file.url : null);
  const showPlaceholder = !imageSrc || imgError;

  return (
    <div
      className={`relative w-full overflow-hidden bg-sunken rounded-md flex items-center justify-center ${
        compact ? 'h-full' : 'aspect-[16/10] sm:aspect-[4/3] max-h-36'
      }`}
    >
      {showPlaceholder ? (
        <MediaPlaceholder
          kind={thumbMediaType}
          label={badgeLabel}
          className="h-full w-full"
        />
      ) : (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageSrc}
            alt={file.caption || `Arquivo ${index + 1}`}
            onError={() => setImgError(true)}
            className="h-full w-full object-cover"
          />
          {isThumbVideo && (
            <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 py-0.5 text-[8px] font-bold uppercase text-white shadow-xs backdrop-blur-xs">
              VID
            </span>
          )}
        </>
      )}
    </div>
  );
}

interface DownloadManagerProps {
  files: FileItem[];
  itemTitle: string;
}

async function triggerDownload(url: string, fileName: string) {
  try {
    const response = await fetch(url);
    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fileName || 'arquivo';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(blobUrl);
  } catch {
    // Fallback para link direto se o fetch for bloqueado por CORS
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName || 'arquivo';
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

export function DownloadManager({ files: rawFiles, itemTitle }: DownloadManagerProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isDownloading, setIsDownloading] = useState(false);

  const files = useMemo(
    () =>
      (rawFiles || []).filter(
        (f) =>
          f.caption !== '$$custom_cover$$' &&
          f.fileName !== '$$custom_cover$$' &&
          f.originalName !== '$$custom_cover$$',
      ),
    [rawFiles],
  );

  // Alterna automaticamente para o modo lista quando há muitos arquivos (> 8)
  // ou legendas extensas, priorizando a usabilidade e compacidade.
  const [viewMode, setViewMode] = useState<'grid' | 'list'>(() => {
    const valid = (rawFiles || []).filter(
      (f) =>
        f.caption !== '$$custom_cover$$' &&
        f.fileName !== '$$custom_cover$$' &&
        f.originalName !== '$$custom_cover$$',
    );
    const hasLongCaption = valid.some((f) => (f.caption?.length ?? 0) > 60);
    return valid.length > 8 || hasLongCaption ? 'list' : 'grid';
  });

  if (!files || files.length === 0) return null;

  const allSelected = selectedIds.size === files.length;
  const hasSelection = selectedIds.size > 0;

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(files.map((f) => f.id)));
    }
  };

  const toggleSelectOne = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedIds(next);
  };

  const downloadBatch = async (toDownload: FileItem[]) => {
    if (toDownload.length === 0) return;
    setIsDownloading(true);
    try {
      if (toDownload.length === 1) {
        const single = toDownload[0];
        await triggerDownload(single.url, single.fileName || `${itemTitle}-${single.id}`);
        return;
      }

      const entries: ZipEntryInput[] = [];
      for (let i = 0; i < toDownload.length; i++) {
        const file = toDownload[i];
        try {
          const response = await fetch(file.url);
          if (response.ok) {
            const buf = await response.arrayBuffer();
            entries.push({
              name: file.originalName || file.fileName || `${itemTitle}-${i + 1}`,
              data: new Uint8Array(buf),
            });
          }
        } catch {
          // Ignora falha individual de CORS
        }
      }

      if (entries.length > 0) {
        const zipBlob = createZipBlob(entries);
        const blobUrl = URL.createObjectURL(zipBlob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = `${sanitizeZipSegment(itemTitle, 'arquivos')}.zip`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
      } else {
        for (const file of toDownload) {
          await triggerDownload(file.url, file.fileName || `${itemTitle}-${file.id}`);
          await new Promise((resolve) => setTimeout(resolve, 300));
        }
      }
    } finally {
      setIsDownloading(false);
    }
  };

  const downloadSelected = async () => {
    if (selectedIds.size === 0) return;
    await downloadBatch(files.filter((f) => selectedIds.has(f.id)));
  };

  const downloadAll = async () => {
    await downloadBatch(files);
  };

  return (
    <div className="mt-5 flex flex-col gap-3 rounded-card border border-line-subtle bg-raised/50 p-3 sm:p-4 text-ink shadow-2xs min-w-0">
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2.5 border-b border-line-subtle/80 pb-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-ink-muted">Arquivos do item</h3>
            <span className="rounded-pill bg-sunken px-1.5 py-0.5 text-[10px] font-semibold text-ink-2">
              {files.length}
            </span>
          </div>
          <p className="text-[11px] text-ink-muted">
            {selectedIds.size > 0
              ? `${selectedIds.size} de ${files.length} selecionado(s)`
              : 'Selecione para baixar em lote ou use o botão para baixar direto'}
          </p>
        </div>

        <div className="flex w-full sm:w-auto flex-wrap items-center gap-1.5">
          {/* Toggle de visualização Grade / Lista */}
          <div className="flex items-center rounded-pill border border-line bg-page p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              title="Modo Grade (Cards Médios)"
              aria-label="Modo Grade"
              className={`flex size-6 items-center justify-center rounded-pill transition-colors ${
                viewMode === 'grid'
                  ? 'bg-action text-on-action shadow-2xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <GridIcon size={13} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              title="Modo Lista Compacta"
              aria-label="Modo Lista"
              className={`flex size-6 items-center justify-center rounded-pill transition-colors ${
                viewMode === 'list'
                  ? 'bg-action text-on-action shadow-2xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <ListIcon size={13} />
            </button>
          </div>

          <button
            type="button"
            onClick={toggleSelectAll}
            className="inline-flex items-center gap-1 rounded-pill border border-line px-2.5 py-1 text-xs font-medium text-ink-2 hover:bg-surface-2-hover transition-colors"
          >
            {allSelected ? <CheckSquare size={13} /> : <Square size={13} />}
            {allSelected ? 'Desmarcar' : 'Selecionar todos'}
          </button>

          {hasSelection && (
            <button
              type="button"
              disabled={isDownloading}
              onClick={downloadSelected}
              className="inline-flex items-center gap-1 rounded-pill bg-action px-3 py-1 text-xs font-medium text-on-action hover:bg-action-hover disabled:opacity-60 transition-colors shadow-2xs"
            >
              <Download size={13} />
              {isDownloading ? 'Baixando…' : `Baixar (${selectedIds.size})`}
            </button>
          )}

          <button
            type="button"
            disabled={isDownloading}
            onClick={downloadAll}
            className="inline-flex items-center gap-1 rounded-pill border border-action text-action px-3 py-1 text-xs font-medium hover:bg-action/10 disabled:opacity-60 transition-colors"
          >
            <Download size={13} />
            Baixar todos
          </button>
        </div>
      </div>

      {/* Área com scroll interno apenas quando houver mais de uma linha de itens (> 5) */}
      <div className={files.length > 5 ? 'max-h-[460px] overflow-y-auto scrollbar-thin pr-1 sm:pr-1.5' : ''}>
        {viewMode === 'grid' ? (
          /* Modo Grade */
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
            {files.map((file, index) => {
              const isSelected = selectedIds.has(file.id);
              return (
                <div
                  key={file.id}
                  onClick={() => toggleSelectOne(file.id)}
                  className={`group relative flex flex-col justify-between cursor-pointer overflow-hidden rounded-xl border p-2 transition-all ${
                    isSelected
                      ? 'border-action bg-action/5 shadow-xs'
                      : 'border-line-subtle bg-page hover:border-line hover:shadow-xs'
                  }`}
                >
                  {/* Checkbox badge */}
                  <div
                    className={`absolute top-2.5 left-2.5 z-10 flex size-5 items-center justify-center rounded-sm transition-colors ${
                      isSelected
                        ? 'bg-action text-on-action'
                        : 'bg-raised/95 text-ink-muted border border-line shadow-xs'
                    }`}
                  >
                    {isSelected && <Check size={12} strokeWidth={2.5} />}
                  </div>

                  {/* Botão de download individual */}
                  <button
                    type="button"
                    title="Baixar este arquivo"
                    onClick={(e) => {
                      e.stopPropagation();
                      triggerDownload(file.url, file.fileName || `${itemTitle}-arquivo-${index + 1}`);
                    }}
                    className="absolute top-2.5 right-2.5 z-10 flex size-6.5 items-center justify-center rounded-pill bg-raised/95 text-ink shadow-xs opacity-90 hover:opacity-100 hover:bg-action hover:text-on-action transition-all"
                  >
                    <Download size={13} />
                  </button>

                  <DownloadFileThumbnail file={file} index={index} />

                  <div className="mt-2 px-0.5">
                    {(() => {
                      const displayLabel = resolvePublicFileLabel(file, index);
                      return (
                        <p className="truncate text-xs font-semibold text-ink" title={displayLabel}>
                          {displayLabel}
                        </p>
                      );
                    })()}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Modo Lista Mais Confortável e Legível */
          <div className="flex flex-col gap-2">
            {files.map((file, index) => {
              const isSelected = selectedIds.has(file.id);
              return (
                <div
                  key={file.id}
                  onClick={() => toggleSelectOne(file.id)}
                  className={`group flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 sm:gap-4 rounded-xl border p-2.5 sm:p-3 cursor-pointer transition-all ${
                    isSelected
                      ? 'border-action bg-action/5 shadow-xs'
                      : 'border-line-subtle bg-page hover:border-line hover:shadow-xs'
                  }`}
                >
                  <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0 flex-1">
                    {/* Checkbox */}
                    <div
                      className={`flex size-5 shrink-0 items-center justify-center rounded-sm transition-colors ${
                        isSelected
                          ? 'bg-action text-on-action'
                          : 'bg-raised text-ink-muted border border-line shadow-xs'
                      }`}
                    >
                      {isSelected && <Check size={12} strokeWidth={2.5} />}
                    </div>

                    {/* Thumbnail Maior e Mais Nítida */}
                    <div className="w-16 h-12 sm:w-20 sm:h-14 shrink-0 overflow-hidden rounded-md border border-line-subtle bg-sunken shadow-2xs">
                      <DownloadFileThumbnail file={file} index={index} compact />
                    </div>

                    {/* Textos Informativos */}
                    <div className="min-w-0">
                      {(() => {
                        const displayLabel = resolvePublicFileLabel(file, index);
                        return (
                          <p
                            className="truncate text-xs sm:text-sm font-semibold text-ink break-words"
                            title={displayLabel}
                          >
                            {displayLabel}
                          </p>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Botão de download individual com texto e ícone claros */}
                  <button
                    type="button"
                    title="Baixar este arquivo"
                    onClick={(e) => {
                      e.stopPropagation();
                      triggerDownload(file.url, file.fileName || `${itemTitle}-arquivo-${index + 1}`);
                    }}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-pill border border-line px-3.5 py-1.5 text-xs font-semibold text-ink hover:bg-action hover:text-on-action hover:border-action transition-all shadow-2xs"
                  >
                    <Download size={14} />
                    <span>Baixar</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

