/**
 * Construtor leve de arquivos PKZIP (.zip) no navegador/servidor sem dependências externas.
 *
 * Utiliza o método STORE (0 — sem recompressão, ideal para mídias como JPEG, PNG,
 * WebP, PDF, MP4 e MP3 que já possuem compressão nativa) com flag UTF-8 (bit 11 = 0x0800)
 * e cálculo de CRC-32 IEEE 802.3 padrão.
 */

export interface ZipEntryInput {
  /** Caminho/nome do arquivo dentro do .zip (ex.: "discurso.pdf" ou "Colecao/foto.jpg") */
  readonly name: string;
  /** Conteúdo binário do arquivo */
  readonly data: Uint8Array;
  /** Data de modificação opcional */
  readonly lastModified?: Date;
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

/** Calcula o CRC-32 IEEE 802.3 de um buffer de bytes. */
export function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc = CRC32_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/** Sanitiza um segmento de nome de arquivo ou pasta para uso seguro dentro de um .zip. */
export function sanitizeZipSegment(input: string, fallback = 'arquivo'): string {
  const cleaned = input
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+|\.+$/g, '');
  return cleaned || fallback;
}

/** Garante que não existam caminhos duplicados dentro do arquivo .zip. */
export function deduplicateZipPath(rawPath: string, usedPaths: Set<string>): string {
  const normalized = rawPath
    .split('/')
    .map((part) => sanitizeZipSegment(part))
    .filter(Boolean)
    .join('/');

  const basePath = normalized || 'arquivo';
  if (!usedPaths.has(basePath.toLowerCase())) {
    usedPaths.add(basePath.toLowerCase());
    return basePath;
  }

  const lastSlash = basePath.lastIndexOf('/');
  const dir = lastSlash >= 0 ? basePath.slice(0, lastSlash + 1) : '';
  const fileName = lastSlash >= 0 ? basePath.slice(lastSlash + 1) : basePath;
  const dotIdx = fileName.lastIndexOf('.');
  const stem = dotIdx > 0 ? fileName.slice(0, dotIdx) : fileName;
  const ext = dotIdx > 0 ? fileName.slice(dotIdx) : '';

  let counter = 2;
  while (true) {
    const candidate = `${dir}${stem}-${counter}${ext}`;
    if (!usedPaths.has(candidate.toLowerCase())) {
      usedPaths.add(candidate.toLowerCase());
      return candidate;
    }
    counter++;
  }
}

function toDosDateTime(date: Date): { dosTime: number; dosDate: number } {
  const year = Math.max(1980, Math.min(2107, date.getFullYear()));
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const seconds = Math.floor(date.getSeconds() / 2);

  const dosTime = ((hours & 0x1f) << 11) | ((minutes & 0x3f) << 5) | (seconds & 0x1f);
  const dosDate = (((year - 1980) & 0x7f) << 9) | ((month & 0x0f) << 5) | (day & 0x1f);
  return { dosTime, dosDate };
}

/**
 * Gera os bytes brutos de um arquivo PKZIP (.zip) válido a partir de uma lista de entradas.
 */
