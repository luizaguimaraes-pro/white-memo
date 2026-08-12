'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { audit, can, CAN_EDIT, getCurrentUser } from '@/lib/auth';
import { clearSystemSetting, getSystemSetting, setSystemSetting } from '@/lib/system-settings';
import type { HomeSection } from '@/lib/brand/contract';

const KEY = 'home_sections';

/**
 * Mesma porta de entrada das demais mutações do painel.
 *
 * A lista de papéis vive em `lib/auth.ts` (`CAN_EDIT`); repetir os nomes aqui
 * criaria um segundo lugar para atualizar quando a permissão mudar — e o que
 * fica esquecido é sempre o que não parece um arquivo de permissão.
 */
async function authorize() {
  const user = await getCurrentUser();
  if (!can(user, CAN_EDIT)) throw new Error('Você não tem permissão para editar a página inicial.');
  return user!;
}

export async function saveHomeSections(sectionsJson: string) {
  const user = await authorize();

  let parsed: HomeSection[];
  try {
    parsed = JSON.parse(sectionsJson);
  } catch (failure) {
    throw new Error(`JSON inválido: ${failure instanceof Error ? failure.message : 'formato'}`);
  }
  if (!Array.isArray(parsed)) throw new Error('A configuração deve ser uma lista de seções.');

  const before = await getSystemSetting<HomeSection[]>(KEY);
  await setSystemSetting(KEY, parsed);

  // A home é a página mais exposta do produto e, até aqui, a única alteração
  // sem registro de autoria. O histórico guarda o antes para dar como
  // desfazer manualmente uma composição derrubada por engano.
  await audit({
    userId: user.id,
    action: 'HOME_ATUALIZADA',
    entity: 'SystemSetting',
    entityId: KEY,
    before,
    after: parsed,
  });

  revalidatePath('/');
  revalidatePath('/admin/home');
}

/**
 * Devolve a home ao que está no arquivo do cliente.
 *
 * Sem isto, o primeiro salvamento tornava `config.home` letra morta para
 * sempre: a chave gravada vence, e atualizar o arquivo num deploy não
 * produzia efeito nenhum — sem erro e sem aviso.
 */
export async function resetHomeSections() {
  const user = await authorize();

  const before = await getSystemSetting<HomeSection[]>(KEY);
  await clearSystemSetting(KEY);

  await audit({
    userId: user.id,
    action: 'HOME_RESTAURADA',
    entity: 'SystemSetting',
    entityId: KEY,
    before,
  });

  revalidatePath('/');
  revalidatePath('/admin/home');
}

export async function searchCollections(q: string) {
  await authorize();
  return prisma.collection.findMany({
    where: { title: { contains: q, mode: 'insensitive' } },
    orderBy: { title: 'asc' },
    take: 20,
    select: { id: true, slug: true, title: true },
  });
}

export async function searchGroups(q: string) {
  await authorize();
  return prisma.group.findMany({
    where: { name: { contains: q, mode: 'insensitive' } },
    orderBy: { name: 'asc' },
    take: 20,
    select: { id: true, slug: true, name: true },
  });
}
