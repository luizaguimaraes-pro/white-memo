import 'server-only';
import crypto from 'node:crypto';
import { logger } from '@/lib/logger';

export interface LicenseFeatures {
  readonly ocrDeepSearch?: boolean;
  readonly auditChain?: boolean;
  readonly customDomain?: boolean;
  readonly voiceReading?: boolean;
  readonly apiAccess?: boolean;
  readonly [key: string]: boolean | undefined;
}

export const ClientLicensePlan = {
  STANDALONE: 'STANDALONE',
  PRO: 'PRO',
  ENTERPRISE: 'ENTERPRISE',
  GOV: 'GOV',
} as const satisfies Record<string, string>;

export type ClientLicensePlan = (typeof ClientLicensePlan)[keyof typeof ClientLicensePlan];

export interface ClientLicensePayload {
  readonly licenseId: string;
  readonly licenseKey: string;
  readonly clientSlug: string;
  readonly clientName: string;
  readonly plan: ClientLicensePlan;
  readonly validFrom: string;
  readonly validUntil: string;
  readonly gracePeriodDays: number;
  readonly maxItems: number;
  readonly maxStorageGb: number;
  readonly maxUsers: number;
  readonly features: LicenseFeatures;
  readonly allowedDomains: string[];
  readonly issuedAt: string;
  readonly issuer: string;
}

export interface ClientLicenseValidationResult {
  readonly valid: boolean;
  readonly isExpired: boolean;
  readonly inGracePeriod: boolean;
  readonly daysUntilExpiration: number;
  readonly payload?: ClientLicensePayload;
  readonly error?: string;
}

function base64UrlDecode(str: string): Buffer {
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4 !== 0) {
    base64 += '=';
  }
  return Buffer.from(base64, 'base64');
}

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

/**
 * Validação offline-first de licença criptografada Ed25519.
 * Não requer conexão com internet no momento da checagem.
 */
export function validateLocalLicense(
  token?: string,
  publicKeyPem?: string,
  options: { now?: Date; expectedDomain?: string } = {}
): ClientLicenseValidationResult {
  const effectiveToken = token || process.env.WHITE_MEMO_LICENSE_TOKEN || process.env.MEMORIA_LICENSE_TOKEN;
  const rawPublicKey = publicKeyPem || process.env.CONTROL_PLANE_PUBLIC_KEY;

  if (!effectiveToken) {
    return {
      valid: false,
      isExpired: false,
      inGracePeriod: false,
      daysUntilExpiration: 0,
      error: 'Nenhum token de licença configurado no ambiente (WHITE_MEMO_LICENSE_TOKEN).',
    };
  }

  if (!rawPublicKey) {
    return {
      valid: false,
      isExpired: false,
      inGracePeriod: false,
      daysUntilExpiration: 0,
      error: 'Chave pública do servidor de controle ausente (CONTROL_PLANE_PUBLIC_KEY).',
    };
  }

  const effectivePublicKey = normalizePemKey(rawPublicKey);

  const parts = effectiveToken.trim().split('.');
  if (parts.length !== 3) {
    return {
      valid: false,
      isExpired: false,
      inGracePeriod: false,
      daysUntilExpiration: 0,
      error: 'Formato de token de licença inválido.',
    };
  }

  const [headerB64, payloadB64, signatureB64] = parts;
  const messageToVerify = `${headerB64}.${payloadB64}`;

  try {
    const signature = base64UrlDecode(signatureB64);
    const isSignatureValid = crypto.verify(
      null,
      Buffer.from(messageToVerify),
      effectivePublicKey,
      signature
    );

    if (!isSignatureValid) {
      logger.warn('[LicenseValidator] Falha de assinatura digital no token de licença');
      return {
        valid: false,
        isExpired: false,
        inGracePeriod: false,
        daysUntilExpiration: 0,
        error: 'Assinatura digital da licença é inválida ou foi adulterada.',
      };
    }

    const payloadJson = base64UrlDecode(payloadB64).toString('utf-8');
    const payload = JSON.parse(payloadJson) as ClientLicensePayload;

    const now = options.now || new Date();
    const validFrom = new Date(payload.validFrom);
    const validUntil = new Date(payload.validUntil);
    const gracePeriodMs = (payload.gracePeriodDays || 0) * 24 * 60 * 60 * 1000;
    const hardExpiration = new Date(validUntil.getTime() + gracePeriodMs);

    if (now.getTime() < validFrom.getTime()) {
      return {
        valid: false,
        isExpired: false,
        inGracePeriod: false,
        daysUntilExpiration: Math.ceil((validUntil.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)),
        payload,
        error: `A licença ainda não iniciou vigência (início: ${validFrom.toISOString()}).`,
      };
    }

    const msUntilExp = validUntil.getTime() - now.getTime();
    const daysUntilExpiration = Math.ceil(msUntilExp / (1000 * 60 * 60 * 24));

    const isExpired = now.getTime() > validUntil.getTime();
    const inGracePeriod = isExpired && now.getTime() <= hardExpiration.getTime();

    if (now.getTime() > hardExpiration.getTime()) {
      return {
        valid: false,
        isExpired: true,
        inGracePeriod: false,
        daysUntilExpiration,
        payload,
        error: `A licença expirou em ${validUntil.toLocaleDateString('pt-BR')}.`,
      };
    }

    if (options.expectedDomain && payload.allowedDomains && payload.allowedDomains.length > 0) {
      const allowed = payload.allowedDomains.some((d) => {
        if (d === '*') return true;
        return d.toLowerCase() === options.expectedDomain?.toLowerCase();
      });

      if (!allowed) {
        return {
          valid: false,
          isExpired,
          inGracePeriod,
          daysUntilExpiration,
          payload,
          error: `Domínio '${options.expectedDomain}' não está autorizado na licença.`,
        };
      }
    }

    return {
      valid: true,
      isExpired,
      inGracePeriod,
      daysUntilExpiration,
      payload,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.error({ err: msg }, '[LicenseValidator] Erro ao processar validação de licença');
    return {
      valid: false,
      isExpired: false,
      inGracePeriod: false,
      daysUntilExpiration: 0,
      error: `Erro ao decodificar licença: ${msg}`,
    };
  }
}

/**
 * Verifica se uma determinada funcionalidade está liberada no plano da licença.
 */
export function isFeatureEnabled(
  featureKey: keyof LicenseFeatures | string,
  payload?: ClientLicensePayload
): boolean {
  if (!payload || !payload.features) return true; // Em desenvolvimento sem licença estrita, libera por padrão
  return Boolean(payload.features[featureKey] ?? true);
}
