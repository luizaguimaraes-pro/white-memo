import 'server-only';
import { randomUUID } from 'node:crypto';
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

const UPLOAD_ROOT = path.join(process.cwd(), 'public', 'uploads');

export interface StoredFile {
  url: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  mediaType: MediaType;
}

export interface UploadRejection {
  fileName: string;
  reason: string;
}

/**
 * Grava os arquivos aceitos e devolve os rejeitados com o motivo.
 *
 * Um envio parcialmente inválido não derruba o lote inteiro: quem está
 * catalogando trinta digitalizações não pode perder as vinte e nove boas por
 * causa de uma. Os rejeitados voltam nomeados para correção.
 */
export async function storeFiles(files: File[]): Promise<{
  stored: StoredFile[];
  rejected: UploadRejection[];
}> {
  const stored: StoredFile[] = [];
  const rejected: UploadRejection[] = [];

  const now = new Date();
  const folder = path.join(UPLOAD_ROOT, String(now.getFullYear()), String(now.getMonth() + 1).padStart(2, '0'));

  for (const file of files) {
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

    await mkdir(folder, { recursive: true });

    // O nome no disco é gerado: o nome original vai para o banco, exibido ao
    // curador. Assim acento, espaço e barra no nome enviado não viram caminho
    // de arquivo — nem risco de escrita fora da pasta.
    const diskName = `${randomUUID()}.${EXTENSION[file.type] ?? 'bin'}`;
    const bytes = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(folder, diskName), bytes);

    stored.push({
      url: `/uploads/${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${diskName}`,
      fileName: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
      mediaType,
    });
  }

  return { stored, rejected };
}

/** Remove o arquivo do disco. Falha silenciosa: o registro já saiu do banco. */
export async function deleteStoredFile(url: string) {
  if (!url.startsWith('/uploads/')) return;
  try {
    await unlink(path.join(process.cwd(), 'public', url.replace(/^\//, '')));
  } catch {
    // Arquivo já removido ou movido — não há o que reconciliar.
  }
}
