import { z } from 'zod';
import { MediaType } from '@/generated/prisma';

export const ALLOWED_MEDIA_MIME_TYPES = [
  // Imagens
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/heic',
  'image/heif',
  'image/heic-sequence',
  'image/heif-sequence',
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

/* ── Whitelist Estrita de Extensões (Zero Trust) ── */

export const ALLOWED_MEDIA_EXTENSIONS = [
  // Documentos e Textos
  '.pdf',
  '.doc',
  '.docx',
  '.txt',
  '.csv',
  '.xls',
  '.xlsx',
  // Imagens
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.avif',
  '.heic',
  '.heif',
  '.gif',
  '.svg',
  '.tiff',
  '.tif',
  // Áudio
  '.mp3',
  '.wav',
  '.ogg',
  '.m4a',
  '.aac',
  '.flac',
  // Vídeo
  '.mp4',
  '.mov',
  '.avi',
  '.mkv',
  '.webm',
  '.m4v',
  '.mpeg',
] as const;

export type AllowedMediaExtension = (typeof ALLOWED_MEDIA_EXTENSIONS)[number];

export const DANGEROUS_EXTENSIONS = [
  '.exe',
  '.bat',
  '.cmd',
  '.sh',
  '.msi',
  '.com',
  '.scr',
  '.vbs',
  '.js',
  '.php',
  '.dll',
  '.bin',
  '.phtml',
  '.php3',
  '.php4',
  '.php5',
  '.phps',
  '.cgi',
  '.pl',
  '.py',
  '.jar',
  '.vbe',
  '.wsf',
  '.wsh',
  '.ps1',
  '.app',
  '.deb',
  '.rpm',
] as const;

export type DangerousExtension = (typeof DANGEROUS_EXTENSIONS)[number];

export const MEDIA_CATEGORIES = [
  MediaType.DOCUMENTO,
  MediaType.IMAGEM,
  MediaType.AUDIO,
  MediaType.VIDEO,
] as const;

export type MediaCategory = (typeof MEDIA_CATEGORIES)[number];

export const FILE_VALIDATION_FAILURE_REASONS = [
  'EMPTY_FILE',
  'DANGEROUS_EXTENSION',
  'UNSUPPORTED_FORMAT',
  'EXCEEDS_SIZE',
  'INVALID_FILENAME',
] as const;

export type FileValidationFailureReason = (typeof FILE_VALIDATION_FAILURE_REASONS)[number];

export interface FileValidationSuccess {
  readonly valid: true;
  readonly category: MediaCategory;
  readonly isVideo: boolean;
  readonly sanitizedName: string;
}

export interface FileValidationFailure {
  readonly valid: false;
  readonly reason: FileValidationFailureReason;
  readonly message: string;
}

export type FileValidationResult = FileValidationSuccess | FileValidationFailure;

export function getMaxUploadBytes(): number {
  const mb = Number(process.env.MAX_UPLOAD_SIZE_MB || 25);
  return (isNaN(mb) || mb <= 0 ? 25 : mb) * 1024 * 1024;
}

export function getMaxVideoUploadBytes(): number {
  const gb = Number(process.env.MAX_VIDEO_UPLOAD_SIZE_GB || 50);
  return (isNaN(gb) || gb <= 0 ? 50 : gb) * 1024 * 1024 * 1024;
}

export function validateMediaFile(
  file: { readonly name: string; readonly size: number; readonly type?: string },
  maxBytes: number = getMaxUploadBytes(),
  maxVideoBytes: number = getMaxVideoUploadBytes()
): FileValidationResult {
  if (file.size <= 0) {
    return {
      valid: false,
      reason: 'EMPTY_FILE',
      message: `O arquivo "${file.name}" está vazio (0 bytes) e não pode ser anexado.`,
    };
  }

  const trimmedName = file.name.trim();
  if (!trimmedName || trimmedName.length > 255) {
    return {
      valid: false,
      reason: 'INVALID_FILENAME',
      message: `O nome do arquivo "${file.name}" é inválido ou excede o limite de 255 caracteres.`,
    };
  }

  if (trimmedName.includes('..') || trimmedName.includes('/') || trimmedName.includes('\\')) {
    return {
      valid: false,
      reason: 'INVALID_FILENAME',
      message: `O nome do arquivo "${file.name}" contém caracteres de caminho inválidos.`,
    };
  }

  const parts = trimmedName.toLowerCase().split('.');
  if (parts.length < 2) {
    return {
      valid: false,
      reason: 'UNSUPPORTED_FORMAT',
      message: `O arquivo "${file.name}" não possui extensão válida de arquivo.`,
    };
  }

  const primaryExt = `.${parts[parts.length - 1]}`;

  // Bloqueio de extensão executável oculta
  for (let i = 1; i < parts.length - 1; i++) {
    const hiddenExt = `.${parts[i]}`;
    if (DANGEROUS_EXTENSIONS.includes(hiddenExt as DangerousExtension)) {
      return {
        valid: false,
        reason: 'DANGEROUS_EXTENSION',
        message: `O arquivo "${file.name}" foi bloqueado por segurança: extensão executável oculta (${hiddenExt}) detectada.`,
      };
    }
  }

  if (DANGEROUS_EXTENSIONS.includes(primaryExt as DangerousExtension)) {
    return {
      valid: false,
      reason: 'DANGEROUS_EXTENSION',
      message: `O arquivo "${file.name}" foi rejeitado. Arquivos executáveis ou scripts (${primaryExt}) não são permitidos por segurança.`,
    };
  }

  const isAllowedExt = ALLOWED_MEDIA_EXTENSIONS.includes(primaryExt as AllowedMediaExtension);
  const isAllowedMime = file.type ? (ALLOWED_MEDIA_MIME_TYPES as readonly string[]).includes(file.type) : false;

  if (!isAllowedExt && !isAllowedMime) {
    return {
      valid: false,
      reason: 'UNSUPPORTED_FORMAT',
      message: `O formato "${primaryExt}" de "${file.name}" não é suportado. Formatos aceitos: Documentos (PDF, DOCX), Imagens (JPG, PNG, WEBP, HEIC), Áudios (MP3, WAV) e Vídeos (MP4, MKV).`,
    };
  }

  const isVideo =
    Boolean(file.type && file.type.startsWith('video/')) ||
    ['.mp4', '.mov', '.avi', '.mkv', '.webm', '.m4v', '.mpeg'].includes(primaryExt);

  const isAudio =
    Boolean(file.type && file.type.startsWith('audio/')) ||
    ['.mp3', '.wav', '.ogg', '.m4a', '.aac', '.flac'].includes(primaryExt);

  const isImage =
    Boolean(file.type && file.type.startsWith('image/')) ||
    ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.heic', '.heif', '.gif', '.svg', '.tiff', '.tif'].includes(primaryExt);

  let category: MediaCategory = MediaType.DOCUMENTO;
  if (isVideo) category = MediaType.VIDEO;
  else if (isAudio) category = MediaType.AUDIO;
  else if (isImage) category = MediaType.IMAGEM;

  const limit = isVideo ? maxVideoBytes : maxBytes;
  if (file.size > limit) {
    const limitFormatted = isVideo
      ? `${Math.round(maxVideoBytes / (1024 * 1024 * 1024))} GB`
      : `${Math.round(maxBytes / (1024 * 1024))} MB`;
    return {
      valid: false,
      reason: 'EXCEEDS_SIZE',
      message: `O arquivo "${file.name}" (${(file.size / (1024 * 1024)).toFixed(1)} MB) excede o limite máximo de ${limitFormatted} permitido para ${category.toLowerCase()}s.`,
    };
  }

  return {
    valid: true,
    category,
    isVideo,
    sanitizedName: trimmedName,
  };
}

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
