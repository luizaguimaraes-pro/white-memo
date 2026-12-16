'use client';

import React from 'react';
import { LuTriangleAlert as AlertTriangle, LuBookOpen as BookOpen } from 'react-icons/lu';

/** Exibida só enquanto o PDF abre (cabeçalho + 1ª página); as páginas chegam sob demanda depois. */
export function BookOpeningScreen(): React.JSX.Element {
  return (
    <div
      role="status"
      aria-live="polite"
      className="relative flex min-h-full w-full flex-col items-center justify-center gap-4 overflow-hidden bg-sunken py-12 text-ink select-none"
    >
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div
          className="rounded-full opacity-20 blur-3xl"
          style={{ width: 320, height: 320, background: 'var(--t-action-primary-bg, currentColor)' }}
        />
      </div>
      <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full bg-line-subtle/25 text-action">
        <BookOpen size={30} className="animate-pulse" />
      </div>
      <div className="relative z-10 flex flex-col items-center gap-1 text-center">
        <h2 className="text-base font-semibold tracking-tight text-ink">Abrindo edição digital</h2>
        <p className="text-xs text-ink-muted">As páginas aparecem assim que ficam prontas.</p>
      </div>
      <div className="relative z-10 h-1.5 w-48 overflow-hidden rounded-full bg-line-subtle/50">
        <div
          className="h-full w-1/3 animate-pulse rounded-full"
          style={{ background: 'var(--t-action-primary-bg, currentColor)' }}
        />
      </div>
    </div>
  );
}

interface BookErrorScreenProps {
  readonly url: string;
  readonly message: string | null;
}

export function BookErrorScreen({ url, message }: BookErrorScreenProps): React.JSX.Element {
  return (
    <div className="flex min-h-full w-full flex-col items-center justify-center gap-5 bg-sunken p-8 text-ink">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-900/20 text-red-500 ring-2 ring-red-500/30">
        <AlertTriangle size={32} />
      </div>
      <div className="text-center">
        <p className="text-base font-bold text-ink">Não foi possível carregar o documento</p>
        {message && <p className="mt-1 max-w-xs text-xs text-ink-muted">{message}</p>}
      </div>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-1 rounded-pill bg-action px-6 py-2.5 text-sm font-semibold text-on-action shadow-md transition-all hover:opacity-90 active:scale-95"
      >
        Abrir documento original
      </a>
    </div>
  );
}
