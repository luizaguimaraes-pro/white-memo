import { describe, it, expect } from 'vitest';
import { generateInstanceFingerprint } from '../fingerprint';

describe('Instance Fingerprint Generator', () => {
  it('gera hash SHA-256 de 64 caracteres hexadecimais', () => {
    const fingerprint = generateInstanceFingerprint('WMEMO-2026-TEST-KEY', 'localhost:3000');
    expect(fingerprint).toMatch(/^[0-9a-f]{64}$/);
  });

  it('é determinístico para os mesmos parâmetros', () => {
    const fp1 = generateInstanceFingerprint('WMEMO-2026-TEST-KEY', 'http://localhost:3000/');
    const fp2 = generateInstanceFingerprint('WMEMO-2026-TEST-KEY', 'localhost:3000');
    expect(fp1).toBe(fp2);
  });

  it('gera hashes distintos para licenças ou hosts diferentes', () => {
    const fp1 = generateInstanceFingerprint('WMEMO-2026-AAA', 'localhost:3000');
    const fp2 = generateInstanceFingerprint('WMEMO-2026-BBB', 'localhost:3000');
    const fp3 = generateInstanceFingerprint('WMEMO-2026-AAA', 'localhost:3001');

    expect(fp1).not.toBe(fp2);
    expect(fp1).not.toBe(fp3);
  });
});
