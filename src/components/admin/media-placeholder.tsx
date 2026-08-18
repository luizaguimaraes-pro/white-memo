import * as React from 'react';

interface MediaPlaceholderProps {
  kind?: 'DOCUMENTO' | 'IMAGEM' | 'LIVRO' | 'VIDEO' | 'AUDIO' | 'PDF' | string;
  className?: string;
  label?: string;
}

/**
 * Placeholder vetorial no padrão blueprint/marca do White Memo.
 * Utilizado para arquivos não-imagem (PDFs, Áudios, Vídeos) e capas provisórias.
 */
export function MediaPlaceholder({ kind = 'DOCUMENTO', className = '', label }: MediaPlaceholderProps) {
  const normalizedKind = kind.toUpperCase();
  const isPdf = normalizedKind === 'PDF' || normalizedKind === 'DOCUMENTO';
  const isVideo = normalizedKind === 'VIDEO';
  const isAudio = normalizedKind === 'AUDIO';
  const isBook = normalizedKind === 'LIVRO';

  return (
    <div className={`relative h-full w-full overflow-hidden bg-gradient-to-b from-surface to-sunken flex items-center justify-center ${className}`}>
      {/* Grade de fundo estilo Blueprint */}
      <svg className="absolute inset-0 h-full w-full opacity-40 dark:opacity-20" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id={`blueprint-grid-${kind}`} width="18" height="18" patternUnits="userSpaceOnUse">
            <path d="M 18 0 L 0 0 0 18" fill="none" stroke="currentColor" strokeWidth="0.75" className="text-line" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#blueprint-grid-${kind})`} />
      </svg>

      {/* Glifo Ilustrado */}
      <div className="relative z-10 flex flex-col items-center justify-center p-4">
        {isPdf ? (
          <svg viewBox="0 0 108 128" className="h-20 w-auto drop-shadow-sm transition-transform duration-200 group-hover:scale-105" fill="none">
            {/* Folha do Documento */}
            <rect x="2" y="2" width="104" height="124" rx="10" className="fill-action/10 stroke-action/40" strokeWidth="2.5" />
            {/* Linhas de Texto Ilustradas */}
            <rect x="20" y="26" width="68" height="6" rx="3" className="fill-action/80" />
            <rect x="20" y="44" width="52" height="6" rx="3" className="fill-action/40" />
            <rect x="20" y="62" width="68" height="6" rx="3" className="fill-action/40" />
            <rect x="20" y="80" width="48" height="6" rx="3" className="fill-action/40" />
            <rect x="20" y="98" width="36" height="6" rx="3" className="fill-action/30" />
          </svg>
        ) : isVideo ? (
          <svg viewBox="0 0 112 112" className="h-20 w-auto drop-shadow-sm transition-transform duration-200 group-hover:scale-105" fill="none">
            <circle cx="56" cy="56" r="50" className="fill-action/10 stroke-action/40" strokeWidth="2.5" />
            <path d="M44 34 L78 56 L44 78 Z" className="fill-action/90" strokeLinejoin="round" />
          </svg>
        ) : isAudio ? (
          <svg viewBox="0 0 140 100" className="h-16 w-auto drop-shadow-sm transition-transform duration-200 group-hover:scale-105" fill="none">
            {[24, 45, 70, 35, 85, 95, 60, 40, 80, 50, 30].map((h, i) => (
              <rect
                key={i}
                x={12 + i * 11}
                y={50 - h / 2}
                width="6"
                height={h}
                rx="3"
                className={i >= 4 && i <= 6 ? 'fill-action/90' : 'fill-action/40'}
              />
            ))}
          </svg>
        ) : isBook ? (
          <svg viewBox="0 0 160 120" className="h-20 w-auto drop-shadow-sm transition-transform duration-200 group-hover:scale-105" fill="none">
            <path d="M80 20 C60 8 36 6 16 12 L16 102 C36 96 60 98 80 110 Z" className="fill-action/15 stroke-action/40" strokeWidth="2" />
            <path d="M80 20 C100 8 124 6 144 12 L144 102 C124 96 100 98 80 110 Z" className="fill-action/25 stroke-action/40" strokeWidth="2" />
            <line x1="80" y1="20" x2="80" y2="110" className="stroke-action" strokeWidth="3" />
          </svg>
        ) : (
          <svg viewBox="0 0 130 100" className="h-18 w-auto drop-shadow-sm transition-transform duration-200 group-hover:scale-105" fill="none">
            <rect x="2" y="2" width="126" height="96" rx="10" className="fill-action/10 stroke-action/40" strokeWidth="2.5" />
            <circle cx="96" cy="30" r="12" className="fill-action/80" />
            <path d="M2 96 L42 48 L72 80 L92 60 L128 96 Z" className="fill-action/40" />
          </svg>
        )}

        {label && (
          <span className="mt-2.5 rounded-full bg-raised/80 px-2.5 py-0.5 text-[11px] font-bold font-mono text-ink-muted border border-line-subtle shadow-2xs backdrop-blur-xs">
            {label}
          </span>
        )}
      </div>
    </div>
  );
}
