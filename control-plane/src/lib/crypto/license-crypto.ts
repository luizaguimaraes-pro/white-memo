import crypto from 'node:crypto';

/**
 * Estrutura do payload assinado embutido no token criptográfico de licença.
 */
export interface LicensePayload {
  readonly licenseId: string;
  readonly licenseKey: string;
  readonly clientSlug: string;
  readonly clientName: string;
  readonly plan: 'STANDALONE' | 'PRO' | 'ENTERPRISE' | 'GOV';
  readonly validFrom: string; // ISO String
  readonly validUntil: string; // ISO String
  readonly gracePeriodDays: number;
  readonly maxItems: number;
  readonly maxStorageGb: number;
  readonly maxUsers: number;
  readonly features: {
    readonly ocrDeepSearch: boolean;
    readonly auditChain: boolean;
    readonly customDomain: boolean;
    readonly voiceReading: boolean;
    readonly apiAccess: boolean;
    readonly [key: string]: boolean;
  };
  readonly allowedDomains: string[];
  readonly issuedAt: string;
  readonly issuer: string;
}

export interface LicenseVerificationResult {
  readonly valid: boolean;
  readonly isExpired: boolean;
  readonly inGracePeriod: boolean;
  readonly daysUntilExpiration: number;
  readonly payload?: LicensePayload;
  readonly error?: string;
}

/**
 * Utilitários de codificação Base64URL (RFC 7515).
 */
function base64UrlEncode(buffer: Buffer): string {
  return buffer.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

function base64UrlDecode(str: string): Buffer {
  const normalized = str.replace(/-/g, '+').replace(/_/g, '/');
  const paddingLength = (4 - (normalized.length % 4)) % 4;
  const base64 = normalized + '='.repeat(paddingLength);
  return Buffer.from(base64, 'base64');
}

/**
 * Gera um novo par de chaves asimétricas Ed25519 (EdDSA).
 */
export function generateEd25519KeyPair(): { publicKeyPem: string; privateKeyPem: string } {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519', {
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });

  return {
    publicKeyPem: publicKey,
    privateKeyPem: privateKey,
  };
}

/**
 * Assina digitalmente o payload da licença utilizando a chave privada Ed25519.
 * Retorna um token JWS compacto (header.payload.signature).
 */
export function signLicensePayload(
  payload: LicensePayload,
  privateKeyPem: string
): string {
  const header = {
    alg: 'EdDSA',
    typ: 'JWT',
  };

  const headerB64 = base64UrlEncode(Buffer.from(JSON.stringify(header)));
  const payloadB64 = base64UrlEncode(Buffer.from(JSON.stringify(payload)));
  const messageToSign = `${headerB64}.${payloadB64}`;

  const signature = crypto.sign(null, Buffer.from(messageToSign), privateKeyPem);
  const signatureB64 = base64UrlEncode(signature);

  return `${messageToSign}.${signatureB64}`;
}

/**
 * Valida a autenticidade, assinatura e prazos de um token de licença Ed25519
 * utilizando exclusivamente a chave pública (compatível com validação offline).
 */
