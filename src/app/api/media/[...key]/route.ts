import { NextRequest, NextResponse } from 'next/server';
import { GetObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
import { Readable } from 'node:stream';
import path from 'node:path';
import { existsSync, statSync, createReadStream } from 'node:fs';
import { s3Client, BUCKET_NAME } from '@/lib/storage/s3-client';
import { resolveLocalFile } from '@/lib/storage/local-media-resolver';
import { parseHttpRange } from '@/lib/storage/range-parser';
import { logger } from '@/lib/logger';

/**
 * Mapa de extensão → Content-Type para fallback quando o S3 não retorna ContentType.
 * Organizado por categoria para legibilidade. Extensões sempre minúsculas e sem ponto.
 */
const CONTENT_TYPE_BY_EXT: Record<string, string> = {
  // Documentos
  pdf:  'application/pdf',
  txt:  'text/plain; charset=utf-8',
  csv:  'text/csv; charset=utf-8',

  // Imagens
  webp: 'image/webp',
  jpg:  'image/jpeg',
  jpeg: 'image/jpeg',
  png:  'image/png',
  svg:  'image/svg+xml',
  gif:  'image/gif',
  avif: 'image/avif',
  tif:  'image/tiff',
  tiff: 'image/tiff',

  // Áudio
  mp3:  'audio/mpeg',
  wav:  'audio/wav',
  ogg:  'audio/ogg',
  m4a:  'audio/x-m4a',
  flac: 'audio/flac',
  aac:  'audio/aac',

  // Vídeo
  mp4:  'video/mp4',
  webm: 'video/webm',
  mov:  'video/quicktime',
  avi:  'video/x-msvideo',
  mkv:  'video/x-matroska',
  m4v:  'video/x-m4v',
  mpg:  'video/mpeg',
  mpeg: 'video/mpeg',
  ogv:  'video/ogg',
} as const satisfies Record<string, string>;

/** Extrai a extensão (sem ponto, lowercase) da chave do arquivo no S3. */
function extractExtension(fileKey: string): string | null {
  const match = fileKey.match(/\.([a-z0-9]+)$/i);
  return match ? match[1].toLowerCase() : null;
}

/** Resolve o Content-Type: prioriza o retornado pelo S3, depois fallback por extensão. */
function getContentType(fileKey: string, s3Type?: string): string | null {
  if (s3Type) return s3Type;
  const ext = extractExtension(fileKey);
  return ext ? (CONTENT_TYPE_BY_EXT[ext] ?? null) : null;
}

/**
 * Converte um Stream do S3/Node para um ReadableStream do Web API protegido contra
 * cancelamentos antecipados do cliente (Range requests em vídeo, seeks e abort de conexão).
 *
 * Previne o erro `TypeError: Invalid state: Controller is already closed (ERR_INVALID_STATE)`.
 */
function createSafeWebStream(
  body: unknown,
  signal?: AbortSignal
): ReadableStream<Uint8Array> {
  // Se for um Stream Readable do Node.js (comportamento padrão do AWS SDK no Node)
  if (body && typeof (body as Readable).on === 'function') {
    const nodeStream = body as Readable;
    let isClosed = false;

    const cleanup = (reason?: unknown) => {
      if (isClosed) return;
      isClosed = true;
      try {
        nodeStream.destroy(reason instanceof Error ? reason : undefined);
      } catch {
        // Ignora erro ao destruir o socket
      }
    };

    if (signal) {
      if (signal.aborted) {
        cleanup();
      } else {
        signal.addEventListener('abort', () => cleanup(), { once: true });
      }
    }

    return new ReadableStream<Uint8Array>({
      start(controller) {
        nodeStream.on('data', (chunk: unknown) => {
          if (isClosed) return;
          try {
            const data =
              chunk instanceof Uint8Array
                ? chunk
                : typeof chunk === 'string'
                ? Buffer.from(chunk)
                : new Uint8Array(chunk as ArrayBuffer);
            controller.enqueue(data);
            if (controller.desiredSize !== null && controller.desiredSize <= 0) {
              nodeStream.pause();
            }
          } catch {
            cleanup();
          }
        });

        nodeStream.on('end', () => {
          if (isClosed) return;
          isClosed = true;
          try {
            controller.close();
          } catch {
            // Controller já fechado
          }
        });

        nodeStream.on('error', (err: Error) => {
          if (isClosed) return;
          isClosed = true;
          try {
            controller.error(err);
          } catch {
            // Controller já fechado
          }
        });

        nodeStream.on('close', () => {
          if (isClosed) return;
          isClosed = true;
          try {
            controller.close();
          } catch {
            // Controller já fechado
          }
        });
      },
      pull() {
        if (!isClosed && typeof nodeStream.isPaused === 'function' && nodeStream.isPaused()) {
          nodeStream.resume();
        }
      },
      cancel(reason) {
        cleanup(reason);
      },
    });
  }

  // Fallback para objetos com transformToWebStream (mocks de teste ou runtimes Edge)
  if (
    body &&
    typeof (body as { transformToWebStream?: () => ReadableStream }).transformToWebStream ===
      'function'
  ) {
    const rawStream = (
      body as { transformToWebStream: () => ReadableStream }
    ).transformToWebStream();
    return rawStream as ReadableStream<Uint8Array>;
  }

  throw new Error('Formato de stream não suportado pelo storage.');
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ key: string[] }> }
): Promise<NextResponse> {
  let fileKey = '';
  try {
    const { key } = await params;
    fileKey = key.join('/');

    // 1. Criar o comando GET para o MinIO (S3) com repasse de Range
    const rangeHeader = request.headers.get('range');
    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: fileKey,
      ...(rangeHeader ? { Range: rangeHeader } : {}),
    });

    const s3Response = await s3Client.send(command, {
      abortSignal: request.signal,
    });

    if (!s3Response.Body) {
      return new NextResponse('Arquivo não encontrado no storage.', { status: 404 });
    }

    // 2. Montar headers HTTP com suporte a Cache, Streaming, Range Requests e Segurança
    const headers = new Headers();
    const contentType = getContentType(fileKey, s3Response.ContentType);
    if (contentType) {
      headers.set('Content-Type', contentType);
    }

    // Blindagem de segurança de borda contra MIME-sniffing e Stored XSS
    headers.set('X-Content-Type-Options', 'nosniff');
    if (contentType?.includes('image/svg+xml')) {
      headers.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
    }

    if (s3Response.ContentLength !== undefined) {
      headers.set('Content-Length', s3Response.ContentLength.toString());
    }
    if (s3Response.ContentRange) {
      headers.set('Content-Range', s3Response.ContentRange);
    }
    if (s3Response.AcceptRanges) {
      headers.set('Accept-Ranges', s3Response.AcceptRanges);
    } else {
      headers.set('Accept-Ranges', 'bytes');
    }

    if (s3Response.ETag) {
      headers.set('ETag', s3Response.ETag);
    }
    if (s3Response.LastModified) {
      headers.set('Last-Modified', s3Response.LastModified.toUTCString());
    }

    // Validação de If-None-Match para evitar retransmissões desnecessárias
    const ifNoneMatch = request.headers.get('if-none-match');
    if (ifNoneMatch && s3Response.ETag && ifNoneMatch === s3Response.ETag) {
      return new NextResponse(null, { status: 304, headers });
    }

    // Cache imutável de alta performance para arquivos servidos
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');

    // 3. Converter com segurança sem vazamento de exceções
    const stream = createSafeWebStream(s3Response.Body, request.signal);
    const status = rangeHeader && s3Response.ContentRange ? 206 : 200;

    return new NextResponse(stream, {
      status,
      headers,
    });
  } catch (error: unknown) {
    if (
      request.signal.aborted ||
      (error instanceof Error && error.name === 'AbortError')
    ) {
      return new NextResponse(null, { status: 499 });
    }

    const err = error as { name?: string; $metadata?: { httpStatusCode?: number } };
    if (err.name === 'NoSuchKey' || err.name === 'NotFound' || err.$metadata?.httpStatusCode === 404) {
      // Fallback para diretórios locais de uploads configurados
      let localPath = resolveLocalFile(fileKey);
      if (!localPath) {
        const filename = path.basename(fileKey);
        localPath = resolveLocalFile(filename);
      }

      if (localPath && existsSync(localPath)) {
        try {
          const stat = statSync(localPath);
          const contentType = getContentType(localPath) || 'application/octet-stream';
          const headers = new Headers();
          headers.set('Content-Type', contentType);
          headers.set('X-Content-Type-Options', 'nosniff');
          headers.set('Cache-Control', 'public, max-age=31536000, immutable');
          headers.set('Accept-Ranges', 'bytes');
          headers.set('X-Frame-Options', 'SAMEORIGIN');
          headers.set('Cross-Origin-Resource-Policy', 'cross-origin');

          if (contentType.includes('pdf')) {
            headers.set('Content-Disposition', 'inline');
          }

          const rangeHeader = request.headers.get('range');
          const rangeResult = parseHttpRange(rangeHeader, stat.size);

          if (rangeResult.type === 'unsatisfiable') {
            headers.set('Content-Range', `bytes */${stat.size}`);
            return new NextResponse('Faixa solicitada não satisfatória.', { status: 416, headers });
          }

          if (rangeResult.type === 'range') {
            const { start, end, chunkSize } = rangeResult.range;
            headers.set('Content-Range', `bytes ${start}-${end}/${stat.size}`);
            headers.set('Content-Length', chunkSize.toString());
            const fileStream = createReadStream(localPath, { start, end });
            const safeStream = createSafeWebStream(fileStream, request.signal);
            return new NextResponse(safeStream, { status: 206, headers });
          }

          headers.set('Content-Length', stat.size.toString());
          const fileStream = createReadStream(localPath);
          const safeStream = createSafeWebStream(fileStream, request.signal);
          return new NextResponse(safeStream, { status: 200, headers });
        } catch (readErr) {
          logger.warn({ readErr, localPath }, 'Falha ao ler fallback local de mídia');
        }
      }

      return new NextResponse('Arquivo não encontrado no storage.', { status: 404 });
    }

    if (err.name === 'InvalidRange' || err.$metadata?.httpStatusCode === 416) {
      const headers = new Headers();
      headers.set('Content-Range', 'bytes */*');
      return new NextResponse('Faixa solicitada não satisfatória.', { status: 416, headers });
    }

    logger.error({ error }, 'Falha ao transmitir mídia do MinIO');
    return new NextResponse('Erro interno ao carregar a mídia.', { status: 500 });
  }
}

