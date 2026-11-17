import 'server-only';
import { createHash } from 'node:crypto';
import { unlink } from 'node:fs/promises';
import path from 'node:path';
import { MediaType } from '@/generated/prisma';

export const MAX_FILE_BYTES = 25 * 1024 * 1024; // 25 MB

/** Tipos aceitos, mapeados para o tipo de mídia do acervo. */
const ACCEPTED: Readonly<Record<string, MediaType>> = {
  'image/jpeg': MediaType.IMAGEM,
  'image/png': MediaType.IMAGEM,
  'image/webp': MediaType.IMAGEM,
  'image/avif': MediaType.IMAGEM,
  'image/gif': MediaType.IMAGEM,
  'image/svg+xml': MediaType.IMAGEM,
  'image/tiff': MediaType.IMAGEM,
  'application/pdf': MediaType.DOCUMENTO,
  'application/msword': MediaType.DOCUMENTO,
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': MediaType.DOCUMENTO,
  'text/plain': MediaType.DOCUMENTO,
  'video/mp4': MediaType.VIDEO,
  'video/webm': MediaType.VIDEO,
  'video/quicktime': MediaType.VIDEO,
  'video/x-msvideo': MediaType.VIDEO,
  'video/avi': MediaType.VIDEO,
  'video/msvideo': MediaType.VIDEO,
  'video/mpeg': MediaType.VIDEO,
  'video/ogg': MediaType.VIDEO,
  'video/x-matroska': MediaType.VIDEO,
  'video/x-m4v': MediaType.VIDEO,
  'audio/mpeg': MediaType.AUDIO,
  'audio/wav': MediaType.AUDIO,
  'audio/ogg': MediaType.AUDIO,
  'audio/mp4': MediaType.AUDIO,
} as const satisfies Record<string, MediaType>;

export const ACCEPT_ATTRIBUTE = Object.keys(ACCEPTED).join(',');

export function mediaTypeOf(mimeType: string): MediaType | null {
  return ACCEPTED[mimeType] ?? null;
}

const EXTENSION: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
  'image/tiff': 'tif',
  'application/pdf': 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'text/plain': 'txt',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
  'video/x-msvideo': 'avi',
  'video/avi': 'avi',
  'video/msvideo': 'avi',
  'video/mpeg': 'mpg',
  'video/ogg': 'ogv',
  'video/x-matroska': 'mkv',
  'video/x-m4v': 'm4v',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'audio/ogg': 'ogg',
  'audio/mp4': 'm4a',
};

import { PutObjectCommand, DeleteObjectCommand, DeleteObjectsCommand } from '@aws-sdk/client-s3';
import { s3Client, BUCKET_NAME, getBucketName } from '@/lib/storage/s3-client';
import { logger } from '@/lib/logger';
import { mediaQueue } from '@/lib/queue/media-queue';
import { validateSafeExternalUrl } from '@/lib/security/ssrf-guard';
import {
  StorageFolder,
  MediaVariant,
  S3MetadataKey,
  type StoredFile,
  type UploadRejection,
  type StorageFolderInput,
} from '@/lib/storage/contracts';
import { buildStorageKey, generateStorageId } from '@/lib/storage/path-builder';

export { StorageFolder, MediaVariant, S3MetadataKey };
export type { StoredFile, UploadRejection, StorageFolderInput };

export const UPLOAD_ROOT = path.join(process.cwd(), 'public', 'uploads');

