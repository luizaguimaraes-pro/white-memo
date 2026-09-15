import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as crypto from 'node:crypto';
import {
  HighEntropySignatureStrategy,
} from '@/lib/security/signature-strategy';
import {
  LicenseFactory,
} from '@/lib/security/license-factory';
import {
  AuditSecurityInterceptor,
  AuditActionType,
} from '@/lib/security/audit-interceptor';
import { extractClientIp } from '@/lib/security/request-ip';
import {
  issueLicenseSchema,
  createClientSchema,
  publishReleaseSchema,
} from '@/lib/schemas/license';
import { db } from '@/lib/db';

// Mock do banco de dados para testes unitários do interceptador
vi.mock('@/lib/db', () => ({
  db: {
    controlAuditLog: {
      create: vi.fn().mockResolvedValue({ id: 'audit-test-123' }),
    },
  },
}));

describe('GoF Security & Patterns Suite', () => {
  // Gera um par de chaves de alta entropia válido para testes
  const { privateKey, publicKey } = crypto.generateKeyPairSync('ed25519', {
    privateKeyEncoding: { format: 'der', type: 'pkcs8' },
    publicKeyEncoding: { format: 'der', type: 'spki' },
  });

  const rawPriv = privateKey.subarray(16).toString('hex');
  const rawPub = publicKey.subarray(12).toString('hex');

  const strategy = new HighEntropySignatureStrategy(rawPriv, rawPub);

  describe('GoF Strategy: HighEntropySignatureStrategy', () => {
    it('deve assinar e validar um payload canônico com sucesso', async () => {
      const payload = JSON.stringify({
        licenseKey: 'WMEMO-2026-TEST-1234',
        clientSlug: 'arquivo-nacional',
        plan: 'PRO',
      });

      const signature = await strategy.sign(payload);
      expect(signature).toBeDefined();
      expect(typeof signature).toBe('string');

      const isValid = await strategy.verify(payload, signature);
      expect(isValid).toBe(true);
    });

    it('deve rejeitar uma assinatura quando o payload foi adulterado (Integridade)', async () => {
      const payloadOriginal = JSON.stringify({ quota: 50000 });
      const payloadAdulterado = JSON.stringify({ quota: 999999 });

      const signature = await strategy.sign(payloadOriginal);
      const isValid = await strategy.verify(payloadAdulterado, signature);
      expect(isValid).toBe(false);
    });

    it('deve exportar a chave pública em formato Base64', () => {
      const exportedPub = strategy.getVerificationPublicKey();
      expect(exportedPub).toBeDefined();
      expect(Buffer.from(exportedPub, 'base64').length).toBe(32);
    });
  });

  describe('GoF Factory: LicenseFactory', () => {
    it('deve gerar chave de licença no formato padronizado WMEMO-YYYY-XXXX-XXXX', () => {
      const key = LicenseFactory.generateLicenseKey(2026);
      expect(key).toMatch(/^WMEMO-2026-[A-F0-9]{4}-[A-F0-9]{4}$/);
    });

    it('deve calcular hash SHA-256 de integridade de forma consistente', () => {
      const data = 'dados-criticos-2026';
      const hash1 = LicenseFactory.computeIntegrityChecksum(data);
      const hash2 = LicenseFactory.computeIntegrityChecksum(data);
      expect(hash1).toBe(hash2);
      expect(hash1).toHaveLength(64);
    });

    it('deve construir payload canônico e assinar via estratégia', async () => {
      const validUntil = new Date('2027-12-31T23:59:59.999Z');
      const result = await LicenseFactory.createSignedLicense(
        {
          clientSlug: 'fundacao-memoria',
          plan: 'PRO',
          maxItems: 50000,
          maxStorageBytes: BigInt(100 * 1024 * 1024 * 1024),
          allowedDomains: ['memoria.fundacao.org.br'],
          features: ['ocrDeepSearch', 'auditChain'],
          validUntil,
        },
        strategy
      );

      expect(result.licenseKey).toMatch(/^WMEMO-/);
      expect(result.signatureBase64).toBeDefined();
      expect(result.integrityChecksum).toHaveLength(64);

      // Verificação reversa com a estratégia
      const isValid = await strategy.verify(
        result.canonicalPayloadJson,
        result.signatureBase64
      );
      expect(isValid).toBe(true);
    });
  });

  describe('GoF Interceptor: AuditSecurityInterceptor', () => {
    beforeEach(() => {
      vi.clearAllMocks();
    });

    it('deve registrar evento de auditoria no repositório imutável preservando null quando IP não informado', async () => {
      await AuditSecurityInterceptor.record({
        action: AuditActionType.LICENSE_ISSUED,
        entityType: 'License',
        entityId: 'lic-123',
        actor: 'admin-seguranca',
        payload: { plan: 'ENTERPRISE' },
      });

      expect(db.controlAuditLog.create).toHaveBeenCalledTimes(1);
      expect(db.controlAuditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            ipAddress: null,
          }),
        })
      );
    });

    it('deve registrar IP real quando fornecido explicitamente', async () => {
      await AuditSecurityInterceptor.record({
        action: AuditActionType.LICENSE_ISSUED,
        entityType: 'License',
        entityId: 'lic-123',
        actor: 'admin-seguranca',
        clientIp: '203.0.113.195',
      });

      expect(db.controlAuditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            ipAddress: '203.0.113.195',
          }),
        })
      );
    });

    it('deve executar operação envelopada gravando a trilha de auditoria', async () => {
      const result = await AuditSecurityInterceptor.executeWithAudit(
        {
          action: AuditActionType.CLIENT_CREATED,
          entityType: 'Client',
          actor: 'gestor-sistema',
        },
        async () => {
          return {
            result: { slug: 'novo-orgao' },
            entityId: 'client-999',
            payload: { name: 'Novo Órgão' },
          };
        }
      );

      expect(result.slug).toBe('novo-orgao');
      expect(db.controlAuditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            action: AuditActionType.CLIENT_CREATED,
            entityId: 'client-999',
          }),
        })
      );
    });
  });

  describe('Zod Form Schemas Validation', () => {
    it('deve validar schema de emissão de licença', () => {
      const validPayload = {
        clientId: 'cli-001',
        plan: 'PRO',
        validUntil: '2027-12-31T23:59:59.000Z',
        maxItems: 50000,
        maxStorageGb: 100,
        maxUsers: 10,
        allowedDomains: ['*'],
      };

      const parsed = issueLicenseSchema.safeParse(validPayload);
      expect(parsed.success).toBe(true);
    });

    it('deve rejeitar schema de criação de cliente com slug inválido', () => {
      const invalidPayload = {
        name: 'Cliente Teste',
        slug: 'Slug Inválido COM MAIÚSCULAS!',
        plan: 'PRO',
      };

      const parsed = createClientSchema.safeParse(invalidPayload);
      expect(parsed.success).toBe(false);
    });

    it('deve validar schema de release com versão SemVer', () => {
      const validRelease = {
        version: '1.5.0',
        channel: 'STABLE',
        criticality: 'RECOMMENDED',
        releaseNotes: 'Otimizações de performance e segurança',
      };

      const parsed = publishReleaseSchema.safeParse(validRelease);
      expect(parsed.success).toBe(true);
    });
  });

  describe('Zero-Bias Client IP Extraction', () => {
    it('deve extrair IP do cabeçalho Cloudflare cf-connecting-ip com prioridade', () => {
      const headers = new Headers({
        'cf-connecting-ip': '198.51.100.42',
        'x-real-ip': '192.0.2.1',
        'x-forwarded-for': '203.0.113.1, 192.0.2.1',
      });

      expect(extractClientIp(headers)).toBe('198.51.100.42');
    });

    it('deve extrair o primeiro IP válido de x-forwarded-for limpando portas', () => {
      const headers = new Headers({
        'x-forwarded-for': '198.51.100.99:443, 10.0.0.1',
      });

      expect(extractClientIp(headers)).toBe('198.51.100.99');
    });

    it('deve suportar IPv6 válido com ou sem colchetes', () => {
      const headers = new Headers({
        'x-real-ip': '2001:db8:85a3::8a2e:370:7334',
      });

      expect(extractClientIp(headers)).toBe('2001:db8:85a3::8a2e:370:7334');
    });

    it('deve retornar null quando nenhum cabeçalho de rede estiver presente sem inventar 127.0.0.1', () => {
      const emptyHeaders = new Headers();
      expect(extractClientIp(emptyHeaders)).toBeNull();
    });
  });
});
