'use server';

import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { s3Client, BUCKET_NAME, getPresignedUrlTtl } from '@/lib/storage/s3-client';
import { generateStorageId } from '@/lib/storage/path-builder';
import { getCurrentUser, can, CAN_EDIT } from '@/lib/auth';
import { logger } from '@/lib/logger';
import {
  uploadRequestSchema,
  type UploadRequestInput,
  type GenerateUploadUrlResult,
} from '@/lib/schemas/media';

export type { UploadRequestInput, GenerateUploadUrlResult };

export async function generateUploadUrl(
  payload: UploadRequestInput
): Promise<GenerateUploadUrlResult> {
  // 1. Verificação de Segurança de Borda (Autenticação e Permissões)
  const user = await getCurrentUser();
  if (!can(user, CAN_EDIT)) {
    throw new Error('Sessão inválida ou sem permissão para upload.');
  }

  // 2. Validação Estrita do Payload via Zod (Domínio)
  const parsed = uploadRequestSchema.safeParse(payload);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => issue.message).join(' ');
    throw new Error(`Validação falhou: ${issues}`);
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
    // 5. Assinar a URL (Expira conforme política de segurança STORAGE_PRESIGNED_TTL_SECONDS)
    const presignedUrl = await getSignedUrl(s3Client, command, { expiresIn: getPresignedUrlTtl() });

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
    logger.error({ error, fileKey }, 'Falha ao gerar Pre-signed URL do S3');
    throw new Error('Falha interna ao gerar rota de upload seguro.');
  }
}
