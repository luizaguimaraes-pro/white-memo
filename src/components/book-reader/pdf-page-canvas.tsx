'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import { LuLoaderCircle as Loader2 } from 'react-icons/lu';
import { logger } from '@/lib/logger';

export interface PDFPageCanvasProps {
  readonly pdfDocument: Pick<PDFDocumentProxy, 'getPage'>;
  readonly pageNumber: number;
  readonly maxWidth: number;
  readonly maxHeight: number;
  readonly zoom?: number;
  readonly pageWidth?: number;
  readonly pageHeight?: number;
  readonly placeholderUrl?: string;
  readonly onRenderSuccess?: () => void;
  readonly onRenderError?: (error: string) => void;
}

/**
 * Renderizador de página PDF de ultra-alta fidelidade.
 *
 * Renderiza o Canvas vetorial e a Camada de Texto (TextLayer) nativa de forma
 * rigorosamente sincronizada usando a mesma instância de PageViewport.
 *
 * Garante alinhamento sub-pixel perfeito para seleção de texto (OCR nativo),
 * carregamento das fontes embutidas no documento e nitidez Retina/HiDPI.
 */
export function PDFPageCanvas({
  pdfDocument,
  pageNumber,
  maxWidth,
  maxHeight,
  zoom = 1.0,
  pageWidth,
  pageHeight,
  placeholderUrl,
  onRenderSuccess,
  onRenderError,
}: PDFPageCanvasProps): React.JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textLayerRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Calcula dimensões alvo sincronicamente no frame 0 para preencher imediatamente sem "começar pequena e crescer"
  const targetDims = React.useMemo(() => {
    const pW = pageWidth || 595;
    const pH = pageHeight || 842;
    const availW = Math.max(maxWidth || pW, 160);
    const availH = Math.max(maxHeight || Math.round(availW * (pH / pW)), 180);
    const scaleW = availW / pW;
    const scaleH = availH / pH;
    const baseScale = Math.min(scaleW, scaleH);
    const effectiveScale = baseScale * zoom;
    return {
      width: Math.floor(pW * effectiveScale),
      height: Math.floor(pH * effectiveScale),
    };
  }, [pageWidth, pageHeight, maxWidth, maxHeight, zoom]);

  const [pageDims, setPageDims] = useState<{ width: number; height: number }>(targetDims);
  const [prevTargetDims, setPrevTargetDims] = useState(targetDims);
  const [isRendering, setIsRendering] = useState(true);
  const [hasRendered, setHasRendered] = useState(false);
  const hasRenderedRef = useRef(false);

  if (targetDims !== prevTargetDims) {
    setPrevTargetDims(targetDims);
    setPageDims(targetDims);
  }

  // Renderização sincronizada de Canvas + TextLayer
  useEffect(() => {
    let isCancelled = false;
    let currentRenderTask: RenderTask | null = null;
    let currentTextLayer: { cancel?: () => void } | null = null;
    const selectionAbortController = new AbortController();
    const { signal } = selectionAbortController;

    async function renderPageAndText() {
      try {
        setIsRendering(true);

        const page = await pdfDocument.getPage(pageNumber);
        if (isCancelled) return;

        const unscaledViewport = page.getViewport({ scale: 1.0 });

        // Ajuste proporcional respeitando as dimensões disponíveis no formato A4 completo
        const availW = Math.max(maxWidth || unscaledViewport.width, 160);
        const availH = Math.max(
          maxHeight || Math.round(availW * (unscaledViewport.height / unscaledViewport.width)),
          180
        );

        const scaleW = availW / unscaledViewport.width;
        const scaleH = availH / unscaledViewport.height;
        const baseScale = Math.min(scaleW, scaleH);
        const effectiveScale = baseScale * zoom;

        const viewport = page.getViewport({ scale: effectiveScale });

        const logicalWidth = Math.floor(viewport.width);
        const logicalHeight = Math.floor(viewport.height);

        setPageDims({ width: logicalWidth, height: logicalHeight });

        // Suporte a monitores Retina/HiDPI para máxima nitidez
        const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
        const renderScale = effectiveScale * dpr;
        const renderViewport = page.getViewport({ scale: renderScale });

        const canvas = canvasRef.current;
        if (!canvas || isCancelled) return;

        const targetRenderW = Math.floor(renderViewport.width);
        const targetRenderH = Math.floor(renderViewport.height);

        // Se o canvas já estiver pintado exatamente nessa resolução, evita piscar ou repintura redundante
        if (
          hasRenderedRef.current &&
          canvas.width === targetRenderW &&
          canvas.height === targetRenderH
        ) {
          setIsRendering(false);
          return;
        }

        canvas.width = targetRenderW;
        canvas.height = targetRenderH;
        canvas.style.width = `${logicalWidth}px`;
        canvas.style.height = `${logicalHeight}px`;

        const ctx = canvas.getContext('2d', { alpha: false });
        if (!ctx) throw new Error('Não foi possível obter contexto 2D do Canvas');

        // 1. Renderiza o Canvas (ativa o carregamento de fontes embutidas na página)
        currentRenderTask = page.render({
          canvasContext: ctx,
          viewport: renderViewport,
        });

        await currentRenderTask.promise;
        if (isCancelled) return;

        // 2. Renderiza a Camada de Texto OCR (TextLayer) com viewport rigorosamente idêntico
        const textLayerContainer = textLayerRef.current;
        if (textLayerContainer && !isCancelled) {
          textLayerContainer.innerHTML = '';
          textLayerContainer.style.width = `${logicalWidth}px`;
          textLayerContainer.style.height = `${logicalHeight}px`;
          textLayerContainer.style.setProperty('--scale-factor', `${effectiveScale}`);

          const textContent = await page.getTextContent();
          if (isCancelled) return;

          const PDFJS = await import('pdfjs-dist');
          if (isCancelled) return;

          const textLayer = new PDFJS.TextLayer({
            textContentSource: textContent,
            container: textLayerContainer,
            viewport,
          });

          currentTextLayer = textLayer;
          await textLayer.render();
          if (isCancelled) return;

          // 3. Sistema dinâmico anti-salto de seleção (endOfContent do PDF.js oficial)
          // Impede que o Chromium/WebKit pule linhas ou salte para parágrafos distantes ao selecionar
          const endOfContent = document.createElement('div');
          endOfContent.className = 'endOfContent';
          textLayerContainer.append(endOfContent);

          const resetEndOfContent = () => {
            textLayerContainer.append(endOfContent);
            endOfContent.style.width = '';
            endOfContent.style.height = '';
            textLayerContainer.classList.remove('selecting');
          };

          textLayerContainer.addEventListener(
            'mousedown',
            () => {
              textLayerContainer.classList.add('selecting');
            },
            { signal }
          );

          // Normaliza texto no clipboard mantendo quebras de linha e removendo nulos
          textLayerContainer.addEventListener(
            'copy',
            (event: ClipboardEvent) => {
              const selection = document.getSelection();
              if (!selection) return;
              const rawText = selection.toString();
              if (rawText) {
                const cleanText = rawText.replace(/\0/g, '').normalize('NFC');
                event.clipboardData?.setData('text/plain', cleanText);
                event.preventDefault();
              }
            },
            { signal }
          );

          let prevRange: Range | null = null;
          let isPointerDown = false;

          document.addEventListener(
            'pointerdown',
            () => {
              isPointerDown = true;
            },
            { signal }
          );

          document.addEventListener(
            'pointerup',
            () => {
              isPointerDown = false;
              resetEndOfContent();
            },
            { signal }
          );

          window.addEventListener(
            'blur',
            () => {
              isPointerDown = false;
              resetEndOfContent();
            },
            { signal }
          );

          document.addEventListener(
            'keyup',
            () => {
              if (!isPointerDown) {
                resetEndOfContent();
              }
            },
            { signal }
          );

          document.addEventListener(
            'selectionchange',
            () => {
              const selection = document.getSelection();
              if (!selection || selection.rangeCount === 0) {
                resetEndOfContent();
                return;
              }

              const range = selection.getRangeAt(0);
              if (!range.intersectsNode(textLayerContainer)) {
                resetEndOfContent();
                return;
              }

              textLayerContainer.classList.add('selecting');

              // No Firefox, o motor Gecko trata ::selection em texto transparente sem saltos
              const isFirefox = typeof navigator !== 'undefined' && navigator.userAgent.includes('Firefox');
              if (isFirefox) return;

              const modifyStart =
                prevRange !== null &&
                (range.compareBoundaryPoints(Range.END_TO_END, prevRange) === 0 ||
                  range.compareBoundaryPoints(Range.START_TO_END, prevRange) === 0);

              let anchor: Node | null = modifyStart ? range.startContainer : range.endContainer;
              if (anchor && anchor.nodeType === Node.TEXT_NODE) {
                anchor = anchor.parentNode;
              }

              if (anchor && anchor instanceof HTMLElement && textLayerContainer.contains(anchor)) {
                endOfContent.style.width = textLayerContainer.style.width;
                endOfContent.style.height = textLayerContainer.style.height;
                anchor.parentElement?.insertBefore(
                  endOfContent,
                  modifyStart ? anchor : anchor.nextSibling
                );
              }

              prevRange = range.cloneRange();
            },
            { signal }
          );
        }

        if (!isCancelled) {
          hasRenderedRef.current = true;
          setHasRendered(true);
          setIsRendering(false);
          onRenderSuccess?.();
        }
      } catch (err: unknown) {
        if (isCancelled) return;
        const isCancelledError =
          typeof err === 'object' && err !== null && 'name' in err && err.name === 'RenderingCancelledException';
        if (!isCancelledError) {
          logger.error({ error: err, pageNumber }, '[PDFPageCanvas] Erro ao renderizar página');
          setIsRendering(false);
          onRenderError?.(err instanceof Error ? err.message : 'Erro ao pintar página');
        }
      }
    }

    void renderPageAndText();

    return () => {
      isCancelled = true;
      selectionAbortController.abort();
      try {
        currentRenderTask?.cancel();
      } catch {
        // noop
      }
      try {
        currentTextLayer?.cancel?.();
      } catch {
        // noop
      }
    };
  }, [pdfDocument, pageNumber, maxWidth, maxHeight, zoom, onRenderSuccess, onRenderError]);

  return (
    <div
      ref={wrapperRef}
      className="relative flex items-center justify-center overflow-hidden rounded-xs border border-line bg-white shadow-2xl select-text max-w-full"
      style={{
        width: `${pageDims.width}px`,
        height: `${pageDims.height}px`,
        maxWidth: '100%',
      }}
    >
      {/* Imagem de preview instantânea ocupando 100% do espaço exato sem animação apenas até a 1ª pintura */}
      {placeholderUrl && !hasRendered && (
        <img
          src={placeholderUrl}
          alt=""
          className="absolute inset-0 h-full w-full object-contain pointer-events-none z-1"
          style={{
            width: `${pageDims.width}px`,
            height: `${pageDims.height}px`,
          }}
        />
      )}

      {/* Canvas com renderização gráfica vetorial contínua (nunca ocultado para eliminar piscar) */}
      <canvas
        ref={canvasRef}
        className="block pointer-events-none max-w-full h-auto"
      />

      {/* Camada de Texto nativa sincronizada com o Canvas */}
      <div
        ref={textLayerRef}
        aria-hidden="false"
        className="textLayer absolute inset-0 z-10 pointer-events-auto select-text"
      />

      {/* Indicador sutil de carregamento caso não haja placeholder */}
      {isRendering && !placeholderUrl && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/70 backdrop-blur-2xs">
          <Loader2 size={28} className="animate-spin text-action" />
        </div>
      )}

      {/* Estilos CSS oficiais e estritos do TextLayer do PDF.js com mitigação de artefatos */}
      <style>{`
        .textLayer {
          position: absolute;
          text-align: initial;
          inset: 0;
          overflow: clip;
          opacity: 1;
          line-height: 1;
          -webkit-text-size-adjust: none;
          -moz-text-size-adjust: none;
          text-size-adjust: none;
          forced-color-adjust: none;
          transform-origin: 0 0;
          caret-color: CanvasText;
          z-index: 0;
          user-select: text;
        }
        .textLayer.selecting {
          touch-action: none;
        }
        .textLayer :is(span, br) {
          color: transparent !important;
          position: absolute;
          white-space: pre;
          cursor: text;
          transform-origin: 0% 0%;
        }
        /* Elimina a barra vertical azul de artefato na margem esquerda causada por <br> absoluto */
        .textLayer br {
          width: 0 !important;
          height: 0 !important;
          font-size: 0 !important;
          line-height: 0 !important;
          pointer-events: none !important;
        }
        .textLayer > :not(.markedContent),
        .textLayer .markedContent span:not(.markedContent) {
          z-index: 1;
        }
        .textLayer span.markedContent {
          top: 0;
          height: 0;
        }
        .textLayer span[role="img"] {
          -webkit-user-select: none;
          -moz-user-select: none;
          user-select: none;
          cursor: default;
        }
        .textLayer ::selection {
          background: rgba(37, 99, 235, 0.30);
          color: transparent;
        }
        .textLayer ::-moz-selection {
          background: rgba(37, 99, 235, 0.30);
          color: transparent;
        }
        .textLayer br::selection,
        .textLayer br::-moz-selection {
          background: transparent !important;
        }
        /* Elemento guardião dinâmico anti-salto */
        .textLayer .endOfContent {
          display: block;
          position: absolute;
          inset: 100% 0 0;
          z-index: 0;
          cursor: default;
          -webkit-user-select: none;
          -moz-user-select: none;
          user-select: none;
          pointer-events: none;
        }
        .textLayer.selecting .endOfContent {
          top: 0;
          pointer-events: auto;
        }
      `}</style>
    </div>
  );
}
