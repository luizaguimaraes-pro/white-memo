import 'server-only';

import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { prisma } from '@/lib/db';
import { s3Client, BUCKET_NAME } from '@/lib/storage/s3-client';
import { resolveLocalFile } from '@/lib/storage/local-media-resolver';
import { storeDocumentCover } from '@/lib/uploads';
import { logger } from '@/lib/logger';

function isPdfFile(file: {
  mimeType?: string | null;
  fileName?: string | null;
  originalName?: string | null;
  url?: string | null;
}): boolean {
  if (file.mimeType?.toLowerCase().includes('pdf')) return true;
  const clean = (file.originalName || file.fileName || file.url || '').toLowerCase().split(/[?#]/)[0];
  return clean.endsWith('.pdf');
}

async function loadStoredFileBuffer(url: string): Promise<Buffer | null> {
  const cleanUrl = url.split(/[?#]/)[0];
  const mediaPrefix = '/api/media/';
  if (!cleanUrl.startsWith(mediaPrefix)) {
    return null;
  }

  const fileKey = cleanUrl.slice(mediaPrefix.length);

  try {
    const response = await s3Client.send(
      new GetObjectCommand({ Bucket: BUCKET_NAME, Key: fileKey }),
    );
    if (response.Body) {
      const bytes = await response.Body.transformToByteArray();
      return Buffer.from(bytes);
    }
  } catch {
    // Fallback para storage local se o arquivo não estiver no S3/MinIO
  }

  const localPath = resolveLocalFile(fileKey);
  if (localPath && existsSync(localPath)) {
    return readFileSync(localPath);
  }

  return null;
}

interface NodeCanvasLike {
  getContext(type: '2d'): {
    fillStyle: string;
    fillRect(x: number, y: number, w: number, h: number): void;
  };
  toBuffer(mime: 'image/jpeg', quality?: number): Buffer;
}

function loadCreateCanvas(): ((width: number, height: number) => NodeCanvasLike) | null {
  try {
    const baseRequire = createRequire(import.meta.url);
    const pdfjsPkgPath = baseRequire.resolve('pdfjs-dist/package.json');
    const pdfjsRequire = createRequire(pdfjsPkgPath);
    const pkgName = ['@napi-rs', 'canvas'].join('/');
    const mod = pdfjsRequire(pkgName) as { createCanvas?: (w: number, h: number) => NodeCanvasLike };
    return typeof mod.createCanvas === 'function' ? mod.createCanvas : null;
  } catch {
    return null;
  }
}

/**
 * Renderiza a 1ª página de um PDF em Node.js usando pdfjs-dist + @napi-rs/canvas
 * e devolve o buffer JPEG pronto para ser salvo como capa do documento.
 */
export async function renderPdfFirstPageToJpegBuffer(pdfBuffer: Buffer): Promise<Buffer | null> {
  if (!pdfBuffer || pdfBuffer.length === 0) return null;

  const createCanvas = loadCreateCanvas();
  if (!createCanvas) return null;

  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');

  const doc = await pdfjs.getDocument({
    data: new Uint8Array(pdfBuffer),
    isEvalSupported: false,
    useSystemFonts: true,
    verbosity: 0,
  }).promise;

  try {
    const page = await doc.getPage(1);
    const unscaledViewport = page.getViewport({ scale: 1.0 });
    const maxDimension = 1024;
    const scale = Math.min(
      2,
      maxDimension / Math.max(1, unscaledViewport.width),
      maxDimension / Math.max(1, unscaledViewport.height),
    );
    const viewport = page.getViewport({ scale: Math.max(0.5, scale) });

    const width = Math.max(1, Math.floor(viewport.width));
    const height = Math.max(1, Math.floor(viewport.height));
    const canvas = createCanvas(width, height);
    const context = canvas.getContext('2d');

    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);

    await page.render({
      canvasContext: context as unknown as CanvasRenderingContext2D,
      viewport,
      canvas: canvas as unknown as HTMLCanvasElement,
    } as never).promise;

    return canvas.toBuffer('image/jpeg', 90);
  } finally {
    await doc.destroy();
  }
}

/**
 * Garante que, se o 1º arquivo (position: 0) de um item for um PDF sem capa (`thumbnailUrl`),
 * a 1ª página seja renderizada e persistida automaticamente como capa do documento.
 */
export async function ensureFirstPdfCoverForItem(
  itemId: string,
  createdAt: Date,
  skippedFileIds?: ReadonlySet<string>,
): Promise<boolean> {
  if (!prisma?.mediaFile?.findFirst) return false;

  const first = await prisma.mediaFile.findFirst({
    where: { itemId },
    orderBy: { position: 'asc' },
    select: {
      id: true,
      url: true,
      thumbnailUrl: true,
      mimeType: true,
      fileName: true,
      originalName: true,
    },
  });

  if (!first?.url || first.thumbnailUrl || skippedFileIds?.has(first.id) || !isPdfFile(first)) {
    return false;
  }

  try {
    const pdfBuffer = await loadStoredFileBuffer(first.url);
    if (!pdfBuffer) return false;

    const jpegBuffer = await renderPdfFirstPageToJpegBuffer(pdfBuffer);
    if (!jpegBuffer) return false;

    const rawBase = (first.originalName || first.fileName || 'documento')
      .replace(/\.[^/.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '-') || 'documento';
    const coverFile = new File([new Uint8Array(jpegBuffer)], `${rawBase}-capa.jpg`, {
      type: 'image/jpeg',
    });

    const { stored } = await storeDocumentCover(coverFile, first.id, 'acervos', createdAt);
    if (!stored) return false;

    const coverThumbUrl = stored.thumbnailUrl ?? stored.url;
    await prisma.mediaFile.updateMany({
      where: { id: first.id, itemId },
      data: { thumbnailUrl: coverThumbUrl },
    });

    return true;
  } catch (err) {
    logger.warn({ err, itemId, fileId: first.id }, 'Não foi possível gerar capa automática da 1ª página do PDF');
    return false;
  }
}
