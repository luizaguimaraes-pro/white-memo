import { NextRequest, NextResponse } from 'next/server';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { s3Client, BUCKET_NAME } from '@/lib/storage/s3-client';

function getContentType(fileKey: string, s3Type?: string): string | null {
  if (s3Type) return s3Type;
  const lower = fileKey.toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.avif')) return 'image/avif';
  if (lower.endsWith('.tif') || lower.endsWith('.tiff')) return 'image/tiff';
  if (lower.endsWith('.mp3')) return 'audio/mpeg';
  if (lower.endsWith('.wav')) return 'audio/wav';
  if (lower.endsWith('.ogg')) return 'audio/ogg';
  if (lower.endsWith('.mp4')) return 'video/mp4';
  if (lower.endsWith('.webm')) return 'video/webm';
  if (lower.endsWith('.txt')) return 'text/plain; charset=utf-8';
  if (lower.endsWith('.csv')) return 'text/csv; charset=utf-8';
  return null;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ key: string[] }> }
) {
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
    console.error('Falha ao transmitir mídia do MinIO:', error);
    return new NextResponse('Erro interno ao carregar a mídia.', { status: 500 });
  }
}
