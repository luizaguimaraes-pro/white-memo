import { describe, it, expect } from 'vitest';
import {
  deriveStorageVariantKeys,
  extractS3KeyFromUrl,
  isConvertibleLocalImageUrl,
  legacyUploadUrlToS3BaseKey,
  preserveFramingSuffix,
  resolveDisplayImageUrl,
} from '../media-variants';

describe('Media Variants Helper (DRY)', () => {
  it('deriva thumbs e webp para chaves com /originals/, /assets/ e /capa/originals/', () => {
    expect(deriveStorageVariantKeys('acervos/2026/05/abc/originals/foto.jpg')).toEqual({
      thumbKey: 'acervos/2026/05/abc/thumbs/foto.webp',
      webpKey: 'acervos/2026/05/abc/webp/foto.webp',
      isSvg: false,
    });

    expect(deriveStorageVariantKeys('assets/item123/asset-999.jpg')).toEqual({
      thumbKey: 'assets/item123/thumbs/asset-999.webp',
      webpKey: 'assets/item123/webp/asset-999.webp',
      isSvg: false,
    });

    expect(deriveStorageVariantKeys('acervos/2026/05/abc/capa/originals/capa.png')).toEqual({
      thumbKey: 'acervos/2026/05/abc/capa/thumbs/capa.webp',
      webpKey: 'acervos/2026/05/abc/capa/webp/capa.webp',
      isSvg: false,
    });

    expect(deriveStorageVariantKeys('marca/logo.svg')).toEqual({
      thumbKey: 'marca/logo.svg',
      webpKey: undefined,
      isSvg: true,
    });
  });

  it('resolve display WebP automaticamente quando thumbnailUrl vem de /thumbs/*.webp', () => {
    const thumb = '/api/media/assets/item1/thumbs/foto.webp';
    const orig = '/api/media/assets/item1/foto.jpg';
    expect(resolveDisplayImageUrl(orig, thumb)).toBe('/api/media/assets/item1/webp/foto.webp');

    // Mantém originais já em .webp sem inventar subpasta inexistente
    expect(
      resolveDisplayImageUrl('/api/media/assets/item1/foto.webp', '/api/media/assets/item1/foto.webp'),
    ).toBe('/api/media/assets/item1/foto.webp');

    // Preserva #focal=x,y do enquadramento original
    expect(
      resolveDisplayImageUrl('/api/media/acervos/1/originals/a.jpg#focal=25,75&fit=cover', thumb),
    ).toBe('/api/media/assets/item1/webp/foto.webp#focal=25,75&fit=cover');
  });

  it('identifica imagens locais/S3 elegíveis para conversão e extrai chaves S3/legacy corretamente', () => {
    expect(extractS3KeyFromUrl('/api/media/assets/1/a.jpg#focal=10,20')).toBe('assets/1/a.jpg');
    expect(legacyUploadUrlToS3BaseKey('/api/uploads/1794-foto.jpg')).toBe('legacy/1794-foto.jpg');
    expect(preserveFramingSuffix('/api/media/x.webp', '/api/uploads/x.jpg#focal=10,90')).toBe(
      '/api/media/x.webp#focal=10,90',
    );
    expect(isConvertibleLocalImageUrl('/api/uploads/1794-foto.jpg')).toBe(true);
    expect(isConvertibleLocalImageUrl('/api/media/assets/1/foto.webp')).toBe(false);
    expect(isConvertibleLocalImageUrl('/api/media/marca/logo.svg')).toBe(false);
    expect(isConvertibleLocalImageUrl('/api/media/acervos/1/doc.pdf')).toBe(false);
  });
});
