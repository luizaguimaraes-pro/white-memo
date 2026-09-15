import { prisma } from '../db';
import { logger } from '../logger';
import {
  generateEd25519KeyPair,
  signLicensePayload,
  verifyLicenseToken,
  generateFormattedLicenseKey,
  type LicensePayload,
  type LicenseVerificationResult,
} from '../crypto/license-crypto';
import {
  ClientStatus,
  LicenseStatus,
  InstanceStatus,
  ControlAuditAction,
  type IssueLicenseInput,
} from '../schemas/license';

// Cache imutável em memória para ambientes de desenvolvimento / fallback automático
interface KeyPairHolder {
  current: { readonly publicKeyPem: string; readonly privateKeyPem: string } | null;
}

const DEV_KEY_CACHE: KeyPairHolder = {
  current: null,
};

function normalizePemKey(keyStr: string): string {
  const trimmed = keyStr.trim();
  if (trimmed.startsWith('-----BEGIN')) {
    return trimmed.replace(/\\n/g, '\n');
  }
  try {
    const decoded = Buffer.from(trimmed, 'base64').toString('utf-8');
    if (decoded.startsWith('-----BEGIN')) {
      return decoded;
    }
  } catch {
    // continua para fallback
  }
  return trimmed.replace(/\\n/g, '\n');
}

export function getSigningKeys(overridePrivateKey?: string, overridePublicKey?: string) {
  if (overridePrivateKey && overridePublicKey) {
    return {
      privateKeyPem: normalizePemKey(overridePrivateKey),
      publicKeyPem: normalizePemKey(overridePublicKey),
    };
  }

  const envPriv = process.env.CONTROL_PLANE_PRIVATE_KEY;
  const envPub = process.env.CONTROL_PLANE_PUBLIC_KEY;

  if (envPriv && envPub) {
    return {
      privateKeyPem: normalizePemKey(envPriv),
      publicKeyPem: normalizePemKey(envPub),
    };
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'Configuração de segurança violada: CONTROL_PLANE_PRIVATE_KEY e CONTROL_PLANE_PUBLIC_KEY são obrigatórias em ambiente de produção.'
    );
  }

  if (!DEV_KEY_CACHE.current) {
    logger.warn('[LicenseService] Chaves Ed25519 não configuradas em variáveis de ambiente. Gerando par de chaves em memória para desenvolvimento.');
    DEV_KEY_CACHE.current = generateEd25519KeyPair();
  }

  return DEV_KEY_CACHE.current;
}

