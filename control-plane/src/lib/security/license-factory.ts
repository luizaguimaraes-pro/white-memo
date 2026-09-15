import 'server-only';
import * as crypto from 'node:crypto';
import { LicenseTierEnum } from '@/lib/schemas/license';
import type { CryptoSignatureStrategy } from './signature-strategy';
import { defaultSignatureStrategy } from './signature-strategy';

export interface LicenseCreationParams {
  readonly clientSlug: string;
  readonly plan: LicenseTierEnum;
  readonly maxItems: number;
  readonly maxStorageBytes: bigint;
  readonly allowedDomains: readonly string[];
  readonly features: readonly string[];
  readonly validUntil: Date;
}

export interface CanonicalLicensePayload {
  readonly licenseKey: string;
  readonly clientSlug: string;
  readonly plan: LicenseTierEnum;
  readonly maxItems: number;
  readonly maxStorageBytes: string;
  readonly allowedDomains: readonly string[];
  readonly features: readonly string[];
  readonly issuedAt: string;
  readonly validUntil: string;
  readonly integrityChecksum: string;
}

export interface SignedLicenseResult {
  readonly licenseKey: string;
  readonly canonicalPayloadJson: string;
  readonly signatureBase64: string;
  readonly integrityChecksum: string;
  readonly payload: CanonicalLicensePayload;
}

/**
 * GoF Factory Pattern: Responsável por encapsular a instanciação, geração de chaves,
 * cálculo de hashes de integridade e assinatura de licenças digitais.
 */
export class LicenseFactory {
  /**
   * Gera uma chave de licença de alta entropia formatada no padrão institucional:
   * WMEMO-YYYY-XXXX-XXXX
   */
  public static generateLicenseKey(year: number = new Date().getUTCFullYear()): string {
    const chunk1 = crypto.randomBytes(2).toString('hex').toUpperCase();
    const chunk2 = crypto.randomBytes(2).toString('hex').toUpperCase();
    return `WMEMO-${year}-${chunk1}-${chunk2}`;
  }

  /**
   * Gera o hash SHA-256 de integridade para verificação rápida de adulteração.
   */
  public static computeIntegrityChecksum(data: string): string {
    return crypto.createHash('sha256').update(data, 'utf-8').digest('hex');
  }

  /**
   * Monta a estrutura canônica e determinística de metadados da licença.
   */
  public static buildCanonicalPayload(
    licenseKey: string,
    params: LicenseCreationParams,
    issuedAt: Date = new Date()
  ): { payload: CanonicalLicensePayload; canonicalJson: string } {
    const rawDataToHash = [
      licenseKey,
      params.clientSlug,
      params.plan,
      params.maxItems.toString(),
      params.maxStorageBytes.toString(),
      [...params.allowedDomains].sort().join(','),
      [...params.features].sort().join(','),
      issuedAt.toISOString(),
      params.validUntil.toISOString(),
    ].join('|');

    const integrityChecksum = this.computeIntegrityChecksum(rawDataToHash);

    const payload: CanonicalLicensePayload = {
      licenseKey,
      clientSlug: params.clientSlug,
      plan: params.plan,
      maxItems: params.maxItems,
      maxStorageBytes: params.maxStorageBytes.toString(),
      allowedDomains: [...params.allowedDomains].sort(),
      features: [...params.features].sort(),
      issuedAt: issuedAt.toISOString(),
      validUntil: params.validUntil.toISOString(),
      integrityChecksum,
    };

    // Serialização JSON canônica (chaves ordenadas lexicograficamente)
    const canonicalJson = JSON.stringify(payload, Object.keys(payload).sort());

    return { payload, canonicalJson };
  }

  /**
   * Constrói e assina digitalmente uma nova licença utilizando a estratégia criptográfica especificada.
   */
  public static async createSignedLicense(
    params: LicenseCreationParams,
    strategy: CryptoSignatureStrategy = defaultSignatureStrategy
  ): Promise<SignedLicenseResult> {
    const licenseKey = this.generateLicenseKey();
    const { payload, canonicalJson } = this.buildCanonicalPayload(licenseKey, params);
    const signatureBase64 = await strategy.sign(canonicalJson);

    return {
      licenseKey,
      canonicalPayloadJson: canonicalJson,
      signatureBase64,
      integrityChecksum: payload.integrityChecksum,
      payload,
    };
  }
}
