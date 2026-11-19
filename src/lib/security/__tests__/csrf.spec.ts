// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  generateCsrfToken,
  isValidSignedCsrfToken,
  verifyCsrfTokens,
  getCsrfCookieOptions,
} from '../csrf';

describe('Signed Double-Submit CSRF Token (csrf.ts)', () => {
  beforeEach(() => {
    vi.stubEnv('AUTH_SECRET', 'test-csrf-secret-key-with-at-least-32-chars!!');
    vi.stubEnv('NODE_ENV', 'test');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('gera token assinado válido e aceita par idêntico (cookie + submitted)', () => {
    const token = generateCsrfToken();
    expect(token.split('.')).toHaveLength(2);
    expect(isValidSignedCsrfToken(token)).toBe(true);
    expect(verifyCsrfTokens(token, token)).toBe(true);
  });

  it('rejeita tokens ausentes, divergentes ou adulterados', () => {
    const tokenA = generateCsrfToken();
    const tokenB = generateCsrfToken();

    expect(verifyCsrfTokens(undefined, tokenA)).toBe(false);
    expect(verifyCsrfTokens(tokenA, undefined)).toBe(false);
    expect(verifyCsrfTokens(tokenA, tokenB)).toBe(false);
    expect(verifyCsrfTokens('unsigned-token', 'unsigned-token')).toBe(false);

    const tampered = `${tokenA.slice(0, -1)}${tokenA.endsWith('a') ? 'b' : 'a'}`;
    expect(verifyCsrfTokens(tampered, tampered)).toBe(false);
  });

  it('falha fechado em produção quando AUTH_SECRET está ausente', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('AUTH_SECRET', '');

    expect(() => generateCsrfToken()).toThrow(/AUTH_SECRET/);
    expect(isValidSignedCsrfToken('abcdefghijklmnop.signature')).toBe(false);
  });

  it('configura cookie anti-CSRF com HttpOnly, SameSite=lax e Secure em produção', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const opts = getCsrfCookieOptions();
    expect(opts.httpOnly).toBe(true);
    expect(opts.sameSite).toBe('lax');
    expect(opts.secure).toBe(true);
    expect(opts.path).toBe('/');
  });
});
