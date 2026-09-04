'use server';

import { ListObjectsV2Command, DeleteObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
import { s3Client, BUCKET_NAME } from '@/lib/storage/s3-client';
import { getCurrentUser, can, CAN_EDIT } from '@/lib/auth';
import { logger } from '@/lib/logger';

export interface PendingStagedUpload {
  fileKey: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  uploadedAt: string;
}

const MIME_BY_EXT: Record<string, string> = {
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  avi: 'video/x-msvideo',
  mkv: 'video/x-matroska',
  m4v: 'video/mp4',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  pdf: 'application/pdf',
};

function inferMime(filename: string, s3ContentType?: string): string {
  if (s3ContentType && s3ContentType !== 'application/octet-stream') {
    return s3ContentType;
  }
  const ext = filename.split('.').pop()?.toLowerCase();
  return (ext && MIME_BY_EXT[ext]) || 'video/mp4';
}

/**
 * Retorna a lista de uploads temporários em staging (`uploads/tmp/`)
 * criados nas últimas 24 horas que ainda não foram finalizados em um item.
 */
export async function getPendingStagedUploads(): Promise<PendingStagedUpload[]> {
  const user = await getCurrentUser();
  if (!can(user, CAN_EDIT)) {
    return [];
  }

  try {
    const command = new ListObjectsV2Command({
      Bucket: BUCKET_NAME,
      Prefix: 'uploads/tmp/',
      MaxKeys: 100,
    });

    const response = await s3Client.send(command);
    if (!response.Contents || response.Contents.length === 0) {
      return [];
    }

    const now = Date.now();
    const ONE_DAY_MS = 24 * 60 * 60 * 1000;

    const staged: PendingStagedUpload[] = [];

    for (const item of response.Contents) {
      if (!item.Key || item.Key === 'uploads/tmp/') continue;

      // Filtrar arquivos com menos de 24 horas
      const lastModified = item.LastModified ? new Date(item.LastModified).getTime() : 0;
      if (now - lastModified > ONE_DAY_MS) continue;

      // uploads/tmp/uuid-nomeOriginal.ext
      const keyWithoutPrefix = item.Key.replace(/^uploads\/tmp\//, '');
      const firstDash = keyWithoutPrefix.indexOf('-');
      const fileName = firstDash !== -1 ? keyWithoutPrefix.slice(firstDash + 1) : keyWithoutPrefix;

      staged.push({
        fileKey: item.Key,
        fileName,
        fileSize: item.Size ?? 0,
        fileType: inferMime(fileName),
        uploadedAt: item.LastModified?.toISOString() ?? new Date().toISOString(),
      });
    }

    return staged;
  } catch (error) {
    logger.error({ error }, 'Erro ao listar pending staged uploads');
    return [];
  }
}

/**
 * Remove um upload temporário do staging quando o usuário cancela/remove.
 */
export async function deleteStagedUpload(fileKey: string): Promise<{ success: boolean }> {
  const user = await getCurrentUser();
  if (!can(user, CAN_EDIT)) {
    throw new Error('Não autorizado.');
  }

  if (!fileKey.startsWith('uploads/tmp/')) {
    throw new Error('Chave inválida para descarte de staging.');
  }

  try {
    await s3Client.send(
      new DeleteObjectCommand({
        Bucket: BUCKET_NAME,
        Key: fileKey,
      })
    );
    logger.info({ fileKey, userId: user?.id }, 'Staged upload removido com sucesso');
    return { success: true };
  } catch (error) {
    logger.error({ error, fileKey }, 'Erro ao remover staged upload do storage');
    return { success: false };
  }
}
