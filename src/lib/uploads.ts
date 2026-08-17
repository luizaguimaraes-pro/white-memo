import 'server-only';
import { randomUUID, createHash } from 'node:crypto';
import { mkdir, writeFile, unlink } from 'node:fs/promises';
import path from 'node:path';
import type { MediaType } from '@/generated/prisma';

/**
 * Armazenamento de mídia do acervo.
 *
 * Grava em `public/uploads/` no disco do servidor. É o suficiente para uma
 * instalação em VPS ou container com volume — que é como um centro de memória
 * costuma ser hospedado — e não exige o cliente contratar S3 no dia um.
 *
 * Limitação a declarar antes de vender: não funciona em hospedagem serverless
 * com disco efêmero (Vercel, Netlify). Nesse cenário este módulo é o único
 * ponto a trocar por um adaptador de object storage — nada além dele conhece o
 * sistema de arquivos.
 */

export const MAX_FILE_BYTES = 25 * 1024 * 1024; // 25 MB

/** Tipos aceitos, mapeados para o tipo de mídia do acervo. */
const ACCEPTED: Record<string, MediaType> = {
  'image/jpeg': 'IMAGEM',
  'image/png': 'IMAGEM',
  'image/webp': 'IMAGEM',
  'image/avif': 'IMAGEM',
  'image/gif': 'IMAGEM',
  'image/svg+xml': 'IMAGEM',
  'image/tiff': 'IMAGEM',
  'application/pdf': 'DOCUMENTO',
  'application/msword': 'DOCUMENTO',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'DOCUMENTO',
  'text/plain': 'DOCUMENTO',
  'video/mp4': 'VIDEO',
  'video/webm': 'VIDEO',
  'video/quicktime': 'VIDEO',
  'audio/mpeg': 'AUDIO',
  'audio/wav': 'AUDIO',
  'audio/ogg': 'AUDIO',
  'audio/mp4': 'AUDIO',
};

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
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'audio/ogg': 'ogg',
  'audio/mp4': 'm4a',
};

import { PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { s3Client, BUCKET_NAME } from '@/lib/storage/s3-client';

export type StorageFolder = 'personalidades' | 'colecoes' | 'grupos' | 'acervos' | 'marca' | 'geral' | 'home';

export const UPLOAD_ROOT = path.join(process.cwd(), 'public', 'uploads');

export interface StoredFile {
  url: string;
  fileName: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  checksum: string;
  mediaType: MediaType;
  /**
   * Posição do arquivo na lista recebida.
   */
  index: number;
}

export interface UploadRejection {
  fileName: string;
  reason: string;
}

/**
 * Assinaturas de arquivo, para não acreditar no tipo que o navegador declara.
 */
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
 * Confere o conteúdo contra o tipo declarado.
 */
function signatureMismatch(declared: string, bytes: Uint8Array): string | null {
  const expected = SIGNATURES.find((s) => s.mimeType === declared);
  if (!expected) return null;
  if (expected.matches(bytes)) return null;

  const actual = SIGNATURES.find((s) => s.matches(bytes));
  if (actual?.mimeType === 'image/heic') {
    return 'o arquivo é HEIC com extensão trocada — exporte como JPEG antes de enviar';
  }
  return `o conteúdo não corresponde a ${declared}${actual ? ` (parece ${actual.mimeType})` : ''}`;
}

/**
 * Grava os arquivos aceitos no MinIO (bucket privado) organizados por pasta contextual
 * (ex: 'personalidades', 'colecoes', 'acervos', 'marca', etc.).
 * Faz fallback para disco local caso o MinIO esteja inacessível.
 */
export async function storeFiles(
  files: File[],
  folderCategory: StorageFolder = 'acervos',
): Promise<{
  stored: StoredFile[];
  rejected: UploadRejection[];
}> {
  const stored: StoredFile[] = [];
  const rejected: UploadRejection[] = [];

  const now = new Date();
  const yearMonth = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}`;

  for (const [index, file] of files.entries()) {
    if (!file || file.size === 0) continue;

    const mediaType = mediaTypeOf(file.type);
    if (!mediaType) {
      rejected.push({ fileName: file.name, reason: `formato não aceito (${file.type || 'desconhecido'})` });
      continue;
    }
    if (file.size > MAX_FILE_BYTES) {
      const mb = (file.size / 1024 / 1024).toFixed(1);
      rejected.push({ fileName: file.name, reason: `${mb} MB excede o limite de 25 MB` });
      continue;
    }

    const bytes = Buffer.from(await file.arrayBuffer());

    const mismatch = signatureMismatch(file.type, bytes);
    if (mismatch) {
      rejected.push({ fileName: file.name, reason: mismatch });
      continue;
    }

    const ext = EXTENSION[file.type] ?? 'bin';
    const diskName = `${randomUUID()}.${ext}`;
    const objectKey = `${folderCategory}/${yearMonth}/${diskName}`;
    const checksum = createHash('sha256').update(bytes).digest('hex');

    let savedUrl = `/api/media/${objectKey}`;

    try {
      // 1. Salvar no MinIO (S3 Client) com metadados de objeto incorporados
      await s3Client.send(
        new PutObjectCommand({
          Bucket: BUCKET_NAME,
          Key: objectKey,
          Body: bytes,
          ContentType: file.type,
          ContentLength: file.size,
          Metadata: {
            'original-filename': encodeURIComponent(file.name),
            'folder-category': folderCategory,
            'checksum-sha256': checksum,
            'uploaded-at': new Date().toISOString(),
          },
        }),
      );
    } catch (s3Error) {
      console.warn(`[Storage] MinIO indisponível, aplicando fallback local para ${objectKey}:`, s3Error);
      
      // 2. Fallback: Gravação no disco local caso o MinIO esteja offline
      const localFolder = path.join(UPLOAD_ROOT, folderCategory, String(now.getFullYear()), String(now.getMonth() + 1).padStart(2, '0'));
      await mkdir(localFolder, { recursive: true });
      await writeFile(path.join(localFolder, diskName), bytes);
      savedUrl = `/uploads/${folderCategory}/${yearMonth}/${diskName}`;
    }

    stored.push({
      url: savedUrl,
      fileName: file.name,
      originalName: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
      checksum,
      mediaType,
      index,
    });
  }

  return { stored, rejected };
}

/** Remove o arquivo do MinIO ou do disco local. */
export async function deleteStoredFile(url: string) {
  if (!url) return;

  // Se for URL servida via MinIO Proxy (/api/media/...)
  if (url.startsWith('/api/media/')) {
    const key = url.replace('/api/media/', '');
    try {
      await s3Client.send(
        new DeleteObjectCommand({
          Bucket: BUCKET_NAME,
          Key: key,
        }),
      );
    } catch (err) {
      console.warn(`[Storage] Não foi possível remover o objeto do MinIO (${key}):`, err);
    }
    return;
  }

  // Se for URL local legada (/uploads/...)
  if (url.startsWith('/uploads/')) {
    try {
      await unlink(path.join(process.cwd(), 'public', url.replace(/^\//, '')));
    } catch {
      // Arquivo já removido ou inexistente
    }
  }
}
