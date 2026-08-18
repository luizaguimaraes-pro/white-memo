'use server';

import { z } from 'zod';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { s3Client, BUCKET_NAME } from '@/lib/storage/s3-client';
import { generateStorageId } from '@/lib/storage/path-builder';
// Assumindo que você possui uma função de verificação de sessão admin em @/lib/auth
// import { requireAdmin } from '@/lib/auth';

const FIVE_GB_IN_BYTES = 5 * 1024 * 1024 * 1024;

const UploadRequestSchema = z.object({
  fileName: z.string().min(1, 'Nome de arquivo obrigatório.'),
  fileType: z.string().min(1, 'Tipo MIME obrigatório.'),
  fileSize: z.number().max(FIVE_GB_IN_BYTES, 'O arquivo excede o limite de 5GB permitido pela cota.'),
});

export type UploadRequestInput = z.infer<typeof UploadRequestSchema>;

export async function generateUploadUrl(payload: UploadRequestInput) {
  // 1. Verificação de Segurança de Borda (Auth)
  // Em produção: await requireAdmin(); // Garante que a rota Server Action foi acionada por um Admin autenticado.

  // 2. Validação Estrita do Payload
  const parsed = UploadRequestSchema.safeParse(payload);
  if (!parsed.success) {
    throw new Error(`Validação falhou: ${parsed.error.message}`);
  }

  const { fileName, fileType, fileSize } = parsed.data;

  // 3. Geração de Chave (Key) anti-colisão
  // Utiliza o diretório /tmp/ para que uma rotina do Control Plane possa limpar uploads abandonados (cron job cleanup)
  const uuid = generateStorageId();
  // Sanitizar o nome do arquivo para remover espaços ou caracteres especiais problemáticos no S3
  const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9.\-_]/g, '_');
  const fileKey = `uploads/tmp/${uuid}-${sanitizedFileName}`;

  // 4. Preparar o comando S3
  const command = new PutObjectCommand({
    Bucket: BUCKET_NAME,
    Key: fileKey,
    ContentType: fileType,
    ContentLength: fileSize,
  });

  try {
    // 5. Assinar a URL (Expira em 10 minutos)
    const presignedUrl = await getSignedUrl(s3Client, command, { expiresIn: 600 });

    return {
      success: true,
      presignedUrl,
      fileKey,
      // O S3/MinIO exige que Content-Type corresponda exatamente ao assinado
      headers: {
        'Content-Type': fileType,
      },
    };
  } catch (error) {
    console.error('Falha ao gerar Pre-signed URL do S3:', error);
    throw new Error('Falha interna ao gerar rota de upload seguro.');
  }
}
