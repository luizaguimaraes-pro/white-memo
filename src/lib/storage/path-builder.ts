import { randomBytes } from 'node:crypto';
import {
  StorageFolder,
  MediaVariant,
  STORAGE_SUBCATEGORY,
  type StorageSubcategory,
  type StorageFolderInput,
} from './contracts';

let idCounter = 0;

/**
 * Gera identificador canônico e ordenável (padrão CUID alfanumérico com 25 caracteres,
 * compatível com o gerador nativo do Prisma para chaves primárias do banco e pastas do storage).
 */
export function generateStorageId(prefix = 'c'): string {
  const timestamp = Date.now().toString(36);
  const count = (idCounter++ % 1000).toString(36).padStart(2, '0');
  const random = randomBytes(8).toString('hex').slice(0, 12);
  return `${prefix}${timestamp}${count}${random}`.slice(0, 25);
}

/**
 * Sanitiza o nome original do arquivo para uso seguro como chave no S3/MinIO e URLs.
 */
export function sanitizeStorageFilename(originalName: string, targetExt?: string): string {
  const originalExt = originalName.includes('.') ? `.${originalName.split('.').pop()}` : '';
  const nameWithoutExt = originalName.slice(0, originalName.length - originalExt.length);

  const cleanName = nameWithoutExt
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

  const ext = targetExt ? (targetExt.startsWith('.') ? targetExt : `.${targetExt}`) : originalExt;
  const cleanExt = ext.toLowerCase().replace(/[^a-z0-9.]/g, '');
  return `${cleanName || 'arquivo'}${cleanExt}`;
}

export interface StoragePathOptions {
  fileId?: string;
  originalName?: string;
  variant?: MediaVariant;
  slug?: string;
  subCategory?: StorageSubcategory | string;
  date?: Date;
  ext?: string;
}

/**
 * Construtor centralizado e padronizado de caminhos/chaves hierárquicas no Storage (MinIO / S3).
 * Garante que cada categoria possua subpastas estruturadas por domínio, data e variante.
 *
 * Taxonomia do Acervo:
 * - Master do arquivo (PDF, DOC, JPG, etc.): acervos/{ano}/{mes}/{fileId}/originals/{nome}
 * - Derivadas de imagem: acervos/{ano}/{mes}/{fileId}/thumbs/{fileId}.webp | webp/{fileId}.webp
 * - Capa de documento: acervos/{ano}/{mes}/{fileId}/capa/originals/{nome} | capa/thumbs/{fileId}.webp
 */
