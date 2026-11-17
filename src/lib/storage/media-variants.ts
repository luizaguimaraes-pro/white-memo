import { StorageFolder, type StorageFolderInput } from './contracts';

export interface DerivedVariantKeys {
  readonly thumbKey: string;
  readonly webpKey?: string;
  readonly isSvg: boolean;
}

const NON_WEBP_IMAGE_EXT_RE = /\.(png|jpe?g|gif|avif|tiff?|bmp|heic|heif)$/i;

/**
 * Normaliza chave S3 removendo barra inicial e prefixo `/api/media/`.
 */
export function extractS3KeyFromUrl(url?: string | null): string | null {
  if (!url) return null;
  const [cleanPath] = url.split(/[?#]/);
  if (!cleanPath.startsWith('/api/media/')) return null;
  return cleanPath.slice('/api/media/'.length).replace(/^\/+/, '') || null;
}

/**
 * Converte uma URL legada (`/api/uploads/...`) em uma chave base organizada para armazenar
 * derivadas WebP no bucket S3 preservando o diretório relativo de origem.
 */
export function legacyUploadUrlToS3BaseKey(url?: string | null): string | null {
  if (!url) return null;
  const [cleanPath] = url.split(/[?#]/);
  if (!cleanPath.startsWith('/api/uploads/')) return null;
  const rel = cleanPath.slice('/api/uploads/'.length).replace(/^\/+/, '');
  if (!rel) return null;
  return `legacy/${rel}`;
}

/**
 * Regras centralizadas (Single Source of Truth) para cálculo de chaves `thumbs/*.webp` e `webp/*.webp`
 * a partir de qualquer chave original no bucket S3.
 */
export function deriveStorageVariantKeys(
  originalKey: string,
  folderCategory: StorageFolderInput = StorageFolder.ACERVOS,
): DerivedVariantKeys {
  const cleanKey = originalKey.replace(/^\/+/, '');
  if (cleanKey.toLowerCase().endsWith('.svg')) {
    return { thumbKey: cleanKey, webpKey: undefined, isSvg: true };
  }

  const isPatrocinadores = cleanKey.startsWith('home/patrocinadores/');

  if (cleanKey.includes('/originals/')) {
    return {
      thumbKey: cleanKey.replace('/originals/', '/thumbs/').replace(/\.[^.]+$/, '.webp'),
      webpKey: cleanKey.replace('/originals/', '/webp/').replace(/\.[^.]+$/, '.webp'),
      isSvg: false,
    };
  }

  if (cleanKey.includes('/')) {
    const parts = cleanKey.split('/');
    const filename = parts.pop()!;
    const baseName = filename.replace(/\.[^.]+$/, '');
    const prefix = parts.join('/');
    return {
      thumbKey: isPatrocinadores ? `${prefix}/webp/${baseName}.webp` : `${prefix}/thumbs/${baseName}.webp`,
      webpKey: `${prefix}/webp/${baseName}.webp`,
      isSvg: false,
    };
  }

  const baseName = cleanKey.replace(/\.[^.]+$/, '');
  return {
    thumbKey: isPatrocinadores
      ? `${folderCategory}/webp/${baseName}.webp`
      : `${folderCategory}/thumbs/${baseName}.webp`,
    webpKey: `${folderCategory}/webp/${baseName}.webp`,
    isSvg: false,
  };
}

/**
 * Preserva fragmento/query de enquadramento (`#focal=x,y&fit=cover`) ao trocar uma URL por sua derivada WebP.
 */
export function preserveFramingSuffix(nextCleanUrl: string, previousUrl?: string | null): string {
  if (!previousUrl) return nextCleanUrl;
  const qIdx = previousUrl.indexOf('?');
  const hIdx = previousUrl.indexOf('#');
  const splitIdx =
    qIdx !== -1 && hIdx !== -1 ? Math.min(qIdx, hIdx) : qIdx !== -1 ? qIdx : hIdx;
  if (splitIdx === -1) return nextCleanUrl;
  return `${nextCleanUrl}${previousUrl.slice(splitIdx)}`;
}

/**
 * Resolve no frontend a melhor URL de exibição (preferindo a derivada `/webp/*.webp` de 1920px
 * sempre que o arquivo possuir miniatura gerada em `/thumbs/*.webp`), preservando URL original
 * para arquivos que já são `.webp` ou que ainda não passaram pelo worker.
 */
export function resolveDisplayImageUrl(
  originalUrl: string,
  thumbnailUrl?: string | null,
): string {
  const cleanOriginal = (originalUrl || '').split(/[?#]/)[0];
  if (cleanOriginal.toLowerCase().endsWith('.webp') || cleanOriginal.toLowerCase().endsWith('.svg')) {
    return originalUrl;
  }

  if (thumbnailUrl) {
    const cleanThumb = thumbnailUrl.split(/[?#]/)[0];
    if (cleanThumb.startsWith('/api/media/') && cleanThumb.includes('/thumbs/') && cleanThumb.toLowerCase().endsWith('.webp')) {
      return preserveFramingSuffix(cleanThumb.replace('/thumbs/', '/webp/'), originalUrl);
    }
  }

  return originalUrl;
}

/**
 * Indica se a URL aponta para uma imagem raster não-WebP local/S3 passível de conversão para WebP.
 */
export function isConvertibleLocalImageUrl(url?: string | null): boolean {
  if (!url) return false;
  const clean = url.split(/[?#]/)[0];
  if (!clean.startsWith('/api/media/') && !clean.startsWith('/api/uploads/')) return false;
  if (clean.toLowerCase().endsWith('.svg') || clean.toLowerCase().endsWith('.webp')) return false;
  return NON_WEBP_IMAGE_EXT_RE.test(clean);
}
