import crypto from 'node:crypto';
import {
  dispatchSecurityAlert,
  SECURITY_ALERT_TYPE,
  SECURITY_SEVERITY,
} from './alerts';

export interface AuditChainPayload {
  readonly id: string;
  readonly userId: string | null;
  readonly action: string;
  readonly entity: string;
  readonly entityId: string;
  readonly before?: unknown;
  readonly after?: unknown;
  readonly createdAt: Date | string;
}

export interface AuditChainBlock extends AuditChainPayload {
  readonly prevHash: string;
  readonly hash: string;
}

export interface ChainVerificationResult {
  readonly valid: boolean;
  readonly brokenIndex?: number;
  readonly reason?: string;
}

export const DEFAULT_GENESIS_AUDIT_HASH =
  '62973950669b76c8bb8b839ef4167e411b0e352ef168eb4c0b4ebf51950e3b97';

/** Retorna o hash gênesis configurado em AUDIT_GENESIS_HASH ou o padrão do sistema. */
export function getGenesisAuditHash(): string {
  const custom = process.env.AUDIT_GENESIS_HASH?.trim();
  if (custom && /^[0-9a-fA-F]{64}$/.test(custom)) {
    return custom.toLowerCase();
  }
  return DEFAULT_GENESIS_AUDIT_HASH;
}

export const GENESIS_AUDIT_HASH = getGenesisAuditHash();

/** Serialização canônica determinística (RFC 8785). */
export function canonicalJsonStringify(data: unknown): string {
  if (data === null || data === undefined) {
    return '';
  }
  if (typeof data !== 'object') {
    return JSON.stringify(data);
  }
  if (Array.isArray(data)) {
    return `[${data.map(canonicalJsonStringify).join(',')}]`;
  }
  const obj = data as Record<string, unknown>;
  const sortedKeys = Object.keys(obj).sort();
  const pairs = sortedKeys.map(
    (key) => `${JSON.stringify(key)}:${canonicalJsonStringify(obj[key])}`,
  );
  return `{${pairs.join(',')}}`;
}

/** Calcula o hash SHA-256 encadeado da entrada de auditoria. */
export function computeAuditHash(entry: AuditChainPayload, prevHash: string): string {
  const canonicalBefore = canonicalJsonStringify(entry.before);
  const canonicalAfter = canonicalJsonStringify(entry.after);
  const timestamp =
    entry.createdAt instanceof Date
      ? entry.createdAt.toISOString()
      : new Date(entry.createdAt).toISOString();

  const preimage = [
    prevHash,
    entry.id,
    entry.userId ?? 'SYSTEM',
    entry.action,
    entry.entity,
    entry.entityId,
    canonicalBefore,
    canonicalAfter,
    timestamp,
  ].join('|');

  return crypto.createHash('sha256').update(preimage, 'utf8').digest('hex');
}

/** Verifica a integridade da cadeia de auditoria e detecta adulterações. */
export function verifyAuditChain(
  chain: readonly AuditChainBlock[],
  customGenesis?: string,
): ChainVerificationResult {
  let expectedPrevHash = customGenesis || getGenesisAuditHash();

  for (let i = 0; i < chain.length; i++) {
    const block = chain[i];

    if (block.prevHash !== expectedPrevHash) {
      return {
        valid: false,
        brokenIndex: i,
        reason: `Quebra de elo na cadeia: o bloco #${i} esperava prevHash "${expectedPrevHash}", mas encontrou "${block.prevHash}".`,
      };
    }

    const calculatedHash = computeAuditHash(block, block.prevHash);
    if (calculatedHash !== block.hash) {
      return {
        valid: false,
        brokenIndex: i,
        reason: `Assinatura de conteúdo inválida no bloco #${i}: os dados do log foram adulterados ou corrompidos.`,
      };
    }

    expectedPrevHash = block.hash;
  }

  return { valid: true };
}

/** Valida a cadeia de auditoria e despacha alerta em caso de violação. */
export async function verifyAndAlertAuditChain(
  chain: readonly AuditChainBlock[],
  customGenesis?: string,
): Promise<ChainVerificationResult> {
  const result = verifyAuditChain(chain, customGenesis);
  if (!result.valid) {
    await dispatchSecurityAlert({
      type: SECURITY_ALERT_TYPE.AUDIT_CHAIN_CORRUPTED,
      severity: SECURITY_SEVERITY.CRITICAL,
      message: `Integridade da cadeia de auditoria violada: ${result.reason}`,
      details: { brokenIndex: result.brokenIndex, reason: result.reason },
    }).catch(() => {});
  }
  return result;
}
