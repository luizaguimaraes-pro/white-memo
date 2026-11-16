/**
 * Gerador client-side de miniatura (capa) a partir da 1ª página de um arquivo PDF.
 * Utiliza `pdfjs-dist` para renderizar a página 1 em um canvas off-screen em alta nitidez.
 */

export async function generatePdfThumbnailDataUrl(source: File | string): Promise<string> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return '';
  }

  const pdfjs = await import('pdfjs-dist');
  if (!pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = `/pdf.worker.min.mjs?v=${pdfjs.version || '4.10.38'}`;
  }

  const commonParams = {
    cMapUrl: '/cmaps/',
    cMapPacked: true,
    standardFontDataUrl: '/standard_fonts/',
    isImageDecoderSupported: false,
    verbosity: 0,
    stopAtErrors: false,
  };

  const loadingTask =
    source instanceof File
      ? pdfjs.getDocument({
          ...commonParams,
          data: await source.arrayBuffer(),
        })
      : pdfjs.getDocument({
          ...commonParams,
          url: source,
        });

  const pdf = await loadingTask.promise;

  try {
    const page = await pdf.getPage(1);
    const unscaledViewport = page.getViewport({ scale: 1.0 });
    const maxDimension = 1024;
    const scale = Math.min(
      maxDimension / Math.max(1, unscaledViewport.width),
      maxDimension / Math.max(1, unscaledViewport.height),
    );

    const devicePixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const viewport = page.getViewport({ scale: scale * devicePixelRatio });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));

    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Contexto 2D indisponível para renderizar miniatura do PDF');
    }

    // Fundo branco para PDFs com transparência
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({
      canvasContext: context,
      viewport,
      canvas,
    } as never).promise;

    return canvas.toDataURL('image/jpeg', 0.92);
  } finally {
    await pdf.destroy();
  }
}

export async function generatePdfThumbnailFile(
  source: File | string,
  baseName = 'documento',
): Promise<{ file: File; previewUrl: string } | null> {
  try {
    const dataUrl = await generatePdfThumbnailDataUrl(source);
    if (!dataUrl) return null;

    const response = await fetch(dataUrl);
    const blob = await response.blob();
    const cleanBase = baseName.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]+/g, '-') || 'documento';
    const file = new File([blob], `${cleanBase}-capa.jpg`, { type: 'image/jpeg' });

    return {
      file,
      previewUrl: dataUrl,
    };
  } catch {
    return null;
  }
}

