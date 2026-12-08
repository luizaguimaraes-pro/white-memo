import React from 'react';
import type { MediaType } from '@/generated/prisma';
import { MEDIA_LABEL, getCompositeMediaLabel } from '@/lib/acervo';
import { cn } from '@/lib/utils';

export const MEDIA_TOKEN: Record<MediaType, string> = {
  IMAGEM: 'bg-badge-imagem text-badge-imagem-ink',
  DOCUMENTO: 'bg-badge-documento text-badge-documento-ink',
  LIVRO: 'bg-badge-livro text-badge-livro-ink',
  VIDEO: 'bg-badge-video text-badge-video-ink',
  AUDIO: 'bg-badge-audio text-badge-audio-ink',
  MULTIMIDIA: 'bg-badge-video text-badge-video-ink',
};

export interface MediaBadgeProps {
  readonly type: MediaType;
  readonly label?: string | null;
  readonly files?: ReadonlyArray<{
    readonly mimeType?: string | null;
    readonly fileName?: string | null;
    readonly url?: string | null;
  }> | null;
  readonly className?: string;
}

export function MediaBadge({ type, label, files, className }: MediaBadgeProps): React.JSX.Element {
  const displayLabel = label || (files ? getCompositeMediaLabel(type, files) : MEDIA_LABEL[type]);
  const token = MEDIA_TOKEN[type] || MEDIA_TOKEN.DOCUMENTO;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-pill px-2 py-0.5 text-[11px] font-semibold tracking-wide uppercase whitespace-nowrap shrink-0',
        token,
        className
      )}
    >
      {displayLabel}
    </span>
  );
}
