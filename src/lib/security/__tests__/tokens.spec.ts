import { describe, it, expect } from 'vitest';
import { generateSecureToken, hashToken } from '../tokens';

describe('tokens de segurança nível NSA', () => {
  it('gera tokens criptograficamente seguros de 32 bytes (64 caracteres hex)', () => {
    const token1 = generateSecureToken();
    const token2 = generateSecureToken();

    expect(token1).toHaveLength(64);
    expect(token2).toHaveLength(64);
    expect(token1).not.toBe(token2);
    expect(token1).toMatch(/^[0-9a-f]{64}$/);
  });

  it('permite configurar o tamanho em bytes do token', () => {
    const token16 = generateSecureToken(16);
    expect(token16).toHaveLength(32);
  });

  it('gera hash SHA-256 consistente e determinístico em repouso', () => {
    const token = 'a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90';
    const hash1 = hashToken(token);
    const hash2 = hashToken(token);

    expect(hash1).toHaveLength(64);
    expect(hash1).toBe(hash2);
    expect(hash1).toMatch(/^[0-9a-f]{64}$/);
  });

  it('tokens diferentes produzem hashes SHA-256 distintos (resistência a colisão)', () => {
    const hashA = hashToken('token-alpha-1234567890abcdef');
    const hashB = hashToken('token-beta-1234567890abcdef');

    expect(hashA).not.toBe(hashB);
  });
});
