import { describe, it, expect } from 'vitest';
import {
  crc32,
  sanitizeZipSegment,
  deduplicateZipPath,
  buildZipBytes,
  createZipBlob,
} from '../zip-builder';

describe('zip-builder', () => {
  it('calcula o CRC-32 IEEE 802.3 padrão corretamente ("123456789" -> 0xCBF43926)', () => {
    const data = new TextEncoder().encode('123456789');
    expect(crc32(data)).toBe(0xcbf43926);
  });

  it('sanitiza caracteres inválidos em segmentos de caminho e evita nomes vazios', () => {
    expect(sanitizeZipSegment('Relatório: 1988/1989? *Final*')).toBe('Relatório_ 1988_1989_ _Final_');
    expect(sanitizeZipSegment('...')).toBe('arquivo');
  });

  it('desduplica caminhos repetidos preservando extensão e pastas', () => {
    const used = new Set<string>();
    expect(deduplicateZipPath('Coleção A/foto.jpg', used)).toBe('Coleção A/foto.jpg');
    expect(deduplicateZipPath('Coleção A/foto.jpg', used)).toBe('Coleção A/foto-2.jpg');
    expect(deduplicateZipPath('Coleção A/foto.jpg', used)).toBe('Coleção A/foto-3.jpg');
  });

  it('gera um arquivo PKZIP válido com Local File Header, Central Directory e EOCD', () => {
    const contentA = new TextEncoder().encode('Conteúdo do arquivo A');
    const contentB = new TextEncoder().encode('Conteúdo do arquivo B');

    const zipBytes = buildZipBytes([
      { name: 'Pasta 1/documento.txt', data: contentA },
      { name: 'Pasta 1/documento.txt', data: contentB },
    ]);

    const view = new DataView(zipBytes.buffer);
    // Assinatura Local File Header (0x04034b50)
    expect(view.getUint32(0, true)).toBe(0x04034b50);

    // Assinatura End of Central Directory nos últimos 22 bytes (0x06054b50)
    const eocdOffset = zipBytes.length - 22;
    expect(view.getUint32(eocdOffset, true)).toBe(0x06054b50);
    // Total de entradas no Central Directory = 2
    expect(view.getUint16(eocdOffset + 10, true)).toBe(2);

    const blob = createZipBlob([{ name: 'teste.txt', data: contentA }]);
    expect(blob.type).toBe('application/zip');
    expect(blob.size).toBeGreaterThan(contentA.length);
  });
});