export function buildStorageKey(
  folder: StorageFolderInput,
  options: StoragePathOptions = {}
): string {
  const fileId = options.fileId || generateStorageId();
  const date = options.date || new Date();
  const year = date.getUTCFullYear().toString();
  const month = (date.getUTCMonth() + 1).toString().padStart(2, '0');
  const variant = options.variant || MediaVariant.MASTER;

  const rawExt = options.ext || (options.originalName ? options.originalName.split('.').pop() : 'bin');
  const ext = rawExt ? rawExt.replace(/^\./, '').toLowerCase() : 'bin';
  const cleanName = options.originalName ? sanitizeStorageFilename(options.originalName, ext) : `${fileId}.${ext}`;

  switch (folder) {
    case StorageFolder.ACERVOS:
    case 'acervos': {
      const isDocCover =
        options.subCategory === STORAGE_SUBCATEGORY.CAPA ||
        variant === MediaVariant.DOC_COVER ||
        variant === MediaVariant.DOC_COVER_THUMBNAIL;

      if (isDocCover) {
        if (variant === MediaVariant.DOC_COVER_THUMBNAIL || variant === MediaVariant.THUMBNAIL) {
          return `acervos/${year}/${month}/${fileId}/capa/thumbs/${fileId}.webp`;
        }
        if (variant === MediaVariant.DISPLAY) {
          return `acervos/${year}/${month}/${fileId}/capa/webp/${fileId}.webp`;
        }
        return `acervos/${year}/${month}/${fileId}/capa/originals/${cleanName}`;
      }

      if (variant === MediaVariant.DISPLAY) {
        return `acervos/${year}/${month}/${fileId}/webp/${fileId}.webp`;
      }
      if (variant === MediaVariant.THUMBNAIL) {
        return `acervos/${year}/${month}/${fileId}/thumbs/${fileId}.webp`;
      }
      return `acervos/${year}/${month}/${fileId}/originals/${cleanName}`;
    }

    case StorageFolder.COLECOES:
    case 'colecoes': {
      const slug = options.slug ? options.slug.replace(/[^a-z0-9-]/g, '') : 'geral';
      if (variant === MediaVariant.THUMBNAIL) {
        return `colecoes/${slug}/thumbs/capa_${fileId}.webp`;
      }
      return `colecoes/${slug}/capa_${fileId}.${ext}`;
    }

    case StorageFolder.GRUPOS:
    case 'grupos': {
      const slug = options.slug ? options.slug.replace(/[^a-z0-9-]/g, '') : 'geral';
      return `grupos/${slug}/capa_${fileId}.${ext}`;
    }

    case StorageFolder.PERSONALIDADES:
    case 'personalidades': {
      const slug = options.slug ? options.slug.replace(/[^a-z0-9-]/g, '') : 'geral';
      if (options.subCategory === STORAGE_SUBCATEGORY.ALBUM) {
        if (variant === MediaVariant.DISPLAY) {
          return `personalidades/${slug}/album/${fileId}/webp/${fileId}.webp`;
        }
        if (variant === MediaVariant.THUMBNAIL) {
          return `personalidades/${slug}/album/${fileId}/thumbs/${fileId}.webp`;
        }
        return `personalidades/${slug}/album/${fileId}/originals/${cleanName}`;
      }
      return `personalidades/${slug}/capa_${fileId}.${ext}`;
    }

    case StorageFolder.MARCA:
    case 'marca': {
      const sub = options.subCategory || STORAGE_SUBCATEGORY.LOGOS;
      return `marca/${sub}/${cleanName}`;
    }

    case StorageFolder.HOME:
    case 'home': {
      const sub = options.subCategory || STORAGE_SUBCATEGORY.GERAL;
      const base = cleanName.replace(/\.[^.]+$/, '');
      if (variant === MediaVariant.DISPLAY) {
        return `home/${sub}/webp/${base}.webp`;
      }
      if (variant === MediaVariant.THUMBNAIL) {
        if (sub === STORAGE_SUBCATEGORY.PATROCINADORES) {
          return `home/${sub}/webp/${base}.webp`;
        }
        return `home/${sub}/thumbs/${base}.webp`;
      }
      return `home/${sub}/${cleanName}`;
    }

    case StorageFolder.PAGES:
    case 'pages': {
      const slug = options.slug ? options.slug.replace(/[^a-z0-9-]/g, '') : 'geral';
      const sub = options.subCategory || STORAGE_SUBCATEGORY.GERAL;
      return `pages/${slug}/${sub}/${cleanName}`;
    }

    case StorageFolder.TMP:
    case 'tmp': {
      return `tmp/${fileId}/${cleanName}`;
    }

    default: {
      if (typeof folder === 'string' && folder.startsWith('pages/')) {
        const sub = options.subCategory || STORAGE_SUBCATEGORY.GERAL;
        return `${folder}/${sub}/${cleanName}`;
      }
      return `${folder}/${fileId}/${cleanName}`;
    }
  }
}

/**
 * Normaliza URLs salvas no banco para a respectiva chave de objeto no S3.
 */
export function normalizeUrlToKey(url?: string | null): string | null {
  if (!url) return null;
  const clean = url.split(/[?#]/)[0];
  const match = clean.match(/^\/api\/media\/(.+)$/);
  if (match) return match[1];
  if (clean.startsWith('/uploads/')) return clean.replace('/uploads/', '');
  if (clean.startsWith('uploads/')) return clean.replace('uploads/', '');
  return clean.replace(/^\//, '');
}
