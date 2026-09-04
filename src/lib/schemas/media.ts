import { z } from 'zod';

export const ALLOWED_MEDIA_MIME_TYPES = [
  // Imagens
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
  'image/tiff',
  'image/svg+xml',
  // Documentos e Textos
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain',
  'text/csv',
  // Áudio
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/ogg',
  'audio/mp4',
  'audio/aac',
  'audio/flac',
  'audio/x-m4a',
  // Vídeo
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/x-msvideo',
  'video/avi',
  'video/msvideo',
  'video/mpeg',
  'video/ogg',
  'video/x-matroska',
  'video/x-m4v',
] as const;

export type AllowedMediaMimeType = (typeof ALLOWED_MEDIA_MIME_TYPES)[number];

/* ── Limites de Tamanho ── */

/** Limite legado preservado para compatibilidade. */
export const FIVE_GB_IN_BYTES = 5 * 1024 * 1024 * 1024;

/** Limite máximo de upload para arquivos grandes (vídeos). */
export const FIFTY_GB_IN_BYTES = 50 * 1024 * 1024 * 1024;

/** Limite exibido na UI para vídeos. */
export const MAX_VIDEO_BYTES = FIFTY_GB_IN_BYTES;

/** Tamanho de cada chunk no S3 Multipart Upload (10 MB). Mínimo S3 = 5 MB. */
export const MULTIPART_CHUNK_SIZE = 10 * 1024 * 1024;

/** Máximo de chunks por upload (limite S3 = 10.000). */
export const MULTIPART_MAX_PARTS = 10_000;

/** Threshold para usar multipart em vez de single PUT. */
export const MULTIPART_THRESHOLD = 25 * 1024 * 1024; // 25 MB

/** Concorrência máxima de uploads simultâneos na fila. */
export const UPLOAD_QUEUE_CONCURRENCY = 2;

/** Concorrência de chunks por arquivo em upload. */
export const UPLOAD_CHUNK_CONCURRENCY = 3;

/** Máximo de retentativas por chunk. */
export const UPLOAD_MAX_RETRIES = 3;

/** Verifica se o MIME type é de vídeo. */
export function isVideoMimeType(mimeType: string): boolean {
  return mimeType.startsWith('video/');
}

/* ── Schemas de Validação ── */

/** Schema base para solicitar upload (single PUT ou início de multipart). */
export const uploadRequestSchema = z.object({
  fileName: z
    .string({ message: 'Nome de arquivo obrigatório.' })
    .trim()
    .min(1, 'Nome de arquivo obrigatório.')
    .max(255, 'O nome do arquivo deve ter no máximo 255 caracteres.'),
  fileType: z
    .string({ message: 'Tipo MIME obrigatório.' })
    .min(1, 'Tipo MIME obrigatório.')
    .refine(
      (type): type is AllowedMediaMimeType =>
        (ALLOWED_MEDIA_MIME_TYPES as readonly string[]).includes(type),
      {
        message: 'Tipo MIME não permitido. Apenas arquivos de mídia e documentos são aceitos.',
      }
    ),
  fileSize: z
    .number({ message: 'Tamanho do arquivo obrigatório.' })
    .positive('O tamanho do arquivo deve ser maior que zero.')
    .max(FIFTY_GB_IN_BYTES, 'O arquivo excede o limite de 50 GB permitido pela cota.'),
});

export type UploadRequestInput = z.infer<typeof uploadRequestSchema>;

export interface GenerateUploadUrlResult {
  success: true;
  presignedUrl: string;
  fileKey: string;
  headers: {
    'Content-Type': string;
  };
}

/* ── Schemas de Multipart Upload ── */

/** Resultado da iniciação de um multipart upload. */
export interface InitiateMultipartResult {
  uploadId: string;
  fileKey: string;
}

/** Schema para solicitar URLs pré-assinadas para parts individuais. */
export const generatePartUrlsSchema = z.object({
  uploadId: z.string().min(1, 'Upload ID obrigatório.'),
  fileKey: z
    .string()
    .min(1, 'Chave do arquivo obrigatória.')
    .refine((key) => key.startsWith('uploads/tmp/'), {
      message: 'Chave deve pertencer ao staging area.',
    }),
  partNumbers: z
    .array(z.number().int().positive().max(MULTIPART_MAX_PARTS))
    .min(1, 'Pelo menos um número de part é obrigatório.')
    .max(MULTIPART_MAX_PARTS, `Máximo de ${MULTIPART_MAX_PARTS} parts por upload.`),
});

export type GeneratePartUrlsInput = z.infer<typeof generatePartUrlsSchema>;

/** Resultado com URLs pré-assinadas indexadas por número de part. */
export interface GeneratePartUrlsResult {
  urls: Record<number, string>;
}

/** Schema para completar um multipart upload. */
export const completeMultipartSchema = z.object({
  uploadId: z.string().min(1, 'Upload ID obrigatório.'),
  fileKey: z
    .string()
    .min(1, 'Chave do arquivo obrigatória.')
    .refine((key) => key.startsWith('uploads/tmp/'), {
      message: 'Chave deve pertencer ao staging area.',
    }),
  parts: z
    .array(
      z.object({
        partNumber: z.number().int().positive(),
        etag: z.string().min(1, 'ETag obrigatório.'),
      })
    )
    .min(1, 'Pelo menos uma part é obrigatória.'),
});

export type CompleteMultipartInput = z.infer<typeof completeMultipartSchema>;

/** Schema para abortar um multipart upload. */
export const abortMultipartSchema = z.object({
  uploadId: z.string().min(1, 'Upload ID obrigatório.'),
  fileKey: z
    .string()
    .min(1, 'Chave do arquivo obrigatória.')
    .refine((key) => key.startsWith('uploads/tmp/'), {
      message: 'Chave deve pertencer ao staging area.',
    }),
});

export type AbortMultipartInput = z.infer<typeof abortMultipartSchema>;
