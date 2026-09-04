'use server';

import { CompleteMultipartUploadCommand } from '@aws-sdk/client-s3';
import { s3Client, BUCKET_NAME } from '@/lib/storage/s3-client';
import { getCurrentUser, can, CAN_EDIT } from '@/lib/auth';
import { logger } from '@/lib/logger';
import {
  completeMultipartSchema,
  type CompleteMultipartInput,
} from '@/lib/schemas/media';

/**
 * Finaliza um S3 Multipart Upload, unindo todas as parts em um único objeto.
 *
 * Deve ser chamado após todos os chunks terem sido enviados com sucesso.
 * Recebe a lista de ETags retornados pelo S3 para cada part.
 */
export async function completeMultipartUpload(
  payload: CompleteMultipartInput
): Promise<{ success: true }> {
  const user = await getCurrentUser();
  if (!can(user, CAN_EDIT)) {
    throw new Error('Sessão inválida ou sem permissão para upload.');
  }

  const parsed = completeMultipartSchema.safeParse(payload);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => i.message).join(' ');
    throw new Error(`Validação falhou: ${issues}`);
  }

  const { uploadId, fileKey, parts } = parsed.data;

  try {
    const command = new CompleteMultipartUploadCommand({
      Bucket: BUCKET_NAME,
      Key: fileKey,
      UploadId: uploadId,
      MultipartUpload: {
        Parts: parts
          .sort((a, b) => a.partNumber - b.partNumber)
          .map((p) => ({
            PartNumber: p.partNumber,
            ETag: p.etag,
          })),
      },
    });

    await s3Client.send(command);

    logger.info(
      { fileKey, uploadId, totalParts: parts.length, userId: user?.id },
      'Multipart upload finalizado com sucesso'
    );

    return { success: true };
  } catch (error) {
    logger.error({ error, fileKey, uploadId }, 'Falha ao completar multipart upload');
    throw new Error('Falha interna ao finalizar upload segmentado.');
  }
}
