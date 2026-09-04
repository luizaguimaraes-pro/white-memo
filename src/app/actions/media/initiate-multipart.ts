'use server';

import { CreateMultipartUploadCommand } from '@aws-sdk/client-s3';
import { s3Client, BUCKET_NAME } from '@/lib/storage/s3-client';
import { generateStorageId } from '@/lib/storage/path-builder';
import { getCurrentUser, can, CAN_EDIT } from '@/lib/auth';
import { logger } from '@/lib/logger';
import {
  uploadRequestSchema,
  type UploadRequestInput,
  type InitiateMultipartResult,
} from '@/lib/schemas/media';

/**
 * Inicia um S3 Multipart Upload para arquivos grandes (≥ 25 MB).
 *
 * Retorna o `uploadId` necessário para solicitar URLs de parts
 * e completar o upload após todos os chunks serem enviados.
 */
export async function initiateMultipartUpload(
  payload: UploadRequestInput
): Promise<InitiateMultipartResult> {
  const user = await getCurrentUser();
  if (!can(user, CAN_EDIT)) {
    throw new Error('Sessão inválida ou sem permissão para upload.');
  }

  const parsed = uploadRequestSchema.safeParse(payload);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => i.message).join(' ');
    throw new Error(`Validação falhou: ${issues}`);
  }

  const { fileName, fileType } = parsed.data;

  const uuid = generateStorageId();
  const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9.\-_]/g, '_');
  const fileKey = `uploads/tmp/${uuid}-${sanitizedFileName}`;

  try {
    const command = new CreateMultipartUploadCommand({
      Bucket: BUCKET_NAME,
      Key: fileKey,
      ContentType: fileType,
    });

    const response = await s3Client.send(command);

    if (!response.UploadId) {
      throw new Error('S3 não retornou UploadId.');
    }

    logger.info(
      { fileKey, uploadId: response.UploadId, userId: user?.id },
      'Multipart upload iniciado'
    );

    return {
      uploadId: response.UploadId,
      fileKey,
    };
  } catch (error) {
    logger.error({ error, fileKey }, 'Falha ao iniciar multipart upload');
    throw new Error('Falha interna ao iniciar upload segmentado.');
  }
}
