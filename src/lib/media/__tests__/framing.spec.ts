import { describe, it, expect } from 'vitest';
import {
  parseMediaFraming,
  stringifyMediaFraming,
  encodeFramingValue,
  decodeFramingValue,
  sanitizeLocalMediaUrl,
} from '@/lib/media/framing';

describe('Media Framing & Focal Point', () => {
  it('decodifica valores padrão quando a URL não possui parâmetros', () => {
    const framing = parseMediaFraming('/api/media/colecoes/foto.jpg');
    expect(framing.cleanUrl).toBe('/api/media/colecoes/foto.jpg');
    expect(framing.focalPoint).toEqual({ x: 50, y: 50 });
    expect(framing.fitMode).toBe('cover');
    expect(framing.style.objectPosition).toBe('50% 50%');
    expect(framing.style.objectFit).toBe('cover');
  });

  it('normaliza URLs com prefixo de domínio absoluto local para caminho relativo', () => {
    expect(
      sanitizeLocalMediaUrl('http://localhost:3000/api/media/acervos/foto.png'),
    ).toBe('/api/media/acervos/foto.png');
    expect(
      sanitizeLocalMediaUrl('http://192.168.3.129:3000/api/media/acervos/foto.png?focal=30,20'),
    ).toBe('/api/media/acervos/foto.png?focal=30,20');
    expect(
      parseMediaFraming('http://localhost:3000/api/media/acervos/foto.png').cleanUrl,
    ).toBe('/api/media/acervos/foto.png');
  });

  it('decodifica parâmetros de ponto focal e fitMode', () => {
    const framing = parseMediaFraming('/api/media/colecoes/foto.jpg?focal=30,20&fit=contain');
    expect(framing.cleanUrl).toBe('/api/media/colecoes/foto.jpg');
    expect(framing.focalPoint).toEqual({ x: 30, y: 20 });
    expect(framing.fitMode).toBe('contain');
    expect(framing.style.objectPosition).toBe('30% 20%');
    expect(framing.style.objectFit).toBe('contain');
  });

  it('limita as coordenadas do ponto focal entre 0 e 100%', () => {
    const framing = parseMediaFraming('/api/media/colecoes/foto.jpg?focal=150,-20');
    expect(framing.focalPoint).toEqual({ x: 100, y: 0 });
    expect(framing.style.objectPosition).toBe('100% 0%');
  });

  it('serializa a URL com ponto focal e fitMode', () => {
    const url = stringifyMediaFraming(
      '/api/media/colecoes/foto.jpg',
      { x: 25, y: 75 },
      'contain'
    );
    expect(url).toBe('/api/media/colecoes/foto.jpg?focal=25%2C75&fit=contain');
  });

  it('omite parâmetros redundantes se for o padrão (50,50 e cover)', () => {
    const url = stringifyMediaFraming(
      '/api/media/colecoes/foto.jpg',
      { x: 50, y: 50 },
      'cover'
    );
    expect(url).toBe('/api/media/colecoes/foto.jpg');
  });

  it('codifica e decodifica strings compactas x,y:fitMode', () => {
    const encoded = encodeFramingValue({ x: 42, y: 88 }, 'contain');
    expect(encoded).toBe('42,88:contain');

    const decoded = decodeFramingValue('42,88:contain');
    expect(decoded.focalPoint).toEqual({ x: 42, y: 88 });
    expect(decoded.fitMode).toBe('contain');
  });
});

