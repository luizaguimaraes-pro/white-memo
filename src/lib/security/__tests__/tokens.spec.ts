import { describe, it, expect } from 'vitest';
import {
  generateSecureToken,
  hashToken,
  timingSafeEqualString,
  signPayload,
  verifySignature,
} from '../tokens';

describe('Security Tokens & Cryptographic Verification', () => {
  it('gera tokens com alta entropia criptográfica (mínimo 32 bytes / 64 hex)', () => {
    const token1 = generateSecureToken(32);
    const token2 = generateSecureToken(32);

    expect(token1).toHaveLength(64);
    expect(token2).toHaveLength(64);
    expect(token1).not.toBe(token2);
    expect(/^[0-9a-f]{64}$/.test(token1)).toBe(true);
  });

  it('calcula hashes SHA-256 consistentes e irreversíveis para persistência em repouso', () => {
    const token = 'meu-token-secreto-2026';
    const hash1 = hashToken(token);
    const hash2 = hashToken(token);

    expect(hash1).toBe(hash2);
    expect(hash1).toHaveLength(64);
    expect(hash1).not.toBe(token);
  });

  it('compara strings de forma timing-safe retornando true para valores idênticos e false para diferentes', () => {
    const secretA = 'chave-ultra-secreta-de-producao-1234567890';
    const secretB = 'chave-ultra-secreta-de-producao-1234567890';
    const secretDiff = 'chave-ultra-secreta-de-producao-1234567891';
    const secretDiffLength = 'chave-curta';

    expect(timingSafeEqualString(secretA, secretB)).toBe(true);
    expect(timingSafeEqualString(secretA, secretDiff)).toBe(false);
    expect(timingSafeEqualString(secretA, secretDiffLength)).toBe(false);
  });

  it('assina e verifica payloads com HMAC-SHA256 com proteção contra falsificação', () => {
    const payload = JSON.stringify({ userId: 'usr-123', role: 'ADMIN', nonce: 987654 });
    const secret = 'chave-mestra-hmac-minimo-32-caracteres-de-entropia!';

    const signature = signPayload(payload, secret);
    expect(signature).toHaveLength(64);

    expect(verifySignature(payload, signature, secret)).toBe(true);
    expect(verifySignature(payload + 'tampered', signature, secret)).toBe(false);
    expect(verifySignature(payload, signature, 'chave-diferente-12345678901234567890!')).toBe(false);
  });
});
