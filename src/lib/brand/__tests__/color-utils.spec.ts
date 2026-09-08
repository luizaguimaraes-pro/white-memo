import { describe, it, expect } from 'vitest';
import { normalizeHexColor, resolveBrandColor } from '../color-utils';

describe('normalizeHexColor (Conversor dinâmico para Excel XML)', () => {
  it('mantém cores hexadecimais válidas de 6 dígitos em caixa alta', () => {
    expect(normalizeHexColor('#2563eb')).toBe('#2563EB');
    expect(normalizeHexColor('#8b0000')).toBe('#8B0000');
    expect(normalizeHexColor('#0B3D2E')).toBe('#0B3D2E');
  });

  it('expande hexadecimais de 3 dígitos para 6 dígitos', () => {
    expect(normalizeHexColor('#abc')).toBe('#AABBCC');
    expect(normalizeHexColor('#f00')).toBe('#FF0000');
  });

  it('converte notações rgb para hexadecimal de 6 dígitos', () => {
    expect(normalizeHexColor('rgb(37, 99, 235)')).toBe('#2563EB');
    expect(normalizeHexColor('rgba(11, 61, 46, 1)')).toBe('#0B3D2E');
  });

  it('retorna fallback neutro (#1E293B) quando valor for inválido ou vazio', () => {
    expect(normalizeHexColor('')).toBe('#1E293B');
    expect(normalizeHexColor(null)).toBe('#1E293B');
    expect(normalizeHexColor('invalido')).toBe('#1E293B');
  });
});

describe('resolveBrandColor (Resolução dinâmica white-label)', () => {
  it('respeita cor explícita fornecida pelo tenant', () => {
    expect(resolveBrandColor('#FFD400')).toBe('#FFD400');
    expect(resolveBrandColor('rgb(139, 0, 0)')).toBe('#8B0000');
  });

  it('cai no fallback neutro elegante quando não fornecida e sem DOM', () => {
    expect(resolveBrandColor(undefined)).toBe('#1E293B');
  });
});
