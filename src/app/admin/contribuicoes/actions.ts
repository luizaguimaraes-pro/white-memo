'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { prisma as db } from '@/lib/db';
import { ContributionStatus, PublishStatus } from '@/generated/prisma';
import { requireRole, CAN_PUBLISH, audit, getCurrentUser } from '@/lib/auth';
import { createContributionSchema } from '@/lib/schemas/contribution';
import { checkRateLimit } from '@/lib/security/rate-limiter';
import { extractClientIp } from '@/lib/security/request-guards';

async function getSafeClientIp(): Promise<string> {
  try {
    const headerList = await headers();
    return extractClientIp(headerList);
  } catch {
    return 'unknown';
  }
}

export async function submitContribution(
  itemId: string | undefined, 
  _ignoredClientUserId: string | undefined, 
  content: string, 
  authorName?: string, 
  authorEmail?: string
) {
  // 1. Rate Limit por IP contra flood/spam na tabela Contribution
  const clientIp = await getSafeClientIp();
  const limit = checkRateLimit(`contribution:ip:${clientIp}`, {
    maxRequests: 10,
    windowSeconds: 600,
  });
  if (!limit.success) {
    throw new Error('Muitas contribuições enviadas em um curto intervalo. Aguarde alguns minutos e tente novamente.');
  }

  // 2. Resolução estrita de identidade via sessão JWT no servidor (impede userId spoofing)
  const authenticatedUser = await getCurrentUser().catch(() => null);
  const verifiedUserId = authenticatedUser?.id ?? null;
  const isAnonymous = !verifiedUserId;

  // 3. Validação Zod rigorosa no servidor (tamanho máximo de 600 caracteres, nome e e-mail)
  const parsed = createContributionSchema(isAnonymous).safeParse({
    itemId: itemId?.trim() || undefined,
    content: typeof content === 'string' ? content : '',
    authorName: typeof authorName === 'string' ? authorName : '',
    authorEmail: typeof authorEmail === 'string' ? authorEmail : '',
  });

  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? 'Dados da contribuição inválidos.');
  }

  const validItemId = parsed.data.itemId || null;
  let itemSlugToRevalidate: string | null = null;

  if (validItemId) {
    if (validItemId.length > 64) {
      throw new Error('Identificador de item inválido.');
    }
    const existingItem = await db.item.findFirst({
      where: { id: validItemId, status: PublishStatus.PUBLICADO },
      select: { id: true, slug: true },
    });
    if (!existingItem) {
      throw new Error('Item não encontrado ou indisponível para contribuições.');
    }
    itemSlugToRevalidate = existingItem.slug;
  }

  const resolvedAuthorName =
    parsed.data.authorName?.trim() || authenticatedUser?.name || null;
  const resolvedAuthorEmail =
    parsed.data.authorEmail?.trim().toLowerCase() || authenticatedUser?.email || null;

  await db.contribution.create({
    data: {
      itemId: validItemId,
      userId: verifiedUserId,
      authorName: resolvedAuthorName,
      authorEmail: resolvedAuthorEmail,
      content: parsed.data.content,
    },
  });

  if (itemSlugToRevalidate) {
    revalidatePath(`/item/${itemSlugToRevalidate}`);
  } else if (validItemId) {
    revalidatePath(`/item/${validItemId}`);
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
