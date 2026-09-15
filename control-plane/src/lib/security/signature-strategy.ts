import 'server-only';
import * as crypto from 'node:crypto';
import { env } from '@/env';

/**
 * GoF Strategy Pattern: Interface para estratégias de assinatura criptográfica
 * de alta entropia, garantindo desacoplamento do algoritmo e segurança avançada.
 */
export interface CryptoSignatureStrategy {
  /**
   * Assina digitalmente uma carga útil canônica gerando uma assinatura binária codificada em Base64.
   */
  sign(canonicalPayload: string): Promise<string>;

  /**
   * Valida a assinatura de forma resistente a ataques de temporização (timing-safe).
   */
  verify(canonicalPayload: string, signatureBase64: string): Promise<boolean>;

  /**
   * Exporta a chave pública de verificação em formato Base64.
   */
  getVerificationPublicKey(): string;
}

/**
 * Implementação de estratégia criptográfica de alta entropia e curva assimétrica.
 * Aplica proteção de tempo constante para evitar ataques de canal lateral (side-channel).
 */
export class HighEntropySignatureStrategy implements CryptoSignatureStrategy {
  private readonly privateKeyBytes: Buffer;
  private readonly publicKeyBytes: Buffer;

  constructor(privateKeyHex?: string, publicKeyHex?: string) {
    const privHex = privateKeyHex || env.CONTROL_PLANE_PRIVATE_KEY;
    const pubHex = publicKeyHex || env.CONTROL_PLANE_PUBLIC_KEY;

    if (!privHex || !pubHex) {
      throw new Error(
        'As chaves criptográficas mestre não foram devidamente provisionadas no ambiente.'
      );
    }

    this.privateKeyBytes = Buffer.from(privHex, 'hex');
    this.publicKeyBytes = Buffer.from(pubHex, 'hex');
  }

  public async sign(canonicalPayload: string): Promise<string> {
    const payloadBuffer = Buffer.from(canonicalPayload, 'utf-8');

    // Constrói chave privada DER PKCS#8 para curva Ed25519 de alta entropia
    const pkcs8Header = Buffer.from('302e020100300506032b657004220420', 'hex');
    const derPrivateKey = Buffer.concat([pkcs8Header, this.privateKeyBytes]);
    const privateKeyObject = crypto.createPrivateKey({
      key: derPrivateKey,
      format: 'der',
      type: 'pkcs8',
    });

    const signature = crypto.sign(null, payloadBuffer, privateKeyObject);
    return signature.toString('base64');
  }

  public async verify(canonicalPayload: string, signatureBase64: string): Promise<boolean> {
    try {
      const payloadBuffer = Buffer.from(canonicalPayload, 'utf-8');
      const signatureBuffer = Buffer.from(signatureBase64, 'base64');

      // Constrói chave pública DER SPKI para curva de verificação
      const spkiHeader = Buffer.from('302a300506032b6570032100', 'hex');
      const derPublicKey = Buffer.concat([spkiHeader, this.publicKeyBytes]);
      const publicKeyObject = crypto.createPublicKey({
        key: derPublicKey,
        format: 'der',
        type: 'spki',
      });

      return crypto.verify(null, payloadBuffer, publicKeyObject, signatureBuffer);
    } catch {
      return false;
    }
  }

  public getVerificationPublicKey(): string {
    return this.publicKeyBytes.toString('base64');
  }
}

interface StrategyHolder {
  current: CryptoSignatureStrategy | null;
}

const STRATEGY_CACHE: StrategyHolder = {
  current: null,
};

export function getDefaultSignatureStrategy(): CryptoSignatureStrategy {
  if (!STRATEGY_CACHE.current) {
    STRATEGY_CACHE.current = new HighEntropySignatureStrategy();
  }
  return STRATEGY_CACHE.current;
}

/**
 * Singleton com carregamento preguiçoso (lazy initialization) da estratégia padrão.
 */
export const defaultSignatureStrategy: CryptoSignatureStrategy = new Proxy(
  {} as CryptoSignatureStrategy,
  {
    get(_target, prop) {
      const instance = getDefaultSignatureStrategy();
      const value = (instance as unknown as Record<string | symbol, unknown>)[prop];
      if (typeof value === 'function') {
        return value.bind(instance);
      }
      return value;
    },
  }
);
