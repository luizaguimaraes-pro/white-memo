'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { audit, can, CAN_EDIT, getCurrentUser } from '@/lib/auth';
import { AuditAction, AuditEntity } from '@/lib/constants';
import { clearSystemSetting, getSystemSetting, setSystemSetting } from '@/lib/system-settings';
import { storeFiles, deleteStoredFile } from '@/lib/uploads';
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
    // Normaliza qualquer URL de mídia local absoluta (http://localhost:3000/api/media/ ou http://192.168.x.x/api/media/) para caminho relativo (/api/media/)
    const cleanedJson = sectionsJson.replace(/https?:\/\/[^"'\s/]+(\/api\/(media|placeholder)[^"'\s]*)/gi, '$1');
    parsed = JSON.parse(cleanedJson);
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
    action: AuditAction.HOME_ATUALIZADA,
    entity: AuditEntity.SystemSetting,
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
    action: AuditAction.HOME_RESTAURADA,
    entity: AuditEntity.SystemSetting,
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

export interface HomeImageRecord {
  url: string;
  fileName: string;
  sizeBytes: number;
  createdAt: string;
}

export async function uploadHomeImageAction(formData: FormData) {
  const user = await authorize();
  const file = formData.get('file') as File | null;
  if (!file || file.size === 0) {
    throw new Error('Nenhum arquivo de imagem foi enviado.');
  }

  const { stored, rejected } = await storeFiles([file], 'home');
  if (rejected.length > 0) {
    throw new Error(`Falha no upload: ${rejected[0].reason}`);
  }

  const storedFile = stored[0];

  // Registrar a imagem enviada nas configurações dinâmicas da Home no banco (SystemSetting 'home_images')
  const existingImages = (await getSystemSetting<HomeImageRecord[]>('home_images')) ?? [];
  const updatedImages = [
    {
      url: storedFile.url,
      fileName: storedFile.fileName,
      sizeBytes: storedFile.sizeBytes,
      createdAt: new Date().toISOString(),
    },
    ...existingImages,
  ];

  await setSystemSetting('home_images', updatedImages);

  await audit({
    userId: user.id,
    action: AuditAction.HOME_IMAGEM_ENVIADA,
    entity: AuditEntity.SystemSetting,
    entityId: 'home_images',
    after: { url: storedFile.url, fileName: storedFile.fileName },
  });

  return { success: true, url: storedFile.url, fileName: storedFile.fileName };
}

export async function deleteHomeImageAction(url: string) {
  const user = await authorize();
  if (!url) return { success: false };

  // 1. Deletar arquivo do MinIO (ou do disco local)
  await deleteStoredFile(url);

  // 2. Remover o registro das imagens da Home no banco de dados (SystemSetting 'home_images')
  const existingImages = (await getSystemSetting<HomeImageRecord[]>('home_images')) ?? [];
  const updatedImages = existingImages.filter((img) => img.url !== url);
  await setSystemSetting('home_images', updatedImages);

  // 3. Registrar a remoção na auditoria
  await audit({
    userId: user.id,
    action: AuditAction.HOME_IMAGEM_REMOVIDA,
    entity: AuditEntity.SystemSetting,
    entityId: 'home_images',
    before: { url },
  });

  return { success: true };
}


