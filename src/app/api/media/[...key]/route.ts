import { NextRequest, NextResponse } from 'next/server';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { s3Client, BUCKET_NAME } from '@/lib/storage/s3-client';
import { logger } from '@/lib/logger';

/**
 * Mapa de extensão → Content-Type para fallback quando o S3 não retorna ContentType.
 *
 * Organizado por categoria para legibilidade. Extensões sempre minúsculas e sem ponto.
 * Adicionar novos tipos aqui é O(1) e não exige cadeia de if/else.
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

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ key: string[] }> }
): Promise<NextResponse> {
  try {
    const { key } = await params;
    const fileKey = key.join('/');

    // 1. Criar o comando GET para o MinIO (S3)
    const rangeHeader = request.headers.get('range');
    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: fileKey,
      ...(rangeHeader ? { Range: rangeHeader } : {}),
    });

    const s3Response = await s3Client.send(command);

    if (!s3Response.Body) {
      return new NextResponse('Arquivo não encontrado no storage.', { status: 404 });
    }

    // 2. Montar headers HTTP com suporte a Cache, Streaming e Inline View
    const headers = new Headers();
    const contentType = getContentType(fileKey, s3Response.ContentType);
    if (contentType) {
      headers.set('Content-Type', contentType);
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

    // Cache imutável de alta performance para arquivos servidos
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');

    // 3. Converter o stream do AWS SDK para ReadableStream do Web API
    const stream = s3Response.Body.transformToWebStream();
    const status = rangeHeader && s3Response.ContentRange ? 206 : 200;

    return new NextResponse(stream, {
      status,
      headers,
    });
  } catch (error) {
    logger.error({ error }, 'Falha ao transmitir mídia do MinIO');
    return new NextResponse('Erro interno ao carregar a mídia.', { status: 500 });
  }
}