export async function HEAD(
  request: NextRequest,
  { params }: { params: Promise<{ key: string[] }> }
): Promise<NextResponse> {
  let fileKey = '';
  try {
    const { key } = await params;
    fileKey = key.join('/');

    const command = new HeadObjectCommand({
      Bucket: BUCKET_NAME,
      Key: fileKey,
    });

    const s3Response = await s3Client.send(command, {
      abortSignal: request.signal,
    });

    const headers = new Headers();
    const contentType = getContentType(fileKey, s3Response.ContentType);
    if (contentType) {
      headers.set('Content-Type', contentType);
    }

    // Blindagem de segurança de borda contra MIME-sniffing e Stored XSS
    headers.set('X-Content-Type-Options', 'nosniff');
    if (contentType?.includes('image/svg+xml')) {
      headers.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
    }
    if (s3Response.ContentLength !== undefined) {
      headers.set('Content-Length', s3Response.ContentLength.toString());
    }
    if (s3Response.AcceptRanges) {
      headers.set('Accept-Ranges', s3Response.AcceptRanges);
    } else {
      headers.set('Accept-Ranges', 'bytes');
    }
    if (s3Response.ETag) {
      headers.set('ETag', s3Response.ETag);
    }
    if (s3Response.LastModified) {
      headers.set('Last-Modified', s3Response.LastModified.toUTCString());
    }

    headers.set('Cache-Control', 'public, max-age=31536000, immutable');

    return new NextResponse(null, { status: 200, headers });
  } catch (error: unknown) {
    if (
      request.signal.aborted ||
      (error instanceof Error && error.name === 'AbortError')
    ) {
      return new NextResponse(null, { status: 499 });
    }

    const err = error as { name?: string; $metadata?: { httpStatusCode?: number } };
    if (err.name === 'NoSuchKey' || err.name === 'NotFound' || err.$metadata?.httpStatusCode === 404) {
      let localPath = resolveLocalFile(fileKey);
      if (!localPath) {
        const filename = path.basename(fileKey);
        localPath = resolveLocalFile(filename);
      }

      if (localPath && existsSync(localPath)) {
        try {
          const stat = statSync(localPath);
          const contentType = getContentType(localPath) || 'application/octet-stream';
          const headers = new Headers();
          headers.set('Content-Type', contentType);
          headers.set('X-Content-Type-Options', 'nosniff');
          headers.set('Cache-Control', 'public, max-age=31536000, immutable');
          headers.set('Accept-Ranges', 'bytes');
          headers.set('X-Frame-Options', 'SAMEORIGIN');
          headers.set('Cross-Origin-Resource-Policy', 'cross-origin');
          if (contentType.includes('pdf')) {
            headers.set('Content-Disposition', 'inline');
          }
          headers.set('Content-Length', stat.size.toString());
          return new NextResponse(null, { status: 200, headers });
        } catch {
          // ignore
        }
      }
      return new NextResponse(null, { status: 404 });
    }

    return new NextResponse(null, { status: 500 });
  }
}
