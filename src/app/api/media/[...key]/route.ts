import { NextRequest, NextResponse } from 'next/server';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { s3Client, BUCKET_NAME } from '@/lib/storage/s3-client';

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

    // 2. Montar headers HTTP com suporte a Cache e Streaming
    const headers = new Headers();
    if (s3Response.ContentType) {
      headers.set('Content-Type', s3Response.ContentType);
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
