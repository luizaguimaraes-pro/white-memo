'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { AlertTriangle } from 'lucide-react';

async function getPDFJS() {
  const PDFJS = await import('pdfjs-dist');
  if (typeof window !== 'undefined' && !PDFJS.GlobalWorkerOptions.workerSrc) {
    PDFJS.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
  }
  return PDFJS;
}

export interface PDFPage {
  pageNumber: number;
  dataUrl: string;
  thumbUrl: string;
  width: number;
  height: number;
}

interface PDFToImagesProps {
  url: string;
  scale?: number;
  /** Chamado progressivamente a cada página E ao final (allDone=true) */
  onPagesReady: (pages: PDFPage[], allDone: boolean) => void;
  /** Chamado IMEDIATAMENTE quando o total de páginas é conhecido (antes do streaming) */
  onTotalPages?: (total: number) => void;
  onError?: (error: string) => void;
}

export function PDFToImages({
  url,
  onPagesReady,
  onTotalPages,
  onError,
}: PDFToImagesProps) {
  const [status, setStatus] = useState<'loading' | 'done' | 'error'>('loading');
  const [progress, setProgress] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const abortRef = useRef(false);

  const onPagesReadyRef = useRef(onPagesReady);
  const onTotalPagesRef = useRef(onTotalPages);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onPagesReadyRef.current = onPagesReady;
    onTotalPagesRef.current = onTotalPages;
    onErrorRef.current = onError;
  }, [onPagesReady, onTotalPages, onError]);

  const renderPDF = useCallback(async () => {
    setStatus('loading');
    setProgress(0);

    const pages: PDFPage[] = [];

    try {
      const PDFJS = await getPDFJS();

      // Busca os bytes do documento com fetch nativo para evitar problemas de CORS/Range do PDF.js
      let loadingTask;
      try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        const arrayBuffer = await response.arrayBuffer();

        loadingTask = PDFJS.getDocument({
          data: arrayBuffer,
          cMapUrl: `https://unpkg.com/pdfjs-dist@${PDFJS.version}/cmaps/`,
          cMapPacked: true,
          standardFontDataUrl: `https://unpkg.com/pdfjs-dist@${PDFJS.version}/standard_fonts/`,
          isImageDecoderSupported: false,
          verbosity: 0,
          stopAtErrors: false,
        });
      } catch {
        // Fallback para URL direta
        loadingTask = PDFJS.getDocument({
          url,
          cMapUrl: `https://unpkg.com/pdfjs-dist@${PDFJS.version}/cmaps/`,
          cMapPacked: true,
          standardFontDataUrl: `https://unpkg.com/pdfjs-dist@${PDFJS.version}/standard_fonts/`,
          isImageDecoderSupported: false,
          verbosity: 0,
          stopAtErrors: false,
        });
      }

      const pdf = await loadingTask.promise;
      const numPages = pdf.numPages;
      setTotalPages(numPages);
      onTotalPagesRef.current?.(numPages);

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: false })!;

      // Miniaturas geradas em background para salvar RAM do PageGrid
      const thumbCanvas = document.createElement('canvas');
      const thumbCtx = thumbCanvas.getContext('2d')!;

      for (let i = 1; i <= numPages; i++) {
        if (abortRef.current) break;

        const page = await pdf.getPage(i);
        const unscaledViewport = page.getViewport({ scale: 1.0 });
        const maxIntrinsic = Math.max(unscaledViewport.width, unscaledViewport.height);

        // 2000px oferece nitidez excelente com uso otimizado de memória
        const TARGET_DIMENSION = 2000;
        let currentScale = TARGET_DIMENSION / maxIntrinsic;
        currentScale = Math.min(currentScale, 3.0);

        const viewport = page.getViewport({ scale: currentScale });

        // Otimização: reaproveita o MESMO canvas
        canvas.width = viewport.width;
        canvas.height = viewport.height;

        await page.render({ canvasContext: ctx, viewport }).promise;

        const dataUrl = canvas.toDataURL('image/jpeg', 0.90);

        // Criando a miniatura em segundo plano para o PageGrid
        const thumbScale = 250 / viewport.width;
        thumbCanvas.width = 250;
        thumbCanvas.height = viewport.height * thumbScale;
        thumbCtx.drawImage(canvas, 0, 0, thumbCanvas.width, thumbCanvas.height);
        const thumbUrl = thumbCanvas.toDataURL('image/jpeg', 0.60);

        pages.push({
          pageNumber: i,
          dataUrl,
          thumbUrl,
          width: viewport.width,
          height: viewport.height,
        });

        thumbCanvas.width = 0;
        thumbCanvas.height = 0;

        setProgress(Math.round((i / numPages) * 100));

        // Stream a cada página — permite ao usuário começar a ler enquanto o resto carrega
        if (i < numPages) {
          onPagesReadyRef.current?.([...pages], false);
        }

        page.cleanup();

        // Relaxa a Main Thread para o Garbage Collector
        await new Promise((r) => setTimeout(r, 15));
      }

      if (!abortRef.current) {
        onPagesReadyRef.current?.(pages, true);
        setStatus('done');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao processar o documento PDF.';
      console.error('[BookReader/PDFToImages]', err);

      if (pages.length > 0) {
        onPagesReadyRef.current?.([...pages], true);
      }

      setErrorMsg(msg);
      setStatus('error');
      onErrorRef.current?.(msg);
    }
  }, [url]);

  useEffect(() => {
    abortRef.current = false;
    void Promise.resolve().then(() => {
      if (!abortRef.current) {
        renderPDF();
      }
    });
    return () => {
      abortRef.current = true;
    };
  }, [renderPDF]);

  if (status === 'error') {
    return (
      <div
        className="flex min-h-full w-full flex-col items-center justify-center gap-5 p-8"
        style={{ background: 'linear-gradient(135deg,#1a1212 0%,#2c1515 100%)' }}
      >
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-900/40 ring-2 ring-red-500/30">
          <AlertTriangle size={32} className="text-red-400" />
        </div>
        <div className="text-center">
          <p className="text-base font-bold text-white">Não foi possível carregar o documento</p>
          <p className="mt-1 max-w-xs text-xs text-red-300/70">{errorMsg}</p>
        </div>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 rounded-xl bg-action px-6 py-2.5 text-sm font-bold text-on-action shadow-lg transition hover:opacity-90 active:scale-95"
        >
          Abrir documento original
        </a>
      </div>
    );
  }

  // ── Premium Loading Screen ─────────────────────────────────────────────
  const pagesLoaded = Math.round((progress / 100) * (totalPages || 1));
  const R = 88;
  const circ = 2 * Math.PI * R;
  const dashOffset = circ - (progress / 100) * circ;
  const dotAngle = ((progress / 100) * 360 - 90) * (Math.PI / 180);

  return (
    <div
      className="relative flex min-h-full w-full flex-col items-center justify-center overflow-hidden py-12"
      style={{ background: 'linear-gradient(160deg,#12100e 0%,#1e1612 50%,#12100e 100%)' }}
    >
      {/* ── Ambient background ── */}
      <div className="pointer-events-none absolute inset-0">
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full blur-[120px]"
          style={{
            width: 480,
            height: 480,
            background: 'radial-gradient(circle, rgba(231,0,11,0.15) 0%, transparent 70%)',
          }}
        />
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23n)' opacity='0.08'/%3E%3C/svg%3E\")",
          }}
        />
      </div>

      {/* ── Main card ── */}
      <div className="relative z-10 flex flex-col items-center gap-8 px-8 py-6 text-center">
        {/* Large circular progress ring */}
        <div className="relative" style={{ width: 200, height: 200 }}>
          <svg
            width="200"
            height="200"
            viewBox="0 0 220 220"
            style={{ transform: 'rotate(-90deg)' }}
          >
            <circle
              cx="110"
              cy="110"
              r={R + 16}
              fill="none"
              stroke="rgba(255,255,255,0.03)"
              strokeWidth="1"
            />
            <circle
              cx="110"
              cy="110"
              r={R}
              fill="none"
              stroke="rgba(255,255,255,0.06)"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <circle
              cx="110"
              cy="110"
              r={R}
              fill="none"
              stroke="url(#redGrad)"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={dashOffset}
              style={{ transition: 'stroke-dashoffset 0.5s cubic-bezier(0.4,0,0.2,1)' }}
            />
            {progress > 0 && progress < 100 && (
              <circle
                cx={110 + R * Math.cos(dotAngle)}
                cy={110 + R * Math.sin(dotAngle)}
                r="5"
                fill="#E7000B"
                style={{ filter: 'drop-shadow(0 0 8px #E7000B)' }}
              />
            )}
            <defs>
              <linearGradient id="redGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#E7000B" />
                <stop offset="100%" stopColor="#ff5c3a" />
              </linearGradient>
            </defs>
          </svg>

          {/* Center content */}
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
            <div className="relative mb-1" style={{ width: 40, height: 48 }}>
              <div
                className="absolute inset-0 rounded-sm"
                style={{
                  background: 'linear-gradient(160deg,#c8a97a,#a07848)',
                  boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
                  transform: 'perspective(200px) rotateY(-6deg) translateX(3px)',
                }}
              />
              <div
                className="absolute inset-0 rounded-sm"
                style={{
                  background: '#fdfcf7',
                  boxShadow: '0 6px 24px rgba(0,0,0,0.4)',
                  animation: 'leafTurn 2s cubic-bezier(0.645,0.045,0.355,1) infinite',
                  transformOrigin: 'left center',
                }}
              >
                <div
                  style={{
                    padding: '6px 5px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 3.5,
                  }}
                >
                  {[80, 100, 55, 75, 45].map((w, i) => (
                    <div
                      key={i}
                      style={{
                        height: 2,
                        width: `${w}%`,
                        borderRadius: 1,
                        background: i === 0 ? '#E7000B' : 'rgba(0,0,0,0.1)',
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
            {/* Percentage */}
            <span
              className="tabular-nums font-black leading-none tracking-tight text-white"
              style={{ fontSize: 32, textShadow: '0 0 40px rgba(231,0,11,0.3)' }}
            >
              {progress}
              <span className="text-base font-semibold text-white/40">%</span>
            </span>
          </div>
        </div>

        {/* Text hierarchy */}
        <div className="flex flex-col items-center gap-1.5">
          <h2
            className="font-bold tracking-tight text-white"
            style={{
              fontSize: '1.25rem',
              letterSpacing: '-0.01em',
              textShadow: '0 1px 20px rgba(0,0,0,0.5)',
            }}
          >
            Preparando edição digital
          </h2>

          <p className="text-xs font-medium text-amber-200/70">
            {totalPages > 0
              ? `${pagesLoaded} de ${totalPages} ${
                  totalPages === 1 ? 'página processada' : 'páginas processadas'
                }`
              : 'Analisando documento…'}
          </p>
        </div>

        {/* Slim progress bar */}
        <div
          className="w-56 overflow-hidden rounded-full"
          style={{ height: 3, background: 'rgba(255,255,255,0.08)' }}
        >
          <div
            className="h-full rounded-full"
            style={{
              width: `${progress}%`,
              background: 'linear-gradient(90deg,#E7000B,#ff5c3a)',
              boxShadow: '0 0 10px rgba(231,0,11,0.7)',
              transition: 'width 0.5s cubic-bezier(0.4,0,0.2,1)',
            }}
          />
        </div>
      </div>

      <style>{`
        @keyframes leafTurn {
          0%   { transform: perspective(300px) rotateY(0deg); }
          35%  { transform: perspective(300px) rotateY(-150deg); }
          50%  { transform: perspective(300px) rotateY(-165deg); }
          65%  { transform: perspective(300px) rotateY(-150deg); }
          100% { transform: perspective(300px) rotateY(0deg); }
        }
      `}</style>
    </div>
  );
}
