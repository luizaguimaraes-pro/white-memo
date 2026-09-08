import React from 'react';
import type { MediaType } from '@/generated/prisma';
import { MEDIA_LABEL } from '@/lib/acervo';

export const MEDIA_TOKEN: Record<MediaType, string> = {
  IMAGEM: 'bg-badge-imagem text-badge-imagem-ink',
  DOCUMENTO: 'bg-badge-documento text-badge-documento-ink',
  LIVRO: 'bg-badge-livro text-badge-livro-ink',
  VIDEO: 'bg-badge-video text-badge-video-ink',
  AUDIO: 'bg-badge-audio text-badge-audio-ink',
  MULTIMIDIA: 'bg-badge-video text-badge-video-ink',
};

export function MediaBadge({ type }: { type: MediaType }): React.JSX.Element {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-pill px-2 py-0.5 text-[11px] font-semibold tracking-wide uppercase ${MEDIA_TOKEN[type]}`}
    >
      {MEDIA_LABEL[type]}
    </span>
  );
}
