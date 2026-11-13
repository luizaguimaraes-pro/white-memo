/**
 * Utilitário de parsing e validação de cabeçalhos HTTP Range (RFC 7233 / RFC 9110).
 *
 * Suporta os seguintes formatos de especificação de faixa:
 * 1. Range explícito: bytes=500-999
 * 2. Range aberto/prefixo: bytes=500- (do byte 500 até o final do arquivo)
 * 3. Range sufixo (usado pelo Chrome PDF Viewer e players multimídia): bytes=-1024 (os últimos 1024 bytes)
 */
export interface ByteRange {
  start: number;
  end: number;
  chunkSize: number;
}

export type ParseRangeResult =
  | { type: 'range'; range: ByteRange }
  | { type: 'none' }
  | { type: 'unsatisfiable' };

export function parseHttpRange(
  rangeHeader: string | null | undefined,
  fileSize: number
): ParseRangeResult {
  if (!rangeHeader || !rangeHeader.trim().startsWith('bytes=')) {
    return { type: 'none' };
  }

  if (fileSize <= 0) {
    return { type: 'unsatisfiable' };
  }

  // Remove o prefixo "bytes="
  let rawSpec = rangeHeader.trim().slice(6).trim();

  // Se múltiplos ranges forem enviados separados por vírgula (ex: bytes=0-100, 200-300),
  // processamos o primeiro para compatibilidade com streaming simples
  if (rawSpec.includes(',')) {
    rawSpec = rawSpec.split(',')[0].trim();
  }

  const parts = rawSpec.split('-');
  if (parts.length !== 2) {
    return { type: 'unsatisfiable' };
  }

  const rawStart = parts[0].trim();
  const rawEnd = parts[1].trim();

  let start: number;
  let end: number;

  if (rawStart === '') {
    // Suffix range: bytes=-N (os últimos N bytes do arquivo)
    const suffixLength = parseInt(rawEnd, 10);
    if (isNaN(suffixLength) || suffixLength <= 0) {
      return { type: 'unsatisfiable' };
    }
    start = Math.max(0, fileSize - suffixLength);
    end = fileSize - 1;
  } else if (rawEnd === '') {
    // Prefix range: bytes=N- (do byte N até o final do arquivo)
    start = parseInt(rawStart, 10);
    if (isNaN(start) || start < 0) {
      return { type: 'unsatisfiable' };
    }
    end = fileSize - 1;
  } else {
    // Explicit range: bytes=N-M
    start = parseInt(rawStart, 10);
    end = parseInt(rawEnd, 10);
    if (isNaN(start) || isNaN(end) || start < 0) {
      return { type: 'unsatisfiable' };
    }
  }

  if (start >= fileSize || start > end) {
    return { type: 'unsatisfiable' };
  }

  // Garante que o fim não ultrapassa o tamanho do arquivo
  end = Math.min(end, fileSize - 1);
  const chunkSize = end - start + 1;

  return {
    type: 'range',
    range: {
      start,
      end,
      chunkSize,
    },
  };
}
