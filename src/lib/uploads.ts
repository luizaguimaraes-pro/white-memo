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
  /**
   * Posição do arquivo na lista recebida.
   *
   * Existe porque um lote parcialmente recusado quebra o alinhamento por
   * índice: quem chama tem uma legenda por arquivo enviado, e sem isto a
   * legenda do terceiro arquivo iria parar no quarto quando o segundo é
   * recusado. Casar por nome também não serve — dois arquivos podem ter o
   * mesmo nome.
   */
  index: number;
}

export interface UploadRejection {
  fileName: string;
  reason: string;
}

/**
 * Assinaturas de arquivo, para não acreditar no tipo que o navegador declara.
 *
 * O `file.type` vem do cliente e costuma ser adivinhado pela extensão. Um HEIC
 * renomeado para `.jpg` chega anunciado como `image/jpeg`, passa pelo
 * `ACCEPTED`, é gravado com extensão `.jpg` — e não abre em navegador nenhum.
 * Já aconteceu neste projeto: havia dois assim em `public/uploads`.
 *
 * A checagem é dos primeiros bytes, que é o que o formato realmente é.
 * Formatos fora desta tabela passam sem conferência: aqui o objetivo é pegar a
 * troca silenciosa de imagem, não validar todo tipo aceito.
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
    // `ftyp` no offset 4 cobre HEIC, HEIF e AVIF — a família ISO-BMFF.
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
 *
 * Devolve o motivo da recusa, ou `null` quando está tudo certo — inclusive
 * quando o formato não tem assinatura nesta tabela.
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

    // Conferência de conteúdo antes de gravar: o tipo declarado pelo navegador
    // não basta, e um arquivo que não abre é pior que um recusado — ele entra
    // no acervo e só aparece quebrado meses depois, na página pública.
    const mismatch = signatureMismatch(file.type, bytes);
    if (mismatch) {
      rejected.push({ fileName: file.name, reason: mismatch });
      continue;
    }

    await mkdir(folder, { recursive: true });

    // O nome no disco é gerado: o nome original vai para o banco, exibido ao
    // curador. Assim acento, espaço e barra no nome enviado não viram caminho
    // de arquivo — nem risco de escrita fora da pasta.
    const diskName = `${randomUUID()}.${EXTENSION[file.type] ?? 'bin'}`;
    await writeFile(path.join(folder, diskName), bytes);

    stored.push({
      url: `/uploads/${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${diskName}`,
      fileName: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
      mediaType,
      index,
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