export function verifyLicenseToken(
  token: string,
  publicKeyPem: string,
  options: { now?: Date; expectedDomain?: string } = {}
): LicenseVerificationResult {
  if (!token || typeof token !== 'string') {
    return {
      valid: false,
      isExpired: false,
      inGracePeriod: false,
      daysUntilExpiration: 0,
      error: 'Token de licença ausente ou malformatado.',
    };
  }

  const parts = token.trim().split('.');
  if (parts.length !== 3) {
    return {
      valid: false,
      isExpired: false,
      inGracePeriod: false,
      daysUntilExpiration: 0,
      error: 'Estrutura de token de licença inválida (esperado formato JWS compacto).',
    };
  }

  const [headerB64, payloadB64, signatureB64] = parts;
  const messageToVerify = `${headerB64}.${payloadB64}`;

  try {
    const signature = base64UrlDecode(signatureB64);
    const isSignatureValid = crypto.verify(
      null,
      Buffer.from(messageToVerify),
      publicKeyPem,
      signature
    );

    if (!isSignatureValid) {
      return {
        valid: false,
        isExpired: false,
        inGracePeriod: false,
        daysUntilExpiration: 0,
        error: 'Assinatura digital da licença inválida ou adulterada.',
      };
    }

    const payloadJson = base64UrlDecode(payloadB64).toString('utf-8');
    const payload = JSON.parse(payloadJson) as LicensePayload;

    const now = options.now || new Date();
    const validFrom = new Date(payload.validFrom);
    const validUntil = new Date(payload.validUntil);
    const gracePeriodMs = (payload.gracePeriodDays || 0) * 24 * 60 * 60 * 1000;
    const hardExpiration = new Date(validUntil.getTime() + gracePeriodMs);

    // 1. Data de início futura
    if (now.getTime() < validFrom.getTime()) {
      return {
        valid: false,
        isExpired: false,
        inGracePeriod: false,
        daysUntilExpiration: Math.ceil((validUntil.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)),
        payload,
        error: `A licença ainda não está em vigor (inicia em ${validFrom.toISOString()}).`,
      };
    }

    // 2. Cálculo de dias até expiração
    const msUntilExp = validUntil.getTime() - now.getTime();
    const daysUntilExpiration = Math.ceil(msUntilExp / (1000 * 60 * 60 * 24));

    // 3. Expiração e tolerância (Grace Period)
    const isExpired = now.getTime() > validUntil.getTime();
    const inGracePeriod = isExpired && now.getTime() <= hardExpiration.getTime();

    if (now.getTime() > hardExpiration.getTime()) {
      return {
        valid: false,
        isExpired: true,
        inGracePeriod: false,
        daysUntilExpiration,
        payload,
        error: `A licença expirou em ${validUntil.toLocaleDateString('pt-BR')} e o período de tolerância encerrou.`,
      };
    }

    // 4. Verificação de restrição de domínio (se aplicável)
    if (options.expectedDomain && payload.allowedDomains && payload.allowedDomains.length > 0) {
      const allowed = payload.allowedDomains.some((domain) => {
        if (domain === '*') return true;
        return domain.toLowerCase() === options.expectedDomain?.toLowerCase();
      });

      if (!allowed) {
        return {
          valid: false,
          isExpired,
          inGracePeriod,
          daysUntilExpiration,
          payload,
          error: `Domínio '${options.expectedDomain}' não está na lista de domínios autorizados desta licença.`,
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
    return {
      valid: false,
      isExpired: false,
      inGracePeriod: false,
      daysUntilExpiration: 0,
      error: `Falha ao decodificar token de licença: ${msg}`,
    };
  }
}

/**
 * Gera uma chave visual formatada e amigável para exibição contratual.
 * Ex: WMEMO-2026-E4F2-89B1
 */
export function generateFormattedLicenseKey(prefix = 'WMEMO'): string {
  const year = new Date().getUTCFullYear();
  const seg1 = crypto.randomBytes(2).toString('hex').toUpperCase();
  const seg2 = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}-${year}-${seg1}-${seg2}`;
}

/**
 * Gera um hash SHA-256 representativo da identidade da máquina/instância.
 */
export function generateMachineFingerprint(components: {
  hostname?: string;
  macAddress?: string;
  osPlatform?: string;
  dbHost?: string;
}): string {
  const raw = Object.entries(components)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}:${v || ''}`)
    .join('|');

  return crypto.createHash('sha256').update(raw).digest('hex');
}

/**
 * Criptografa segredos em repouso com AES-256-GCM.
 */
export function encryptSecret(
  plaintext: string,
  secretKey: string
): { iv: string; authTag: string; data: string } {
  const key = crypto.createHash('sha256').update(secretKey).digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);

  const encrypted = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ]).toString('base64');
  const authTag = cipher.getAuthTag();

  return {
    iv: iv.toString('base64'),
    authTag: authTag.toString('base64'),
    data: encrypted,
  };
}

/**
 * Decriptografa segredos em repouso com validação de integridade AES-256-GCM.
 */
export function decryptSecret(
  payload: { iv: string; authTag: string; data: string },
  secretKey: string
): string {
  const key = crypto.createHash('sha256').update(secretKey).digest();
  const iv = Buffer.from(payload.iv, 'base64');
  const authTag = Buffer.from(payload.authTag, 'base64');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(payload.data, 'base64')),
    decipher.final(),
  ]).toString('utf8');

  return decrypted;
}
