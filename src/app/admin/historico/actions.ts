'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { audit, can, CAN_EDIT, getCurrentUser } from '@/lib/auth';
import { AuditAction, AuditEntity } from '@/lib/constants';
import { setSystemSetting, getSystemSetting } from '@/lib/system-settings';

export async function rollbackAuditAction(entryId: string) {
  const user = await getCurrentUser();
  if (!user || !can(user, CAN_EDIT)) {
    throw new Error('Você não tem permissão para realizar restauração de versão.');
  }

  const logEntry = await prisma.auditLog.findUnique({
    where: { id: entryId },
  });

  if (!logEntry) {
    throw new Error('Registro de histórico não encontrado.');
  }

  const stateToRestore = logEntry.before ?? logEntry.after;
  if (!stateToRestore) {
    throw new Error('Este registro não possui dados de estado válidos para restauração.');
  }

  if (logEntry.entity === AuditEntity.SystemSetting) {
    const settingKey = logEntry.entityId;
    const currentState = await getSystemSetting(settingKey);

    await setSystemSetting(settingKey, stateToRestore);

    await audit({
      userId: user.id,
      action: AuditAction.RESTAURACAO_EXECUTADA,
      entity: AuditEntity.SystemSetting,
      entityId: settingKey,
      before: currentState,
      after: stateToRestore,
    });

    revalidatePath('/');
    revalidatePath('/admin');
    revalidatePath('/admin/home');
    revalidatePath('/admin/historico');

    return {
      success: true,
      message: `Configuração '${settingKey}' restaurada com sucesso para a versão selecionada!`,
    };
  }

  throw new Error(`Restauração automática não suportada para o recurso '${logEntry.entity}'.`);
}
