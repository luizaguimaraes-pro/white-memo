import { NextRequest, NextResponse } from 'next/server';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { s3Client, BUCKET_NAME } from '@/lib/storage/s3-client';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ key: string[] }> }
) {
  try {
    const { key } = await params;
    // A chave do objeto no S3. O [...key] captura toda a rota após /api/media/
    // Ex: /api/media/uploads/tmp/arquivo.png -> 'uploads/tmp/arquivo.png'
    const fileKey = key.join('/');

    // 1. (Opcional) Validação de Segurança
    // Dependendo do nível de sigilo, você pode validar a sessão aqui usando JWT/NextAuth.
    // Ex: const session = await getSession(); if (!session) return new NextResponse('Unauthorized', { status: 401 });

    // 2. Criar o comando GET para o S3
    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: fileKey,
    });

    // 3. Gerar a assinatura (Pre-signed URL válida por 10 minutos)
    const presignedUrl = await getSignedUrl(s3Client, command, { expiresIn: 600 });

    // 4. Redirecionar o usuário (Zero Memory Bloat)
    // O navegador fará a requisição real direto para a porta 9000 (MinIO) usando o link gerado,
    // garantindo que o servidor Next.js não tenha que baixar e repassar o arquivo em memória.
    return NextResponse.redirect(presignedUrl, 302);
  } catch (error) {
    console.error('Falha ao gerar URL de visualização:', error);
    return new NextResponse('Erro interno ao carregar a mídia.', { status: 500 });
  }
}
