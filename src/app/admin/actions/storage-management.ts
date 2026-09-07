'use server';

import { revalidatePath } from 'next/cache';
import { requireRole, CAN_MANAGE_USERS, audit } from '@/lib/auth';
import { AuditAction, AuditEntity } from '@/lib/constants';
import { logger } from '@/lib/logger';
import {
  getStorageDiagnostics,
  type StorageDiagnostics,
} from '@/lib/storage/diagnostics';
import {
  runStorageCleanup,
  type StorageCleanupResult,
} from '@/lib/storage/garbage-collector';

export type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

/**
 * Consulta em tempo real o diagnóstico operacional de disco, banco e storage da instalação.
 */
export async function getStorageDiagnosticsAction(): Promise<ActionResult<StorageDiagnostics>> {
  try {
    await requireRole(CAN_MANAGE_USERS, '/admin');
    const diagnostics = await getStorageDiagnostics();
    return { success: true, data: diagnostics };
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    logger.error({ err: error }, '[getStorageDiagnosticsAction] Falha ao obter diagnóstico');
    return { success: false, error: errMsg || 'Falha ao consultar diagnóstico de armazenamento.' };
  }
}

/**
 * Executa a higienização do armazenamento (expurga arquivos temporários expirados e mídias órfãs).
 * Registra auditoria imutável detalhada e revalida o cache administrativo.
 */
export async function runStorageCleanupAction(
  options: { dryRun?: boolean } = {}
): Promise<ActionResult<StorageCleanupResult>> {
  try {
    const admin = await requireRole(CAN_MANAGE_USERS, '/admin');
    const result = await runStorageCleanup({ dryRun: options.dryRun });

    await audit({
      userId: admin.id,
      action: AuditAction.HIGIENIZACAO_STORAGE_EXECUTADA,
      entity: AuditEntity.Storage,
      entityId: 'storage_cleanup',
      after: {
        scannedCount: result.scannedCount,
        deletedCount: result.deletedCount,
        preservedCount: result.preservedCount,
        freedBytes: result.freedBytes,
        dryRun: Boolean(options.dryRun),
        errorsCount: result.errors.length,
      },
    });

    revalidatePath('/admin/ambiente');
    return { success: true, data: result };
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    logger.error({ err: error }, '[runStorageCleanupAction] Falha na execução da higienização');
    return { success: false, error: errMsg || 'Erro interno ao higienizar o armazenamento.' };
  }
}