export function buildZipBytes(entries: readonly ZipEntryInput[]): Uint8Array {
  const encoder = new TextEncoder();
  const usedPaths = new Set<string>();

  const prepared = entries.map((entry) => {
    const safePath = deduplicateZipPath(entry.name, usedPaths);
    const nameBytes = encoder.encode(safePath);
    const data = entry.data;
    const checksum = crc32(data);
    const { dosTime, dosDate } = toDosDateTime(entry.lastModified ?? new Date());
    return {
      nameBytes,
      data,
      checksum,
      dosTime,
      dosDate,
    };
  });

  // Calcula o tamanho total do buffer final
  let localAreaSize = 0;
  let centralDirSize = 0;
  for (const item of prepared) {
    localAreaSize += 30 + item.nameBytes.length + item.data.length;
    centralDirSize += 46 + item.nameBytes.length;
  }
  const totalSize = localAreaSize + centralDirSize + 22;

  const output = new Uint8Array(totalSize);
  const view = new DataView(output.buffer);

  let localOffset = 0;
  const offsets: number[] = [];

  // 1. Local File Headers + File Data
  for (const item of prepared) {
    offsets.push(localOffset);

    view.setUint32(localOffset, 0x04034b50, true); // Local file header signature
    view.setUint16(localOffset + 4, 20, true); // Version needed to extract (2.0)
    view.setUint16(localOffset + 6, 0x0800, true); // General purpose bit flag (UTF-8)
    view.setUint16(localOffset + 8, 0, true); // Compression method (0 = STORE)
    view.setUint16(localOffset + 10, item.dosTime, true); // Last mod file time
    view.setUint16(localOffset + 12, item.dosDate, true); // Last mod file date
    view.setUint32(localOffset + 14, item.checksum, true); // CRC-32
    view.setUint32(localOffset + 18, item.data.length, true); // Compressed size
    view.setUint32(localOffset + 22, item.data.length, true); // Uncompressed size
    view.setUint16(localOffset + 26, item.nameBytes.length, true); // File name length
    view.setUint16(localOffset + 28, 0, true); // Extra field length

    output.set(item.nameBytes, localOffset + 30);
    output.set(item.data, localOffset + 30 + item.nameBytes.length);

    localOffset += 30 + item.nameBytes.length + item.data.length;
  }

  // 2. Central Directory Headers
  const centralDirOffset = localOffset;
  let cdCursor = centralDirOffset;

  for (let i = 0; i < prepared.length; i++) {
    const item = prepared[i];
    const headerOffset = offsets[i];

    view.setUint32(cdCursor, 0x02014b50, true); // Central directory file header signature
    view.setUint16(cdCursor + 4, 20, true); // Version made by
    view.setUint16(cdCursor + 6, 20, true); // Version needed to extract
    view.setUint16(cdCursor + 8, 0x0800, true); // General purpose bit flag (UTF-8)
    view.setUint16(cdCursor + 10, 0, true); // Compression method (0 = STORE)
    view.setUint16(cdCursor + 12, item.dosTime, true); // Last mod file time
    view.setUint16(cdCursor + 14, item.dosDate, true); // Last mod file date
    view.setUint32(cdCursor + 16, item.checksum, true); // CRC-32
    view.setUint32(cdCursor + 20, item.data.length, true); // Compressed size
    view.setUint32(cdCursor + 24, item.data.length, true); // Uncompressed size
    view.setUint16(cdCursor + 28, item.nameBytes.length, true); // File name length
    view.setUint16(cdCursor + 30, 0, true); // Extra field length
    view.setUint16(cdCursor + 32, 0, true); // File comment length
    view.setUint16(cdCursor + 34, 0, true); // Disk number start
    view.setUint16(cdCursor + 36, 0, true); // Internal file attributes
    view.setUint32(cdCursor + 38, 0, true); // External file attributes
    view.setUint32(cdCursor + 42, headerOffset, true); // Relative offset of local header

    output.set(item.nameBytes, cdCursor + 46);
    cdCursor += 46 + item.nameBytes.length;
  }

  // 3. End of Central Directory Record (EOCD)
  view.setUint32(cdCursor, 0x06054b50, true); // End of central dir signature
  view.setUint16(cdCursor + 4, 0, true); // Number of this disk
  view.setUint16(cdCursor + 6, 0, true); // Disk where central directory starts
  view.setUint16(cdCursor + 8, prepared.length, true); // Number of central directory records on this disk
  view.setUint16(cdCursor + 10, prepared.length, true); // Total number of central directory records
  view.setUint32(cdCursor + 12, centralDirSize, true); // Size of central directory (bytes)
  view.setUint32(cdCursor + 16, centralDirOffset, true); // Offset of start of central directory
  view.setUint16(cdCursor + 20, 0, true); // Comment length

  return output;
}

/**
 * Cria um Blob `application/zip` padrão a partir das entradas fornecidas.
 */
export function createZipBlob(entries: readonly ZipEntryInput[]): Blob {
  const bytes = buildZipBytes(entries);
  return new Blob([bytes.buffer as ArrayBuffer], { type: 'application/zip' });
}

