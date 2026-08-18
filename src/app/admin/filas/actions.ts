'use server';

import { requireRole, CAN_EDIT } from '@/lib/auth';
import { mediaQueue, type QueueDetailedStatus } from '@/lib/queue/media-queue';
import { prisma } from '@/lib/db';
import { GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { s3Client, BUCKET_NAME } from '@/lib/storage/s3-client';
import sharp from 'sharp';
import { parseMediaFraming, stringifyMediaFraming } from '@/lib/media/framing';
import { revalidatePath } from 'next/cache';

/**
 * Obtém o status detalhado atual da fila de processamento de mídia.
 */
export async function getQueueStatus(): Promise<QueueDetailedStatus> {
  await requireRole(CAN_EDIT);
  return mediaQueue.getDetailedStatus();
}

/**
 * Tenta novamente um job que falhou na fila.
 */
export async function retryQueueJob(jobId: string): Promise<{ success: boolean; message: string }> {
  await requireRole(CAN_EDIT);
  const ok = mediaQueue.retryJob(jobId);
  revalidatePath('/admin/filas');
  return {
    success: ok,
    message: ok ? 'Job recolocado na fila para reprocessamento.' : 'Job não encontrado ou não elegível para retry.',
  };
}

/**
 * Tenta novamente todos os jobs com falha.
 */
export async function retryAllFailedJobs(): Promise<{ count: number; message: string }> {
  await requireRole(CAN_EDIT);
  const count = mediaQueue.retryAllFailed();
  revalidatePath('/admin/filas');
  return {
    count,
    message: `${count} job(s) com falha foram reenfileirados.`,
  };
}

/**
 * Limpa o histórico de jobs processados e estatísticas de contagem.
 */
export async function clearQueueHistory(): Promise<{ success: boolean }> {
  await requireRole(CAN_EDIT);
  mediaQueue.clearHistory();
  revalidatePath('/admin/filas');
  return { success: true };
}

/**
 * Reprocessa todas as imagens do acervo gerando webp/ e thumbs/ de forma assíncrona/imediata.
 */
export async function reprocessAllAcervoMedia(): Promise<{ total: number; successCount: number; message: string }> {
  await requireRole(CAN_EDIT);

  const mediaFiles = await prisma.mediaFile.findMany({
    where: { mimeType: { startsWith: 'image/' } },
  });

  let successCount = 0;

  for (const media of mediaFiles) {
    try {
      const { cleanUrl, focalPoint, fitMode } = parseMediaFraming(media.url);
      const originalKey = cleanUrl.replace(/^\/api\/media\//, '').replace(/^\/uploads\//, '');

      const getRes = await s3Client.send(
        new GetObjectCommand({
          Bucket: BUCKET_NAME,
          Key: originalKey,
        })
      );

      if (!getRes.Body) continue;

      const bytes = Buffer.from(await (getRes.Body as any).transformToByteArray());
      const image = sharp(bytes, { failOn: 'none' });
      const meta = await image.metadata();

      if (!meta.width || !meta.height) continue;

      // 1. Display WebP
      const webpBuffer = await sharp(bytes)
        .resize(1920, 1920, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 85 })
        .toBuffer();

      const webpKey = originalKey.includes('/originals/')
        ? originalKey.replace('/originals/', '/webp/').replace(/\.[^.]+$/, '.webp')
        : originalKey.replace(/\.[^.]+$/, '') + '_webp.webp';

      await s3Client.send(
        new PutObjectCommand({
          Bucket: BUCKET_NAME,
          Key: webpKey,
          Body: webpBuffer,
          ContentType: 'image/webp',
        })
      );

      // 2. Thumbnail WebP
      const thumbBuffer = await sharp(bytes)
        .resize(480, 480, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer();

      const thumbKey = originalKey.includes('/originals/')
        ? originalKey.replace('/originals/', '/thumbs/').replace(/\.[^.]+$/, '.webp')
        : originalKey.replace(/\.[^.]+$/, '') + '_thumb.webp';

      await s3Client.send(
        new PutObjectCommand({
          Bucket: BUCKET_NAME,
          Key: thumbKey,
          Body: thumbBuffer,
          ContentType: 'image/webp',
        })
      );

      // 3. Atualiza banco
      const newThumbUrl = stringifyMediaFraming(`/api/media/${thumbKey}`, focalPoint, fitMode);
      await prisma.mediaFile.update({
        where: { id: media.id },
        data: { thumbnailUrl: newThumbUrl },
      });

      successCount++;
    } catch (err) {
      console.warn(`[Reprocess] Falha ao reprocessar mídia ${media.id}:`, err);
    }
  }

  revalidatePath('/admin/filas');
  revalidatePath('/admin/itens');
  return {
    total: mediaFiles.length,
    successCount,
    message: `${successCount} de ${mediaFiles.length} imagens reprocessadas com sucesso gerando webp/ e thumbs/.`,
  };
}
