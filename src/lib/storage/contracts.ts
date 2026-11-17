import type { MediaType } from '@/generated/prisma';

/**
 * Status do ciclo de vida dos Jobs na Fila de Processamento de Mídia.
 */
export enum MediaJobStatus {
  QUEUED = 'queued',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

/**
 * Variantes de artefatos de imagem e mídia no pipeline arquivístico.
 */
export enum MediaVariant {
  MASTER = 'master',
  DISPLAY = 'display',
  THUMBNAIL = 'thumbnail',
  DOC_COVER = 'doc_cover',
  DOC_COVER_THUMBNAIL = 'doc_cover_thumbnail',
}

/**
 * Pastas contextuais de primeiro nível no Bucket do MinIO / S3.
 */
export enum StorageFolder {
  ACERVOS = 'acervos',
  COLECOES = 'colecoes',
  GRUPOS = 'grupos',
  PERSONALIDADES = 'personalidades',
  MARCA = 'marca',
  HOME = 'home',
  PAGES = 'pages',
  GERAL = 'geral',
  TMP = 'tmp',
}

export const STORAGE_SUBCATEGORY = {
  CAPA: 'capa',
  ALBUM: 'album',
  LOGOS: 'logos',
  GERAL: 'geral',
  PATROCINADORES: 'patrocinadores',
} as const;

export type StorageSubcategory = (typeof STORAGE_SUBCATEGORY)[keyof typeof STORAGE_SUBCATEGORY];

export type StorageFolderInput = StorageFolder | `${StorageFolder}` | string;

/**
 * Chaves padronizadas de metadados de objeto gravados nos cabeçalhos S3 (x-amz-meta-*).
 */
export enum S3MetadataKey {
  ORIGINAL_FILENAME = 'original-filename',
  FOLDER_CATEGORY = 'folder-category',
  CHECKSUM_SHA256 = 'checksum-sha256',
  MEDIA_TYPE = 'media-type',
  VARIANT = 'variant',
  PARENT_MASTER_KEY = 'parent-master-key',
  UPLOADED_AT = 'uploaded-at',
  WIDTH = 'width',
  HEIGHT = 'height',
}

/**
 * Contrato de dados de um Job enfileirado.
 */
export interface MediaJob {
  id: string;
  mediaFileId?: string;
  originalKey: string;
  folderCategory: StorageFolderInput;
  mimeType: string;
  originalName: string;
  sizeBytes: number;
  status: MediaJobStatus;
  attempts: number;
  maxAttempts: number;
  error?: string;
  result?: ProcessingResult;
  createdAt: Date;
  startedAt?: Date;
  processedAt?: Date;
  durationMs?: number;
}

/**
 * Snapshot detalhado do estado da fila para monitoramento administrativo.
 */
export interface QueueDetailedStatus {
  stats: {
    pending: number;
    activeWorkers: number;
    concurrencyLimit: number;
    completed: number;
    failed: number;
    totalProcessed: number;
    avgDurationMs: number;
  };
  queued: MediaJob[];
  active: MediaJob[];
  history: MediaJob[];
}

/**
 * Resultado do processamento de derivadas de mídia.
 */
export interface ProcessingResult {
  thumbnailKey: string;
  thumbnailUrl: string;
  displayKey?: string;
  displayUrl?: string;
  width?: number;
  height?: number;
}

/**
 * Registro de arquivo persistido com metadados estruturados.
 */
export interface StoredFile {
  fileId: string;
  url: string;
  thumbnailUrl?: string;
  displayUrl?: string;
  fileName: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  checksum: string;
  mediaType: MediaType;
  width?: number;
  height?: number;
  index: number;
}

/**
 * Rejeição de upload com causa discriminada.
 */
export interface UploadRejection {
  fileName: string;
  reason: string;
}
