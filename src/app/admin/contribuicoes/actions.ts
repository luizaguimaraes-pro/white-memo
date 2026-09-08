'use server';

import { revalidatePath } from 'next/cache';
import { prisma as db } from '@/lib/db';
import { ContributionStatus } from '@/generated/prisma';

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
  await db.contribution.update({
    where: { id },
    data: { status: ContributionStatus.APROVADO }
  });
  revalidatePath('/admin/contribuicoes');
}

export async function rejectContribution(id: string) {
  await db.contribution.update({
    where: { id },
    data: { status: ContributionStatus.REJEITADO }
  });
  revalidatePath('/admin/contribuicoes');
}

export async function deleteContribution(id: string) {
  await db.contribution.delete({ where: { id } });
  revalidatePath('/admin/contribuicoes');
}
