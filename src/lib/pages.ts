import { cache } from 'react';
import { prisma } from '@/lib/db';
import type { Page } from '@/generated/prisma';
import { PublishStatus } from '@/generated/prisma';

/**
 * Consulta página pelo slug com cache por requisição (React cache).
 * Permite que layout e page compartilhem a mesma consulta sem duplicar queries.
 */
export const getPageBySlug = cache(async (slug: string): Promise<Page | null> => {
  if (!slug) return null;
  try {
    return await prisma.page.findUnique({
      where: { slug },
    });
  } catch {
    return null;
  }
});

/**
 * Consulta página pelo ID.
 */
export async function getPageById(id: string): Promise<Page | null> {
  if (!id) return null;
  try {
    return await prisma.page.findUnique({
      where: { id },
    });
  } catch {
    return null;
  }
}

/**
 * Lista páginas cadastradas, com filtro opcional por status de publicação.
 */
export async function listPages(opts?: { status?: PublishStatus }): Promise<Page[]> {
  try {
    return await prisma.page.findMany({
      where: opts?.status ? { status: opts.status } : undefined,
      orderBy: [
        { position: 'asc' },
        { createdAt: 'desc' },
      ],
    });
  } catch {
    return [];
  }
}
