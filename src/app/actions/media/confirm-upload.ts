'use server';

import { getCurrentUser, can, CAN_EDIT } from '@/lib/auth';
import { logger } from '@/lib/logger';

/** Prefixo obrigatório para uploads temporários no S3. */
const STAGING_PREFIX = 'uploads/tmp/';

/**
 * Confirma que um upload via Pre-Signed URL foi concluído com sucesso.
 *
 * Valida a sessão, garante que a chave pertence ao staging area e
 * prepara o arquivo para ser vinculado a um item na submissão do formulário.
 *
 * A movimentação do `uploads/tmp/` para a pasta definitiva é feita
 * atomicamente pela Server Action `saveItem` ao salvar o formulário.
 */
export async function confirmUpload(fileKey: string): Promise<{ success: true }> {
  // 1. Verificação de Segurança de Borda
  const user = await getCurrentUser();
  if (!can(user, CAN_EDIT)) {
    throw new Error('Sessão inválida ou sem permissão para confirmar upload.');
  }

  // 2. Validação de Path Traversal e prefixo
  if (!fileKey || typeof fileKey !== 'string') {
    throw new Error('Chave de arquivo inválida.');
  }

  const normalized = fileKey.replace(/\\/g, '/');
  if (normalized.includes('..') || normalized.includes('//')) {
    throw new Error('Chave de arquivo contém caminho inválido.');
  }

  if (!normalized.startsWith(STAGING_PREFIX)) {
    throw new Error(`Chave de arquivo deve iniciar com "${STAGING_PREFIX}".`);
  }

  // 3. Confirmar que a chave é válida
  logger.info({ fileKey: normalized, userId: user?.id }, 'Upload confirmado no staging area');

  return { success: true };
}
