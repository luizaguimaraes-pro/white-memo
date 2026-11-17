import sharp from 'sharp';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { s3Client, BUCKET_NAME } from '@/lib/storage/s3-client';
import {
  MediaVariant,
  S3MetadataKey,
  type ProcessingResult,
  type StorageFolderInput,
} from '@/lib/storage/contracts';
import { deriveStorageVariantKeys } from '@/lib/storage/media-variants';

/**
 * Converte buffer de imagem em derivadas WebP (Thumbnail 480px e Display 1920px),
 * aplicando rotação EXIF antes de remover metadados, e grava ambas no bucket S3/MinIO.
 */
export async function generateAndUploadWebpDerivatives(
  buffer: Buffer,
  originalKey: string,
  folderCategory: StorageFolderInput,
  originalName: string,
): Promise<ProcessingResult | null> {
  const { thumbKey, webpKey, isSvg } = deriveStorageVariantKeys(originalKey, folderCategory);
  if (isSvg) {
    return {
      thumbnailKey: thumbKey,
      thumbnailUrl: `/api/media/${thumbKey}`,
    };
  }

  const metadata = await sharp(buffer, { failOn: 'none' }).metadata();
  if (!metadata.width || !metadata.height) {
    return null;
  }

  const isPatrocinadores = originalKey.startsWith('home/patrocinadores/');

  const thumbBuffer = await sharp(buffer, { failOn: 'none' })
    .rotate()
    .resize(480, 480, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 80, effort: 4 })
    .toBuffer();

  if (!isPatrocinadores) {
    await s3Client.send(
      new PutObjectCommand({
        Bucket: BUCKET_NAME,
        Key: thumbKey,
        Body: thumbBuffer,
        ContentType: 'image/webp',
        ContentLength: thumbBuffer.length,
        Metadata: {
          [S3MetadataKey.ORIGINAL_FILENAME]: encodeURIComponent(`thumb_${originalName}`),
          [S3MetadataKey.FOLDER_CATEGORY]: folderCategory,
          [S3MetadataKey.PARENT_MASTER_KEY]: originalKey,
          [S3MetadataKey.VARIANT]: MediaVariant.THUMBNAIL,
          [S3MetadataKey.UPLOADED_AT]: new Date().toISOString(),
        },
      }),
    );
  }

  let uploadedDisplayUrl: string | undefined;
  let uploadedDisplayKey: string | undefined;

  if (webpKey) {
    const webpBuffer = await sharp(buffer, { failOn: 'none' })
      .rotate()
      .resize(1920, 1920, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 85, effort: 4 })
      .toBuffer();

    await s3Client.send(
      new PutObjectCommand({
        Bucket: BUCKET_NAME,
        Key: webpKey,
        Body: webpBuffer,
        ContentType: 'image/webp',
        ContentLength: webpBuffer.length,
        Metadata: {
          [S3MetadataKey.ORIGINAL_FILENAME]: encodeURIComponent(`webp_${originalName}`),
          [S3MetadataKey.FOLDER_CATEGORY]: folderCategory,
          [S3MetadataKey.PARENT_MASTER_KEY]: originalKey,
          [S3MetadataKey.VARIANT]: MediaVariant.DISPLAY,
          [S3MetadataKey.UPLOADED_AT]: new Date().toISOString(),
        },
      }),
    );
    uploadedDisplayKey = webpKey;
    uploadedDisplayUrl = `/api/media/${webpKey}`;
  }

  return {
    thumbnailKey: thumbKey,
    thumbnailUrl: `/api/media/${thumbKey}`,
    displayKey: uploadedDisplayKey,
    displayUrl: uploadedDisplayUrl,
    width: metadata.width,
    height: metadata.height,
  };
}
