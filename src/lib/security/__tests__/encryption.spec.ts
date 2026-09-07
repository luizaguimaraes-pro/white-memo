import { describe, it, expect } from 'vitest';
import { encryptSecret, decryptSecret } from '../encryption';

describe('AES-256-GCM Encryption Vault', () => {
  it('deve criptografar e decifrar com sucesso mantendo o valor original', () => {
    const rawSecret = 'MinhaSenhaSeguraSMTP#2026!';
    const encrypted = encryptSecret(rawSecret);

    expect(encrypted).not.toBe(rawSecret);
    expect(encrypted.split(':')).toHaveLength(3);

    const decrypted = decryptSecret(encrypted);
    expect(decrypted).toBe(rawSecret);
  });

  it('deve produzir IVs diferentes para o mesmo texto plano (não determinístico)', () => {
    const rawSecret = 'SenhaCorporativa123';
    const enc1 = encryptSecret(rawSecret);
    const enc2 = encryptSecret(rawSecret);

    expect(enc1).not.toBe(enc2);
    expect(decryptSecret(enc1)).toBe(rawSecret);
    expect(decryptSecret(enc2)).toBe(rawSecret);
  });

  it('deve retornar string vazia para entradas vazias', () => {
    expect(encryptSecret('')).toBe('');
    expect(decryptSecret('')).toBe('');
  });

  it('deve falhar de forma segura e retornar string vazia para dados adulterados (GCM auth tag mismatch)', () => {
    const rawSecret = 'TokenSecreto';
    const encrypted = encryptSecret(rawSecret);
    const parts = encrypted.split(':');

    // Altera um caractere do texto cifrado
    const tamperedEncrypted = `${parts[0]}:${parts[1]}:${parts[2].slice(0, -2)}ff`;
    expect(decryptSecret(tamperedEncrypted)).toBe('');

    // Altera a auth tag
    const tamperedTag = `${parts[0]}:00000000000000000000000000000000:${parts[2]}`;
    expect(decryptSecret(tamperedTag)).toBe('');

    // Formato malformado
    expect(decryptSecret('invalido')).toBe('');
    expect(decryptSecret('a:b')).toBe('');
  });

  it('deve suportar chave mestra dedicada ENCRYPTION_KEY em formato hexadecimal', () => {
    const originalKey = process.env.ENCRYPTION_KEY;
    try {
      process.env.ENCRYPTION_KEY = 'a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90';
      const secret = 'SenhaComChaveHex64Bits';
      const encrypted = encryptSecret(secret);
      expect(encrypted).not.toBe(secret);
      expect(decryptSecret(encrypted)).toBe(secret);
    } finally {
      process.env.ENCRYPTION_KEY = originalKey;
    }
  });

  it('deve suportar chave mestra dedicada ENCRYPTION_KEY com derivação SHA-256', () => {
    const originalKey = process.env.ENCRYPTION_KEY;
    try {
      process.env.ENCRYPTION_KEY = 'minha-chave-customizada-de-alta-entropia-2026';
      const secret = 'OutraSenhaSegura123!';
      const encrypted = encryptSecret(secret);
      expect(encrypted).not.toBe(secret);
      expect(decryptSecret(encrypted)).toBe(secret);
    } finally {
      process.env.ENCRYPTION_KEY = originalKey;
    }
  });
});
