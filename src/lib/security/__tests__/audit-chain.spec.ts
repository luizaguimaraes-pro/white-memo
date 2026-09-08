import { describe, it, expect } from 'vitest';
import {
  computeAuditHash,
  verifyAuditChain,
  verifyAndAlertAuditChain,
  canonicalJsonStringify,
  GENESIS_AUDIT_HASH,
  type AuditChainBlock,
} from '../audit-chain';

describe('Cryptographic Audit Chain (NIST SP 800-92 / NSA Provenance)', () => {
  it('garante que a serialização JSON canônica seja determinística independentemente da ordem das chaves', () => {
    const objA = { z: 1, a: 2, m: { y: 'hello', x: 'world' } };
    const objB = { a: 2, m: { x: 'world', y: 'hello' }, z: 1 };

    expect(canonicalJsonStringify(objA)).toBe(canonicalJsonStringify(objB));
  });

  it('valida com sucesso uma cadeia legítima e sequencial de logs de auditoria', () => {
    const block0Data = {
      id: 'log-1',
      userId: 'usr-123',
      action: 'ITEM_PUBLICADO',
      entity: 'Item',
      entityId: 'item-abc',
      before: { status: 'RASCUNHO' },
      after: { status: 'PUBLICADO' },
      createdAt: new Date('2026-09-08T10:00:00Z'),
    };
    const hash0 = computeAuditHash(block0Data, GENESIS_AUDIT_HASH);
    const block0: AuditChainBlock = {
      ...block0Data,
      prevHash: GENESIS_AUDIT_HASH,
      hash: hash0,
    };

    const block1Data = {
      id: 'log-2',
      userId: 'usr-456',
      action: 'COLECAO_CRIADA',
      entity: 'Collection',
      entityId: 'col-xyz',
      before: null,
      after: { title: 'Fotografias Históricas' },
      createdAt: new Date('2026-09-08T11:00:00Z'),
    };
    const hash1 = computeAuditHash(block1Data, hash0);
    const block1: AuditChainBlock = {
      ...block1Data,
      prevHash: hash0,
      hash: hash1,
    };

    const chain: AuditChainBlock[] = [block0, block1];
    const result = verifyAuditChain(chain);

    expect(result.valid).toBe(true);
    expect(result.brokenIndex).toBeUndefined();
  });

  it('detecta imediatamente se um registro no banco for adulterado retroativamente', () => {
    const block0Data = {
      id: 'log-1',
      userId: 'usr-123',
      action: 'ITEM_PUBLICADO',
      entity: 'Item',
      entityId: 'item-abc',
      before: { status: 'RASCUNHO' },
      after: { status: 'PUBLICADO' },
      createdAt: new Date('2026-09-08T10:00:00Z'),
    };
    const hash0 = computeAuditHash(block0Data, GENESIS_AUDIT_HASH);
    const block0: AuditChainBlock = {
      ...block0Data,
      prevHash: GENESIS_AUDIT_HASH,
      hash: hash0,
    };

    // Atacante altera 'action' no PostgreSQL sem recalcular a chave
    const tamperedBlock0: AuditChainBlock = {
      ...block0,
      action: 'ITEM_EXCLUIDO_ILEGITIMAMENTE',
    };

    const result = verifyAuditChain([tamperedBlock0]);
    expect(result.valid).toBe(false);
    expect(result.brokenIndex).toBe(0);
    expect(result.reason).toContain('Assinatura de conteúdo inválida');
  });

  it('detecta se um registro for deletado da cadeia (quebra de elo sequencial)', () => {
    const block0Data = {
      id: 'log-1',
      userId: 'usr-123',
      action: 'LOGIN',
      entity: 'User',
      entityId: 'usr-123',
      createdAt: new Date('2026-09-08T09:00:00Z'),
    };
    const hash0 = computeAuditHash(block0Data, GENESIS_AUDIT_HASH);
    const block0: AuditChainBlock = { ...block0Data, prevHash: GENESIS_AUDIT_HASH, hash: hash0 };

    const block1Data = {
      id: 'log-2',
      userId: 'usr-123',
      action: 'EDIT_SETTINGS',
      entity: 'SystemSetting',
      entityId: 'smtp',
      createdAt: new Date('2026-09-08T09:10:00Z'),
    };
    const hash1 = computeAuditHash(block1Data, hash0);
    const block1: AuditChainBlock = { ...block1Data, prevHash: hash0, hash: hash1 };

    const block2Data = {
      id: 'log-3',
      userId: 'usr-123',
      action: 'LOGOUT',
      entity: 'User',
      entityId: 'usr-123',
      createdAt: new Date('2026-09-08T09:20:00Z'),
    };
    const hash2 = computeAuditHash(block2Data, hash1);
    const block2: AuditChainBlock = { ...block2Data, prevHash: hash1, hash: hash2 };

    // Atacante apaga o bloco 1 (EDIT_SETTINGS) para esconder a ação
    const tamperedChain: AuditChainBlock[] = [block0, block2];
    const result = verifyAuditChain(tamperedChain);

    expect(result.valid).toBe(false);
    expect(result.brokenIndex).toBe(1);
    expect(result.reason).toContain('Quebra de elo na cadeia');
  });

  it('verifyAndAlertAuditChain valida e retorna falha estruturada quando a cadeia é adulterada', async () => {
    const block0Data = {
      id: 'log-1',
      userId: 'usr-1',
      action: 'LOGIN',
      entity: 'User',
      entityId: 'usr-1',
      createdAt: new Date('2026-09-08T09:00:00Z'),
    };
    const block0: AuditChainBlock = {
      ...block0Data,
      prevHash: GENESIS_AUDIT_HASH,
      hash: 'fake-corrupted-hash',
    };

    const res = await verifyAndAlertAuditChain([block0]);
    expect(res.valid).toBe(false);
    expect(res.brokenIndex).toBe(0);
    expect(res.reason).toContain('Assinatura de conteúdo inválida');
  });
});