export class LicenseService {
  /**
   * Emite uma nova licença criptografada com assinatura digital Ed25519 para uma instituição.
   */
  public async issueLicense(
    input: IssueLicenseInput,
    operatorEmail?: string,
    keysOverride?: { privateKeyPem: string; publicKeyPem: string }
  ) {
    const client = await prisma.client.findUnique({
      where: { id: input.clientId },
    });

    if (!client) {
      throw new Error(`Cliente com ID '${input.clientId}' não encontrado.`);
    }

    if (client.status === ClientStatus.BLOCKED) {
      throw new Error(`Cliente '${client.name}' está bloqueado administrativamente.`);
    }

    const licenseKey = generateFormattedLicenseKey('WMEMO');
    const licenseId = `lic_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date();
    const validFrom = input.validFrom ? new Date(input.validFrom) : now;
    const validUntil = new Date(input.validUntil);

    const payload: LicensePayload = {
      licenseId,
      licenseKey,
      clientSlug: client.slug,
      clientName: client.name,
      plan: input.plan,
      validFrom: validFrom.toISOString(),
      validUntil: validUntil.toISOString(),
      gracePeriodDays: input.gracePeriodDays,
      maxItems: input.maxItems,
      maxStorageGb: input.maxStorageGb,
      maxUsers: input.maxUsers,
      features: {
        ocrDeepSearch: input.features.ocrDeepSearch ?? true,
        auditChain: input.features.auditChain ?? true,
        customDomain: input.features.customDomain ?? true,
        voiceReading: input.features.voiceReading ?? true,
        apiAccess: input.features.apiAccess ?? true,
      },
      allowedDomains: input.allowedDomains,
      issuedAt: now.toISOString(),
      issuer: 'White Memo Control Plane (Pró-Empresa)',
    };

    const { privateKeyPem, publicKeyPem } = getSigningKeys(
      keysOverride?.privateKeyPem,
      keysOverride?.publicKeyPem
    );

    const token = signLicensePayload(payload, privateKeyPem);

    const license = await prisma.license.create({
      data: {
        id: licenseId,
        licenseKey,
        token,
        clientId: client.id,
        plan: input.plan,
        validFrom,
        validUntil,
        gracePeriodDays: input.gracePeriodDays,
        maxItems: input.maxItems,
        maxStorageGb: input.maxStorageGb,
        maxUsers: input.maxUsers,
        features: JSON.stringify(payload.features),
        allowedDomains: JSON.stringify(input.allowedDomains),
      },
    });

    await prisma.controlAuditLog.create({
      data: {
        action: ControlAuditAction.LICENSE_ISSUED,
        operatorEmail: operatorEmail || 'system',
        entityType: 'License',
        entityId: license.id,
        details: JSON.stringify({
          client: client.name,
          licenseKey,
          plan: input.plan,
          validUntil: validUntil.toISOString(),
        }),
      },
    });

    logger.info(
      { licenseKey, clientSlug: client.slug, plan: input.plan },
      '[LicenseService] Licença Ed25519 emitida com sucesso'
    );

    return {
      license,
      token,
      payload,
      publicKeyPem,
    };
  }

  /**
   * Valida online uma licença recebida por uma instância cliente.
   */
  public async verifyLicense(
    licenseKey: string,
    token?: string,
    domain?: string,
    publicKeyOverride?: string
  ): Promise<LicenseVerificationResult & { licenseRecord?: unknown }> {
    const license = await prisma.license.findUnique({
      where: { licenseKey },
      include: { client: true },
    });

    if (!license) {
      return {
        valid: false,
        isExpired: false,
        inGracePeriod: false,
        daysUntilExpiration: 0,
        error: 'Chave de licença inexistente.',
      };
    }

    if (license.status === LicenseStatus.REVOKED) {
      return {
        valid: false,
        isExpired: false,
        inGracePeriod: false,
        daysUntilExpiration: 0,
        error: `Licença revogada: ${license.revocationReason || 'Motivo não especificado'}.`,
        licenseRecord: license,
      };
    }

    if (license.status === LicenseStatus.SUSPENDED) {
      return {
        valid: false,
        isExpired: false,
        inGracePeriod: false,
        daysUntilExpiration: 0,
        error: 'Licença suspensa temporariamente.',
        licenseRecord: license,
      };
    }

    if (license.client.status === ClientStatus.BLOCKED) {
      return {
        valid: false,
        isExpired: false,
        inGracePeriod: false,
        daysUntilExpiration: 0,
        error: 'Instituição cliente bloqueada no Control Plane.',
        licenseRecord: license,
      };
    }

    const { publicKeyPem } = getSigningKeys(undefined, publicKeyOverride);
    const effectiveToken = token || license.token;

    const result = verifyLicenseToken(effectiveToken, publicKeyPem, {
      expectedDomain: domain,
    });

    return {
      ...result,
      licenseRecord: license,
    };
  }

  /**
   * Revoga imediatamente uma licença (Killswitch).
   */
  public async revokeLicense(licenseId: string, reason: string, operatorEmail?: string) {
    const license = await prisma.license.update({
      where: { id: licenseId },
      data: {
        status: LicenseStatus.REVOKED,
        revokedAt: new Date(),
        revocationReason: reason,
      },
      include: { client: true },
    });

    await prisma.instance.updateMany({
      where: { licenseId },
      data: { status: InstanceStatus.UNLICENSED },
    });

    await prisma.controlAuditLog.create({
      data: {
        action: ControlAuditAction.LICENSE_REVOKED,
        operatorEmail: operatorEmail || 'system',
        entityType: 'License',
        entityId: licenseId,
        details: JSON.stringify({ reason, client: license.client.name, key: license.licenseKey }),
      },
    });

    logger.warn({ licenseId, reason, key: license.licenseKey }, '[LicenseService] Licença revogada (Killswitch)');
    return license;
  }
}

export const licenseService = new LicenseService();
