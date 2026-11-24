import { describe, it, expect } from 'vitest';
import { sanitizeRedirectUrl } from '../navigation';

describe('sanitizeRedirectUrl', () => {
  it('permite rotas relativas internas válidas', () => {
    expect(sanitizeRedirectUrl('/admin', '/')).toBe('/admin');
    expect(sanitizeRedirectUrl('/admin/itens/123', '/')).toBe('/admin/itens/123');
    expect(sanitizeRedirectUrl('/colecoes?ordem=recente', '/')).toBe('/colecoes?ordem=recente');
  });

  it('retorna fallback quando target é nulo, vazio ou indefinido', () => {
    expect(sanitizeRedirectUrl(null, '/fallback')).toBe('/fallback');
    expect(sanitizeRedirectUrl(undefined, '/fallback')).toBe('/fallback');
    expect(sanitizeRedirectUrl('', '/fallback')).toBe('/fallback');
  });

  it('rejeita domínios absolutos externos (Open Redirect)', () => {
    expect(sanitizeRedirectUrl('https://phishing.example.com', '/admin')).toBe('/admin');
    expect(sanitizeRedirectUrl('http://malicious.org', '/admin')).toBe('/admin');
  });

  it('rejeita URLs relativas a protocolo', () => {
    expect(sanitizeRedirectUrl('//phishing.example.com', '/admin')).toBe('/admin');
  });

  it('rejeita ataques com barra invertida (normalização de navegador)', () => {
    expect(sanitizeRedirectUrl('/\\phishing.example.com', '/admin')).toBe('/admin');
    expect(sanitizeRedirectUrl('\\\\phishing.example.com', '/admin')).toBe('/admin');
  });

  it('rejeita bypass de Open Redirect com caracteres de controle (tab, CR, LF, NUL)', () => {
    expect(sanitizeRedirectUrl('/\t/evil.example.com', '/admin')).toBe('/admin');
    expect(sanitizeRedirectUrl('/\n/evil.example.com', '/admin')).toBe('/admin');
    expect(sanitizeRedirectUrl('/\r/evil.example.com', '/admin')).toBe('/admin');
    expect(sanitizeRedirectUrl('/\0/evil.example.com', '/admin')).toBe('/admin');
  });
});
