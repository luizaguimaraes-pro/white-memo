'use server';

import { revalidatePath } from 'next/cache';
import { prisma as db } from '@/lib/db';
import { ContributionStatus } from '@/generated/prisma';
import { requireRole, CAN_PUBLISH, audit } from '@/lib/auth';

export async function submitContribution(
  itemId: string | undefined, 
  userId: string | undefined, 
  content: string, 
  authorName?: string, 
  authorEmail?: string
) {
  if (!content.trim()) throw new Error("O conteúdo não pode estar vazio.");
  
  await db.contribution.create({
    data: {
      itemId: itemId || null,
      userId: userId || null,
      authorName: authorName || null,
      authorEmail: authorEmail || null,
      content,
    }
  });

  if (itemId) {
    revalidatePath(`/item/${itemId}`);
  }
  revalidatePath('/contribuir');
  revalidatePath('/admin/contribuicoes');
}

export async function approveContribution(id: string) {
  const user = await requireRole(CAN_PUBLISH);
  const before = await db.contribution.findUnique({ where: { id } });
  await db.contribution.update({
    where: { id },
    data: { status: ContributionStatus.APROVADO }
  });
  await audit({ userId: user.id, action: 'CONTRIBUICAO_APROVADA', entity: 'Contribution', entityId: id, before, after: { status: ContributionStatus.APROVADO } });
  revalidatePath('/admin/contribuicoes');
}

export async function rejectContribution(id: string) {
  const user = await requireRole(CAN_PUBLISH);
  const before = await db.contribution.findUnique({ where: { id } });
  await db.contribution.update({
    where: { id },
    data: { status: ContributionStatus.REJEITADO }
  });
  await audit({ userId: user.id, action: 'CONTRIBUICAO_REJEITADA', entity: 'Contribution', entityId: id, before, after: { status: ContributionStatus.REJEITADO } });
  revalidatePath('/admin/contribuicoes');
}

export async function deleteContribution(id: string) {
  const user = await requireRole(CAN_PUBLISH);
  const before = await db.contribution.findUnique({ where: { id } });
  await db.contribution.delete({ where: { id } });
  await audit({ userId: user.id, action: 'CONTRIBUICAO_EXCLUIDA', entity: 'Contribution', entityId: id, before });
  revalidatePath('/admin/contribuicoes');
}
