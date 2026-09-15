import { describe, it, expect } from 'vitest';
import crypto from 'node:crypto';
import { validateLocalLicense, isFeatureEnabled, type ClientLicensePayload } from '../license-validator';

function generateTestEd25519KeyPair() {
  return crypto.generateKeyPairSync('ed25519', {
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
}

function createSignedTestToken(payload: ClientLicensePayload, privateKeyPem: string) {
  const headerB64 = Buffer.from(JSON.stringify({ alg: 'EdDSA', typ: 'JWT' })).toString('base64url');
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const message = `${headerB64}.${payloadB64}`;
  const signature = crypto.sign(null, Buffer.from(message), privateKeyPem);
  return `${message}.${signature.toString('base64url')}`;
}

describe('License Validator (White Memo Client SDK)', () => {
  const { publicKey: publicKeyPem, privateKey: privateKeyPem } = generateTestEd25519KeyPair();

  const basePayload: ClientLicensePayload = {
    licenseId: 'lic_test_123',
    licenseKey: 'WMEMO-2026-TEST-ABCD',
    clientSlug: 'abipem',
    clientName: 'ABIPEM Centro de Memória',
    plan: 'PRO',
    validFrom: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(), // Ontem
    validUntil: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString(), // +30 dias
    gracePeriodDays: 15,
    maxItems: 50000,
    maxStorageGb: 100,
    maxUsers: 20,
    features: {
      ocrDeepSearch: true,
      auditChain: true,
      customDomain: true,
      voiceReading: false,
    },
    allowedDomains: ['abipem.org.br', 'localhost'],
    issuedAt: new Date().toISOString(),
    issuer: 'White Memo Control Plane Test',
  };

  it('valida com sucesso um token Ed25519 autêntico e dentro do prazo', () => {
    const token = createSignedTestToken(basePayload, privateKeyPem);
    const result = validateLocalLicense(token, publicKeyPem, { expectedDomain: 'abipem.org.br' });

    expect(result.valid).toBe(true);
    expect(result.isExpired).toBe(false);
    expect(result.inGracePeriod).toBe(false);
    expect(result.payload?.clientSlug).toBe('abipem');
    expect(result.daysUntilExpiration).toBeGreaterThan(0);
  });

  it('rejeita token com assinatura adulterada ou chave pública incorreta', () => {
    const token = createSignedTestToken(basePayload, privateKeyPem);
    const otherKeyPair = generateTestEd25519KeyPair();

    const result = validateLocalLicense(token, otherKeyPair.publicKey);
    expect(result.valid).toBe(false);
    expect(result.error).toContain('inválida ou foi adulterada');
  });

  it('identifica licença em período de tolerância (Grace Period)', () => {
    const expiredPayload: ClientLicensePayload = {
      ...basePayload,
      validFrom: new Date(Date.now() - 1000 * 60 * 60 * 24 * 60).toISOString(),
      validUntil: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(), // Expirou há 5 dias
      gracePeriodDays: 15, // Tolerância de 15 dias
    };

    const token = createSignedTestToken(expiredPayload, privateKeyPem);
    const result = validateLocalLicense(token, publicKeyPem);

    expect(result.valid).toBe(true);
    expect(result.isExpired).toBe(true);
    expect(result.inGracePeriod).toBe(true);
  });

  it('rejeita licença após o fim do período de tolerância', () => {
    const expiredPayload: ClientLicensePayload = {
      ...basePayload,
      validFrom: new Date(Date.now() - 1000 * 60 * 60 * 24 * 60).toISOString(),
      validUntil: new Date(Date.now() - 1000 * 60 * 60 * 24 * 20).toISOString(), // Expirou há 20 dias
      gracePeriodDays: 10, // Tolerância de 10 dias
    };

    const token = createSignedTestToken(expiredPayload, privateKeyPem);
    const result = validateLocalLicense(token, publicKeyPem);

    expect(result.valid).toBe(false);
    expect(result.isExpired).toBe(true);
    expect(result.inGracePeriod).toBe(false);
    expect(result.error).toContain('expirou em');
  });

  it('bloqueia uso em domínio não autorizado', () => {
    const token = createSignedTestToken(basePayload, privateKeyPem);
    const result = validateLocalLicense(token, publicKeyPem, { expectedDomain: 'hacker.com' });

    expect(result.valid).toBe(false);
    expect(result.error).toContain("Domínio 'hacker.com' não está autorizado");
  });

  it('avalia feature flags corretamente com isFeatureEnabled', () => {
    expect(isFeatureEnabled('ocrDeepSearch', basePayload)).toBe(true);
    expect(isFeatureEnabled('voiceReading', basePayload)).toBe(false);
    expect(isFeatureEnabled('qualquerOutra', undefined)).toBe(true); // Fallback dev
  });
});
