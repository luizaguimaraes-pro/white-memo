'use server';

import { UploadPartCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { s3Client, BUCKET_NAME, getPresignedUrlTtl } from '@/lib/storage/s3-client';
import { getCurrentUser, can, CAN_EDIT } from '@/lib/auth';
import { logger } from '@/lib/logger';
import {
  generatePartUrlsSchema,
  type GeneratePartUrlsInput,
  type GeneratePartUrlsResult,
} from '@/lib/schemas/media';

/**
 * Gera URLs pré-assinadas em batch para parts individuais de um S3 Multipart Upload.
 *
 * O client envia os números dos parts que precisa e recebe as URLs
 * correspondentes para fazer PUT direto ao S3 para cada chunk.
 */
export async function generatePartUrls(
  payload: GeneratePartUrlsInput
): Promise<GeneratePartUrlsResult> {
  const user = await getCurrentUser();
  if (!can(user, CAN_EDIT)) {
    throw new Error('Sessão inválida ou sem permissão para upload.');
  }

  const parsed = generatePartUrlsSchema.safeParse(payload);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => i.message).join(' ');
    throw new Error(`Validação falhou: ${issues}`);
  }

  const { uploadId, fileKey, partNumbers } = parsed.data;

  try {
    const urls: Record<number, string> = {};

    // Gera todas as URLs em paralelo para minimizar latência
    await Promise.all(
      partNumbers.map(async (partNumber) => {
        const command = new UploadPartCommand({
          Bucket: BUCKET_NAME,
          Key: fileKey,
          UploadId: uploadId,
          PartNumber: partNumber,
        });

        urls[partNumber] = await getSignedUrl(s3Client, command, { expiresIn: getPresignedUrlTtl() });
      })
    );

    logger.info(
      { fileKey, uploadId, partsRequested: partNumbers.length, userId: user?.id },
      'URLs de parts geradas'
    );

    return { urls };
  } catch (error) {
    logger.error({ error, fileKey, uploadId }, 'Falha ao gerar URLs de parts');
    throw new Error('Falha interna ao gerar URLs de upload segmentado.');
  }
}
