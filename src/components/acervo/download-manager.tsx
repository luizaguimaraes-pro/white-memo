'use client';

import { useState } from 'react';
import { Download, CheckSquare, Square, Check } from 'lucide-react';
import { MediaPlaceholder } from '@/components/admin/media-placeholder';
import { isImageMedia } from '@/lib/acervo';

export interface FileItem {
  id: string;
  url: string;
  fileName: string;
  thumbnailUrl?: string | null;
  caption?: string | null;
  mimeType?: string | null;
}

function DownloadFileThumbnail({
  file,
  index,
}: {
  file: FileItem;
  index: number;
}) {
  const [imgError, setImgError] = useState(false);

  const isThumbVideo = !!(
    file.mimeType?.startsWith('video/') ||
    /\.(mp4|webm|mov|avi|mkv|m4v|mpg|mpeg|ogv)$/i.test(file.fileName || file.url || '')
  );
  const isThumbPdf = !!(
    file.mimeType?.includes('pdf') ||
    file.fileName?.toLowerCase().endsWith('.pdf') ||
    file.url?.toLowerCase().endsWith('.pdf')
  );
  const isThumbAudio = !!(
    file.mimeType?.startsWith('audio/') ||
    /\.(mp3|wav|ogg|aac|flac|m4a)$/i.test(file.fileName || file.url || '')
  );
  const isThumbImage = isImageMedia(file.mimeType, file.fileName || file.url);

  // Apenas usa file.url como imagem se for de fato uma imagem reconhecida
  const imageSrc = file.thumbnailUrl || (isThumbImage ? file.url : null);
  const showPlaceholder = !imageSrc || imgError;

  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-sm bg-sunken">
      {showPlaceholder ? (
        <MediaPlaceholder
          kind={isThumbVideo ? 'VIDEO' : isThumbPdf ? 'DOCUMENTO' : isThumbAudio ? 'AUDIO' : 'IMAGEM'}
          label={isThumbVideo ? 'VID' : isThumbPdf ? 'PDF' : isThumbAudio ? 'AUD' : undefined}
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
            <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1.5 py-0.5 text-[9px] font-bold uppercase text-white shadow-xs backdrop-blur-xs">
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

export function DownloadManager({ files, itemTitle }: DownloadManagerProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isDownloading, setIsDownloading] = useState(false);

  if (!files || files.length === 0) return null;

  // Se houver apenas 1 arquivo
  if (files.length === 1) {
    const singleFile = files[0];
    return (
      <div className="mt-8">
        <button
          type="button"
          disabled={isDownloading}
          onClick={async () => {
            setIsDownloading(true);
            await triggerDownload(singleFile.url, singleFile.fileName || `${itemTitle}-arquivo`);
            setIsDownloading(false);
          }}
          className="inline-flex items-center gap-2 rounded-pill bg-action px-5 py-2.5 text-sm font-semibold text-on-action transition-colors hover:bg-action-hover disabled:opacity-60"
        >
          <Download size={16} />
          {isDownloading ? 'Baixando…' : 'Baixar arquivo'}
        </button>
      </div>
    );
  }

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

  const downloadSelected = async () => {
    if (selectedIds.size === 0) return;
    setIsDownloading(true);
    const toDownload = files.filter((f) => selectedIds.has(f.id));
    for (const file of toDownload) {
      await triggerDownload(file.url, file.fileName || `${itemTitle}-${file.id}`);
      // Pequeno delay entre downloads para não travar o navegador
      await new Promise((resolve) => setTimeout(resolve, 300));
    }
    setIsDownloading(false);
  };

  const downloadAll = async () => {
    setIsDownloading(true);
    for (const file of files) {
      await triggerDownload(file.url, file.fileName || `${itemTitle}-${file.id}`);
      await new Promise((resolve) => setTimeout(resolve, 300));
    }
    setIsDownloading(false);
  };

  return (
    <div className="mt-8 flex flex-col gap-4 rounded-card border border-line-subtle bg-raised p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line-subtle pb-4">
        <div>
          <h3 className="text-sm font-bold text-ink">Arquivos do item ({files.length})</h3>
          <p className="text-xs text-ink-muted">
            {selectedIds.size > 0
              ? `${selectedIds.size} de ${files.length} selecionado(s)`
              : 'Selecione os arquivos que deseja baixar'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleSelectAll}
            className="inline-flex items-center gap-1.5 rounded-pill border border-line px-3 py-1.5 text-xs font-semibold text-ink-2 hover:bg-surface-2-hover"
          >
            {allSelected ? <CheckSquare size={14} /> : <Square size={14} />}
            {allSelected ? 'Desmarcar todos' : 'Selecionar todos'}
          </button>

          {hasSelection && (
            <button
              type="button"
              disabled={isDownloading}
              onClick={downloadSelected}
              className="inline-flex items-center gap-1.5 rounded-pill bg-action px-4 py-1.5 text-xs font-semibold text-on-action hover:bg-action-hover disabled:opacity-60"
            >
              <Download size={14} />
              {isDownloading ? 'Baixando…' : `Baixar selecionados (${selectedIds.size})`}
            </button>
          )}

          <button
            type="button"
            disabled={isDownloading}
            onClick={downloadAll}
            className="inline-flex items-center gap-1.5 rounded-pill border border-action text-action px-4 py-1.5 text-xs font-semibold hover:bg-action/10 disabled:opacity-60"
          >
            <Download size={14} />
            Baixar todos ({files.length})
          </button>
        </div>
      </div>

      {/* Lista / Grid de arquivos com checkbox */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {files.map((file, index) => {
          const isSelected = selectedIds.has(file.id);
          return (
            <div
              key={file.id}
              onClick={() => toggleSelectOne(file.id)}
              className={`group relative cursor-pointer overflow-hidden rounded-sm border p-2 transition-all ${
                isSelected
                  ? 'border-action bg-action/5 shadow-sm'
                  : 'border-line-subtle bg-page hover:border-line'
              }`}
            >
              {/* Checkbox badge */}
              <div
                className={`absolute top-3 left-3 z-10 flex size-5 items-center justify-center rounded-sm transition-colors ${
                  isSelected ? 'bg-action text-on-action' : 'bg-raised/90 text-ink-muted border border-line'
                }`}
              >
                {isSelected && <Check size={12} strokeWidth={3} />}
              </div>

              {/* Botão de download individual */}
              <button
                type="button"
                title="Baixar este arquivo"
                onClick={(e) => {
                  e.stopPropagation();
                  triggerDownload(file.url, file.fileName || `${itemTitle}-arquivo-${index + 1}`);
                }}
                className="absolute top-3 right-3 z-10 flex size-7 items-center justify-center rounded-pill bg-raised/90 text-ink shadow-sm opacity-80 hover:opacity-100 hover:bg-action hover:text-on-action transition-all"
              >
                <Download size={13} />
              </button>

              <DownloadFileThumbnail file={file} index={index} />

              <div className="mt-2 px-0.5">
                <p className="truncate text-xs font-semibold text-ink-2">
                  {file.caption || `Arquivo ${index + 1}`}
                </p>
                <p className="truncate text-[10px] text-ink-muted">{file.fileName}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
