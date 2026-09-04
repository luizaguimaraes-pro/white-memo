'use server';

import { AbortMultipartUploadCommand } from '@aws-sdk/client-s3';
import { s3Client, BUCKET_NAME } from '@/lib/storage/s3-client';
import { getCurrentUser, can, CAN_EDIT } from '@/lib/auth';
import { logger } from '@/lib/logger';
import {
  abortMultipartSchema,
  type AbortMultipartInput,
} from '@/lib/schemas/media';

/**
 * Aborta um S3 Multipart Upload em andamento, liberando chunks já enviados.
 *
 * Chamado quando o usuário cancela um upload ou após falha irrecuperável.
 * O S3 exclui todas as parts já armazenadas para o UploadId informado.
 */
export async function abortMultipartUpload(
  payload: AbortMultipartInput
): Promise<{ success: true }> {
  const user = await getCurrentUser();
  if (!can(user, CAN_EDIT)) {
    throw new Error('Sessão inválida ou sem permissão para upload.');
  }

  const parsed = abortMultipartSchema.safeParse(payload);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => i.message).join(' ');
    throw new Error(`Validação falhou: ${issues}`);
  }

  const { uploadId, fileKey } = parsed.data;

  try {
    const command = new AbortMultipartUploadCommand({
      Bucket: BUCKET_NAME,
      Key: fileKey,
      UploadId: uploadId,
    });

    await s3Client.send(command);

    logger.info(
      { fileKey, uploadId, userId: user?.id },
      'Multipart upload abortado'
    );

    return { success: true };
  } catch (error) {
    logger.error({ error, fileKey, uploadId }, 'Falha ao abortar multipart upload');
    throw new Error('Falha interna ao cancelar upload segmentado.');
  }
}
