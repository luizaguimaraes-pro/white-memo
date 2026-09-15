import { describe, it, expect } from 'vitest';
import {
  generateEd25519KeyPair,
  signLicensePayload,
  verifyLicenseToken,
  generateFormattedLicenseKey,
  generateMachineFingerprint,
  encryptSecret,
  decryptSecret,
  type LicensePayload,
} from '../src/lib/crypto/license-crypto';

describe('License Crypto (Control Plane Engine)', () => {
  const { publicKeyPem, privateKeyPem } = generateEd25519KeyPair();

  const mockPayload: LicensePayload = {
    licenseId: 'lic_cp_101',
    licenseKey: 'WMEMO-2026-CTRL-8899',
    clientSlug: 'prefeitura-bh',
    clientName: 'Prefeitura Municipal de Belo Horizonte',
    plan: 'GOV',
    validFrom: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
    validUntil: new Date(Date.now() + 1000 * 60 * 60 * 24 * 365).toISOString(),
    gracePeriodDays: 30,
    maxItems: 500000,
    maxStorageGb: 1000,
    maxUsers: 100,
    features: {
      ocrDeepSearch: true,
      auditChain: true,
      customDomain: true,
      voiceReading: true,
      apiAccess: true,
    },
    allowedDomains: ['memoria.pbh.gov.br'],
    issuedAt: new Date().toISOString(),
    issuer: 'White Memo Control Plane',
  };

  it('gera pares de chaves Ed25519 válidos no formato PEM', () => {
    expect(publicKeyPem).toContain('BEGIN PUBLIC KEY');
    expect(privateKeyPem).toContain('BEGIN PRIVATE KEY');
  });

  it('assina e valida o token com sucesso usando o par de chaves Ed25519', () => {
    const token = signLicensePayload(mockPayload, privateKeyPem);
    expect(token.split('.')).toHaveLength(3);

    const res = verifyLicenseToken(token, publicKeyPem, {
      expectedDomain: 'memoria.pbh.gov.br',
    });

    expect(res.valid).toBe(true);
    expect(res.payload?.clientSlug).toBe('prefeitura-bh');
    expect(res.payload?.plan).toBe('GOV');
  });

  it('rejeita token corrompido ou adulterado', () => {
    const token = signLicensePayload(mockPayload, privateKeyPem);
    const tampered = `${token.slice(0, -5)}XXXXX`;

    const res = verifyLicenseToken(tampered, publicKeyPem);
    expect(res.valid).toBe(false);
    expect(res.error).toContain('inválida ou adulterada');
  });

  it('gera chaves de licença formatadas no padrão visual WMEMO-ANO-XXXX-YYYY', () => {
    const key = generateFormattedLicenseKey('WMEMO');
    const regex = /^WMEMO-\d{4}-[A-F0-9]{4}-[A-F0-9]{4}$/;
    expect(regex.test(key)).toBe(true);
  });

  it('gera fingerprint estável e determinístico da máquina', () => {
    const fp1 = generateMachineFingerprint({ hostname: 'node-01', osPlatform: 'linux' });
    const fp2 = generateMachineFingerprint({ osPlatform: 'linux', hostname: 'node-01' });
    expect(fp1).toBe(fp2);
    expect(fp1).toHaveLength(64); // SHA-256
  });

  it('criptografa e decriptografa segredos com AES-256-GCM', () => {
    const secretKey = 'super_master_secret_for_license_manager';
    const originalText = 'DATABASE_URL=postgresql://user:pass@10.0.0.1/prod';

    const encrypted = encryptSecret(originalText, secretKey);
    expect(encrypted.data).not.toBe(originalText);

    const decrypted = decryptSecret(encrypted, secretKey);
    expect(decrypted).toBe(originalText);
  });
});
