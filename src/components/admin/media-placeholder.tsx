import * as React from 'react';
import { MediaType } from '@/generated/prisma';

export interface MediaPlaceholderProps {
  kind?: MediaType | 'DOCUMENTO' | 'IMAGEM' | 'LIVRO' | 'VIDEO' | 'AUDIO' | 'PDF' | string;
  className?: string;
  label?: string;
}

/**
 * Placeholder vetorial no padrão blueprint/marca do White Memo.
 * Utilizado para arquivos não-imagem (PDFs, Áudios, Vídeos) e capas provisórias.
 */
export function MediaPlaceholder({ kind = MediaType.DOCUMENTO, className = '', label }: MediaPlaceholderProps) {
  const normalizedKind = String(kind).toUpperCase();
  const isPdf = normalizedKind === 'PDF' || normalizedKind === MediaType.DOCUMENTO;
  const isVideo = normalizedKind === MediaType.VIDEO;
  const isAudio = normalizedKind === MediaType.AUDIO;
  const isBook = normalizedKind === MediaType.LIVRO;
  const isMultimidia = normalizedKind === MediaType.MULTIMIDIA;
  const gridId = React.useId();

  return (
    <div className={`relative h-full w-full overflow-hidden bg-gradient-to-b from-surface to-sunken flex items-center justify-center ${className}`}>
      {/* Grade de fundo estilo Blueprint */}
      <svg className="absolute inset-0 h-full w-full opacity-40 dark:opacity-20" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id={gridId} width="18" height="18" patternUnits="userSpaceOnUse">
            <path d="M 18 0 L 0 0 0 18" fill="none" stroke="currentColor" strokeWidth="0.75" className="text-line" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${gridId})`} />
      </svg>

      {/* Glifo Ilustrado */}
      <div className="relative z-10 flex h-full w-full items-center justify-center p-1.5 sm:p-2.5">
        {isPdf ? (
          <svg viewBox="0 0 108 128" className="h-full w-auto max-h-[78%] max-w-[80%] drop-shadow-sm transition-transform duration-200 group-hover:scale-105 shrink-0" fill="none">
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
          <svg viewBox="0 0 130 100" className="h-full w-auto max-h-[65%] max-w-[85%] drop-shadow-sm transition-transform duration-200 group-hover:scale-105 shrink-0" fill="none">
            {/* Moldura do Vídeo / Frame de Cinema no padrão do White Memo */}
            <rect x="2" y="2" width="126" height="96" rx="10" className="fill-action/10 stroke-action/40" strokeWidth="2.5" />

            {/* Trilho de Película Superior com Perfurações */}
            <line x1="2" y1="23" x2="128" y2="23" className="stroke-action/30" strokeWidth="1.5" />
            <rect x="14" y="8" width="11" height="8" rx="2.5" className="fill-action/40" />
            <rect x="37" y="8" width="11" height="8" rx="2.5" className="fill-action/40" />
            <rect x="60" y="8" width="11" height="8" rx="2.5" className="fill-action/40" />
            <rect x="83" y="8" width="11" height="8" rx="2.5" className="fill-action/40" />
            <rect x="105" y="8" width="11" height="8" rx="2.5" className="fill-action/40" />

            {/* Trilho de Película Inferior com Perfurações */}
            <line x1="2" y1="77" x2="128" y2="77" className="stroke-action/30" strokeWidth="1.5" />
            <rect x="14" y="84" width="11" height="8" rx="2.5" className="fill-action/40" />
            <rect x="37" y="84" width="11" height="8" rx="2.5" className="fill-action/40" />
            <rect x="60" y="84" width="11" height="8" rx="2.5" className="fill-action/40" />
            <rect x="83" y="84" width="11" height="8" rx="2.5" className="fill-action/40" />
            <rect x="105" y="84" width="11" height="8" rx="2.5" className="fill-action/40" />

            {/* Círculo de Foco Central */}
            <circle cx="65" cy="50" r="18" className="fill-action/20 stroke-action/30" strokeWidth="1.5" />

            {/* Botão Play com Vértices Suaves */}
            <path
              d="M59 41.5 C59 40.1 60.5 39.3 61.7 40.0 L75.7 48.5 C76.9 49.2 76.9 50.8 75.7 51.5 L61.7 60.0 C60.5 60.7 59 59.9 59 58.5 Z"
              className="fill-action/90"
            />
          </svg>
        ) : isAudio ? (
          <svg viewBox="0 0 140 100" className="h-full w-auto max-h-[55%] max-w-[85%] drop-shadow-sm transition-transform duration-200 group-hover:scale-105 shrink-0" fill="none">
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
          <svg viewBox="0 0 160 120" className="h-full w-auto max-h-[70%] max-w-[85%] drop-shadow-sm transition-transform duration-200 group-hover:scale-105 shrink-0" fill="none">
            <path d="M80 20 C60 8 36 6 16 12 L16 102 C36 96 60 98 80 110 Z" className="fill-action/15 stroke-action/40" strokeWidth="2" />
            <path d="M80 20 C100 8 124 6 144 12 L144 102 C124 96 100 98 80 110 Z" className="fill-action/25 stroke-action/40" strokeWidth="2" />
            <line x1="80" y1="20" x2="80" y2="110" className="stroke-action" strokeWidth="3" />
          </svg>
        ) : isMultimidia ? (
          <svg viewBox="0 0 140 110" className="h-full w-auto max-h-[68%] max-w-[85%] drop-shadow-sm transition-transform duration-200 group-hover:scale-105 shrink-0" fill="none">
            {/* Camada traseira: Documento */}
            <rect x="10" y="10" width="85" height="65" rx="8" className="fill-action/10 stroke-action/30" strokeWidth="2" />
            <line x1="22" y1="26" x2="65" y2="26" className="stroke-action/40" strokeWidth="2" strokeLinecap="round" />
            <line x1="22" y1="36" x2="55" y2="36" className="stroke-action/30" strokeWidth="2" strokeLinecap="round" />
            <line x1="22" y1="46" x2="70" y2="46" className="stroke-action/30" strokeWidth="2" strokeLinecap="round" />

            {/* Camada frontal: Foto/Vídeo e Player sobrepostos */}
            <rect x="42" y="32" width="88" height="68" rx="10" className="fill-action/20 stroke-action/60" strokeWidth="2.5" />
            <circle cx="64" cy="52" r="10" className="fill-action/30 stroke-action/40" strokeWidth="1.5" />
            <path d="M44 98 L72 65 L94 85 L108 72 L128 98 Z" className="fill-action/35" />
            {/* Ícone de camadas central */}
            <circle cx="106" cy="50" r="12" className="fill-action/80" />
            <path d="M102 44 L112 50 L102 56 Z" className="fill-surface" />
          </svg>
        ) : (
          <svg viewBox="0 0 130 100" className="h-full w-auto max-h-[65%] max-w-[85%] drop-shadow-sm transition-transform duration-200 group-hover:scale-105 shrink-0" fill="none">
            <rect x="2" y="2" width="126" height="96" rx="10" className="fill-action/10 stroke-action/40" strokeWidth="2.5" />
            <circle cx="96" cy="30" r="12" className="fill-action/80" />
            <path d="M2 96 L42 48 L72 80 L92 60 L128 96 Z" className="fill-action/40" />
          </svg>
        )}
      </div>

      {label && (
        <span className="absolute bottom-1 right-1 sm:bottom-1.5 sm:right-1.5 rounded-sm bg-black/75 px-1 py-0.5 text-[8px] sm:text-[9px] font-bold font-mono text-white shadow-xs backdrop-blur-xs leading-none z-20 pointer-events-none">
          {label}
        </span>
      )}
    </div>
  );
}