const SIGNATURES: Array<{ mimeType: string; matches: (bytes: Uint8Array) => boolean }> = [
  { mimeType: 'image/jpeg', matches: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  {
    mimeType: 'image/png',
    matches: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  },
  {
    mimeType: 'image/gif',
    matches: (b) => b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46,
  },
  {
    mimeType: 'image/webp',
    matches: (b) =>
      b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
      b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50,
  },
  {
    mimeType: 'image/heic',
    matches: (b) =>
      b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70 &&
      ['heic', 'heix', 'hevc', 'mif1', 'msf1', 'heim'].includes(
        String.fromCharCode(b[8], b[9], b[10], b[11]),
      ),
  },
  { mimeType: 'application/pdf', matches: (b) => b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 },
];

/**
 * Confere o conteúdo contra o tipo declarado e aplica sanitização preventiva anti-XSS.
 */
function signatureMismatch(declared: string, bytes: Uint8Array): string | null {
  if (declared === 'image/svg+xml') {
    const text = Buffer.from(bytes).toString('utf-8', 0, Math.min(bytes.length, 65536));
    if (!text.toLowerCase().includes('<svg')) {
      return 'o conteúdo não é um arquivo SVG válido';
    }
    const dangerousPatterns = [
      /<script[\s>]/i,
      /javascript:/i,
      /\bon\w+\s*=/i,
      /<foreignObject[\s>]/i,
      /<iframe[\s>]/i,
      /<embed[\s>]/i,
      /<object[\s>]/i,
    ];
    for (const pattern of dangerousPatterns) {
      if (pattern.test(text)) {
        return 'o arquivo SVG contém scripts ou elementos executáveis proibidos por segurança';
      }
    }
    return null;
  }

  const expected = SIGNATURES.find((s) => s.mimeType === declared);
  if (!expected) return null;
  if (expected.matches(bytes)) return null;

  const actual = SIGNATURES.find((s) => s.matches(bytes));
  if (actual?.mimeType === 'image/heic') {
    return 'o arquivo é HEIC com extensão trocada — exporte como JPEG antes de enviar';
  }
  return mismatchMessage(declared, actual ?? null);
}

function mismatchMessage(declared: string, actual: { mimeType: string } | null): string {
  return `o conteúdo não corresponde a ${declared}${actual ? ` (parece ${actual.mimeType})` : ''}`;
}

/**
 * Grava os arquivos aceitos no MinIO (bucket privado) organizados por pasta contextual
 * (ex: 'personalidades', 'colecoes', 'acervos', 'marca', etc.).
 * Gera derivadas de exibição (thumbnails WebP) e emite logs estruturados com Pino.
 */
export async function storeFiles(
  files: File[],
  folderCategory: StorageFolderInput = StorageFolder.ACERVOS,
  options: { fileId?: string; date?: Date; subCategory?: string; slug?: string; maxBytes?: number } = {},
): Promise<{
  stored: StoredFile[];
  rejected: UploadRejection[];
}> {
  const stored: StoredFile[] = [];
  const rejected: UploadRejection[] = [];
  const maxBytes = options.maxBytes ?? MAX_FILE_BYTES;

  for (const [index, file] of files.entries()) {
    if (!file || file.size === 0) continue;

    const mediaType = mediaTypeOf(file.type);
    if (!mediaType) {
      rejected.push({ fileName: file.name, reason: `formato não aceito (${file.type || 'desconhecido'})` });
      logger.warn({ file: file.name, type: file.type }, '[Storage] Arquivo rejeitado: formato não aceito');
      continue;
    }
    if (file.size > maxBytes) {
      const mb = (file.size / 1024 / 1024).toFixed(1);
      const limitMb = (maxBytes / 1024 / 1024).toFixed(0);
      rejected.push({ fileName: file.name, reason: `${mb} MB excede o limite de ${limitMb} MB` });
      logger.warn({ file: file.name, sizeBytes: file.size }, '[Storage] Arquivo rejeitado: limite excedido');
      continue;
    }

    const bytes = Buffer.from(await file.arrayBuffer());

    const mismatch = signatureMismatch(file.type, bytes);
    if (mismatch) {
      rejected.push({ fileName: file.name, reason: mismatch });
      logger.warn({ file: file.name, reason: mismatch }, '[Storage] Arquivo rejeitado: assinatura inválida');
      continue;
    }

    const ext = EXTENSION[file.type] ?? 'bin';
    const fileId = options.fileId || generateStorageId();
    const objectKey = buildStorageKey(folderCategory, {
      fileId,
      originalName: file.name,
      ext,
      date: options.date,
      subCategory: options.subCategory,
      slug: options.slug,
      variant: MediaVariant.MASTER,
    });
    const checksum = createHash('sha256').update(bytes).digest('hex');

    const savedUrl = `/api/media/${objectKey}`;
    let thumbnailUrl: string | undefined = undefined;
    let displayUrl: string | undefined = undefined;
    let width: number | undefined = undefined;
    let height: number | undefined = undefined;

    try {
      // 1. Salvar o Master Original no MinIO (S3 Client) com metadados
      await s3Client.send(
        new PutObjectCommand({
          Bucket: getBucketName(),
          Key: objectKey,
          Body: bytes,
          ContentType: file.type,
          ContentLength: file.size,
          Metadata: {
            [S3MetadataKey.ORIGINAL_FILENAME]: encodeURIComponent(file.name),
            [S3MetadataKey.FOLDER_CATEGORY]: folderCategory,
            [S3MetadataKey.CHECKSUM_SHA256]: checksum,
            [S3MetadataKey.MEDIA_TYPE]: mediaType,
            [S3MetadataKey.VARIANT]: MediaVariant.MASTER,
            [S3MetadataKey.UPLOADED_AT]: new Date().toISOString(),
          },
        }),
      );

      // 2. Se for imagem, gerar derivadas WebP (thumbnail 480px + display 1920px) via pipeline
      if (mediaType === MediaType.IMAGEM) {
        const derivative = await mediaQueue.processImmediately(
          bytes,
          objectKey,
          folderCategory,
          file.name
        );
        if (derivative) {
          thumbnailUrl = derivative.thumbnailUrl;
          displayUrl = derivative.displayUrl;
          width = derivative.width;
          height = derivative.height;
        }
      }

      logger.info(
        {
          key: objectKey,
          fileId,
          originalName: file.name,
          category: folderCategory,
          sizeBytes: file.size,
          checksum,
        },
        '[Storage] Arquivo gravado com sucesso no MinIO'
      );

      stored.push({
        fileId,
        url: savedUrl,
        thumbnailUrl: thumbnailUrl ?? (mediaType === MediaType.IMAGEM ? savedUrl : undefined),
        displayUrl: displayUrl ?? (mediaType === MediaType.IMAGEM ? savedUrl : undefined),
        fileName: file.name,
        originalName: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
        checksum,
        mediaType,
        width,
        height,
        index,
      });
    } catch (s3Error: unknown) {
      const errorMsg = s3Error instanceof Error ? s3Error.message : 'falha de comunicação com o bucket S3';
      logger.error(
        { err: errorMsg, key: objectKey, file: file.name },
        '[Storage] Falha ao gravar arquivo no bucket S3'
      );
      rejected.push({
        fileName: file.name,
        reason: `falha ao gravar no bucket de armazenamento: ${errorMsg}`,
      });
    }
  }

  return { stored, rejected };
}

/**
 * Grava a imagem de capa especificamente dentro da subpasta `capa/` do documento correspondente:
 * `acervos/{ano}/{mes}/{targetFileId}/capa/originals/{nome}` e gera sua miniatura em `capa/thumbs/`.
 */
export async function storeDocumentCover(
  coverFile: File,
  targetFileId: string,
  folderCategory: StorageFolderInput = StorageFolder.ACERVOS,
  date?: Date,
): Promise<{
  stored: StoredFile | null;
  rejection?: UploadRejection;
}> {
  if (!coverFile || coverFile.size === 0) {
    return { stored: null };
  }

  const mediaType = mediaTypeOf(coverFile.type);
  if (mediaType !== MediaType.IMAGEM) {
    return {
      stored: null,
      rejection: {
        fileName: coverFile.name,
        reason: 'a capa do documento precisa ser uma imagem (JPEG, PNG, WebP, AVIF)',
      },
    };
  }

  if (coverFile.size > MAX_FILE_BYTES) {
    const mb = (coverFile.size / 1024 / 1024).toFixed(1);
    return {
      stored: null,
      rejection: {
        fileName: coverFile.name,
        reason: `${mb} MB excede o limite de 25 MB`,
      },
    };
  }

  const bytes = Buffer.from(await coverFile.arrayBuffer());
  const mismatch = signatureMismatch(coverFile.type, bytes);
  if (mismatch) {
    return {
      stored: null,
      rejection: { fileName: coverFile.name, reason: mismatch },
    };
  }

  const ext = EXTENSION[coverFile.type] ?? 'jpg';
  const objectKey = buildStorageKey(folderCategory, {
    fileId: targetFileId,
    originalName: coverFile.name,
    ext,
    date,
    variant: MediaVariant.DOC_COVER,
  });
  const checksum = createHash('sha256').update(bytes).digest('hex');

  const savedUrl = `/api/media/${objectKey}`;
  let thumbnailUrl: string | undefined = undefined;
  let width: number | undefined = undefined;
  let height: number | undefined = undefined;

  try {
    await s3Client.send(
      new PutObjectCommand({
        Bucket: BUCKET_NAME,
        Key: objectKey,
        Body: bytes,
        ContentType: coverFile.type,
        ContentLength: coverFile.size,
        Metadata: {
          [S3MetadataKey.ORIGINAL_FILENAME]: encodeURIComponent(coverFile.name),
          [S3MetadataKey.FOLDER_CATEGORY]: folderCategory,
          [S3MetadataKey.CHECKSUM_SHA256]: checksum,
          [S3MetadataKey.MEDIA_TYPE]: MediaType.IMAGEM,
          [S3MetadataKey.VARIANT]: MediaVariant.DOC_COVER,
          [S3MetadataKey.PARENT_MASTER_KEY]: targetFileId,
          [S3MetadataKey.UPLOADED_AT]: new Date().toISOString(),
        },
      }),
    );

    const derivative = await mediaQueue.processImmediately(
      bytes,
      objectKey,
      folderCategory,
      coverFile.name,
    );
    let displayUrl: string | undefined = undefined;
    if (derivative) {
      thumbnailUrl = derivative.thumbnailUrl;
      displayUrl = derivative.displayUrl;
      width = derivative.width;
      height = derivative.height;
    }

    logger.info(
      {
        key: objectKey,
        fileId: targetFileId,
        coverName: coverFile.name,
      },
      '[Storage] Imagem de capa do documento gravada na subpasta capa/'
    );

    return {
      stored: {
        fileId: targetFileId,
        url: savedUrl,
        thumbnailUrl: thumbnailUrl ?? savedUrl,
        displayUrl: displayUrl ?? savedUrl,
        fileName: coverFile.name,
        originalName: coverFile.name,
        mimeType: coverFile.type,
        sizeBytes: coverFile.size,
        checksum,
        mediaType: MediaType.IMAGEM,
        width,
        height,
        index: 0,
      },
    };
  } catch (s3Error: unknown) {
    const errorMsg = s3Error instanceof Error ? s3Error.message : 'falha de comunicação com o bucket S3';
    logger.error(
      { err: errorMsg, key: objectKey, file: coverFile.name },
      '[Storage] Falha ao gravar imagem de capa no bucket S3'
    );
    return {
      stored: null,
      rejection: {
        fileName: coverFile.name,
        reason: `falha ao gravar no bucket de armazenamento: ${errorMsg}`,
      },
    };
  }
}

/** Remove o arquivo e todas as suas derivadas do MinIO ou do disco local. */
export async function deleteStoredFile(url: string) {
  if (!url) return;

  // Extrair URL limpa (sem query params de framing como ?fp=0.5,0.5&fit=cover)
  const cleanUrl = url.split('?')[0].trim();
  if (!cleanUrl) return;

  // Se for URL servida via MinIO Proxy (/api/media/...)
  if (cleanUrl.startsWith('/api/media/')) {
    const key = cleanUrl.replace(/^\/api\/media\//, '');
    try {
      const keysToDelete = new Set<string>();
      keysToDelete.add(key);

      // 1. Se for um master em originals/, excluir suas derivadas diretas (thumbs e webp)
      if (key.includes('/originals/')) {
        keysToDelete.add(key.replace('/originals/', '/thumbs/').replace(/\.[^.]+$/, '.webp'));
        keysToDelete.add(key.replace('/originals/', '/webp/').replace(/\.[^.]+$/, '.webp'));
      }

      // 2. Se for um thumbnail em /thumbs/, excluir também em /originals/ e /webp/
      if (key.includes('/thumbs/')) {
        keysToDelete.add(key.replace('/thumbs/', '/webp/'));
        const origPrefix = key.replace('/thumbs/', '/originals/').replace(/\.webp$/, '');
        for (const ext of ['.jpg', '.jpeg', '.png', '.webp', '.pdf', '.tif', '.tiff', '.mp4', '.mov']) {
          keysToDelete.add(`${origPrefix}${ext}`);
        }
      }

      // 3. Se for documento com capa em /capa/, excluir derivados da capa
      if (key.includes('/capa/')) {
        keysToDelete.add(key.replace('/capa/originals/', '/capa/thumbs/').replace(/\.[^.]+$/, '.webp'));
        keysToDelete.add(key.replace('/capa/originals/', '/capa/webp/').replace(/\.[^.]+$/, '.webp'));
      }

      // 4. Se for imagem da home em home/{subCategory}/... ou marca/logos/
      if (key.startsWith('home/')) {
        const parts = key.split('/');
        if (parts.length === 3 && parts[1] !== 'thumbs' && parts[1] !== 'webp') {
          const sub = parts[1];
          const fileName = parts[2];
          const base = fileName.replace(/\.[^.]+$/, '');
          keysToDelete.add(`home/${sub}/thumbs/${base}.webp`);
          keysToDelete.add(`home/${sub}/webp/${base}.webp`);
        } else if (parts.length === 4 && (parts[2] === 'thumbs' || parts[2] === 'webp')) {
          const sub = parts[1];
          const fileName = parts[3];
          const base = fileName.replace(/\.[^.]+$/, '');
          for (const ext of ['.webp', '.png', '.jpg', '.jpeg', '.svg', '.gif']) {
            keysToDelete.add(`home/${sub}/${base}${ext}`);
          }
          keysToDelete.add(`home/${sub}/thumbs/${base}.webp`);
          keysToDelete.add(`home/${sub}/webp/${base}.webp`);
        }
      }
      if (key.startsWith('marca/logos/')) {
        const fileName = key.replace('marca/logos/', '');
        keysToDelete.add(`marca/logos/thumbs/${fileName.replace(/\.[^.]+$/, '.webp')}`);
        keysToDelete.add(`marca/logos/webp/${fileName.replace(/\.[^.]+$/, '.webp')}`);
      }

      // 5. Se for capa geral legada como colecoes/geral/... ou grupos/geral/...
      if (key.includes('/geral/')) {
        keysToDelete.add(key.replace('/geral/', '/geral/thumbs/').replace(/\.[^.]+$/, '.webp'));
        keysToDelete.add(key.replace('/geral/', '/geral/webp/').replace(/\.[^.]+$/, '.webp'));
      }

      const bucket = getBucketName();
      if (keysToDelete.size === 1) {
        await s3Client.send(
          new DeleteObjectCommand({
            Bucket: bucket,
            Key: key,
          }),
        );
      } else {
        const objects = Array.from(keysToDelete).map((Key) => ({ Key }));
        await s3Client.send(
          new DeleteObjectsCommand({
            Bucket: bucket,
            Delete: {
              Objects: objects,
              Quiet: true,
            },
          }),
        );
      }

      logger.info(
        { key, totalKeys: keysToDelete.size },
        '[Storage] Objeto e derivadas removidos do MinIO com sucesso',
      );
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      logger.warn({ err: errMsg, key }, '[Storage] Não foi possível remover o objeto do MinIO');
    }
    return;
  }

  // Se for URL local legada (/uploads/...)
  if (cleanUrl.startsWith('/uploads/')) {
    try {
      await unlink(path.join(process.cwd(), 'public', cleanUrl.replace(/^\//, '')));
      logger.info({ url: cleanUrl }, '[Storage] Arquivo local removido');
    } catch {
      // Arquivo já removido ou inexistente
    }
  }
}

/**
 * Baixa uma imagem a partir de uma URL externa HTTP/HTTPS com proteção ativa contra SSRF
 * e a converte em File/Blob para ser persistida diretamente no Bucket de armazenamento.
 */
export async function downloadExternalImage(url: string): Promise<File | null> {
  try {
    const trimmed = url.trim();
    if (!trimmed) return null;

    const safeCheck = await validateSafeExternalUrl(trimmed);
    if (!safeCheck.safe || !safeCheck.url) {
      logger.warn(
        { url: trimmed, reason: safeCheck.error },
        '[Uploads] Download externo bloqueado por política de segurança SSRF',
      );
      return null;
    }

    const parsed = safeCheck.url;

    const res = await fetch(parsed.toString(), {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
      },
      signal: AbortSignal.timeout(20000),
    });

    if (!res.ok) return null;

    const rawContentType = res.headers.get('content-type') || 'image/jpeg';
    const contentType = rawContentType.split(';')[0].trim().toLowerCase();

    const pathname = parsed.pathname;
    let fileName = pathname.split('/').filter(Boolean).pop() || 'imagem.png';
    fileName = fileName.split('?')[0].split('#')[0];
    try {
      fileName = decodeURIComponent(fileName);
    } catch {
      // Ignora erro de decode
    }

    const arrayBuffer = await res.arrayBuffer();
    if (arrayBuffer.byteLength === 0 || arrayBuffer.byteLength > MAX_FILE_BYTES) {
      return null;
    }

    const buffer = Buffer.from(arrayBuffer);

    let mime = contentType;
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      mime = 'image/jpeg';
    } else if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
      mime = 'image/png';
    } else if (buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46) {
      mime = 'image/gif';
    } else if (
      buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46 &&
      buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50
    ) {
      mime = 'image/webp';
    } else if (buffer.subarray(0, 512).toString('utf-8').trim().toLowerCase().includes('<svg')) {
      mime = 'image/svg+xml';
      const svgText = buffer.toString('utf-8', 0, Math.min(buffer.length, 65536));
      if (/<script[\s>]|javascript:|\bon\w+\s*=|foreignObject/i.test(svgText)) {
        logger.warn({ url: trimmed }, '[Uploads] Imagem externa SVG continha scripts executáveis — descartada');
        return null;
      }
    } else if (!mime.startsWith('image/')) {
      if (/\.png$/i.test(fileName)) mime = 'image/png';
      else if (/\.webp$/i.test(fileName)) mime = 'image/webp';
      else if (/\.gif$/i.test(fileName)) mime = 'image/gif';
      else if (/\.svg$/i.test(fileName)) mime = 'image/svg+xml';
      else mime = 'image/jpeg';
    }

    if (!/\.(jpg|jpeg|png|webp|avif|gif|svg)$/i.test(fileName)) {
      const ext = EXTENSION[mime] || 'png';
      fileName = `${fileName.replace(/\.[^.]+$/, '')}.${ext}`;
    }

    return new File([buffer], fileName, { type: mime });
  } catch (err) {
    logger.warn({ err: (err as Error)?.message, url }, '[Uploads] Falha ao baixar imagem de URL externa');
    return null;
  }
}

