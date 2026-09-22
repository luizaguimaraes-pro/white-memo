'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { PublishStatus, CollectionKind } from '@/generated/prisma';
import { audit, can, CAN_EDIT, getCurrentUser } from '@/lib/auth';
import { AuditAction, AuditEntity } from '@/lib/constants';
import { clearSystemSetting, getSystemSetting, setSystemSetting } from '@/lib/system-settings';
import { storeFiles, deleteStoredFile, downloadExternalImage } from '@/lib/uploads';
import type { HomeSection, HighlightCard, ThemeCard } from '@/lib/brand/contract';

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

/**
 * Percorre as seções da Home e garante que qualquer imagem referenciada por link externo
 * (http/https) seja baixada, otimizada e salva no Bucket MinIO na pasta correta
 * (ex: home/patrocinadores/, home/hero/, home/banners/, home/destaques/).
 */
async function ingestExternalImagesInSections(sections: HomeSection[]): Promise<HomeSection[]> {
  const result: HomeSection[] = [];

  for (const section of sections) {
    if (!section || typeof section !== 'object') {
      result.push(section);
      continue;
    }

    // 1. Bloco Patrocinadores & Clientes
    if (section.type === 'partner-gallery' && Array.isArray(section.logos)) {
      const updatedLogos = await Promise.all(
        section.logos.map(async (logo) => {
          const src = logo?.image?.src?.trim();
          if (src && /^https?:\/\//i.test(src)) {
            const file = await downloadExternalImage(src);
            if (file) {
              const { stored } = await storeFiles([file], 'home', { subCategory: 'patrocinadores' });
              if (stored.length > 0) {
                return {
                  ...logo,
                  image: {
                    ...logo.image,
                    src: stored[0].url,
                  },
                };
              }
            }
          }
          return logo;
        }),
      );
      result.push({ ...section, logos: updatedLogos });
      continue;
    }

    // 2. Bloco Hero Principal
    if (section.type === 'hero' && section.image?.src) {
      const src = section.image.src.trim();
      if (/^https?:\/\//i.test(src)) {
        const file = await downloadExternalImage(src);
        if (file) {
          const { stored } = await storeFiles([file], 'home', { subCategory: 'hero' });
          if (stored.length > 0) {
            result.push({
              ...section,
              image: { ...section.image, src: stored[0].url },
            });
            continue;
          }
        }
      }
    }

    // 3. Bloco Banner / Mídia
    if (section.type === 'banner' && section.image?.src) {
      const src = section.image.src.trim();
      if (/^https?:\/\//i.test(src)) {
        const file = await downloadExternalImage(src);
        if (file) {
          const { stored } = await storeFiles([file], 'home', { subCategory: 'banners' });
          if (stored.length > 0) {
            result.push({
              ...section,
              image: { ...section.image, src: stored[0].url },
            });
            continue;
          }
        }
      }
    }

    // 4. Bloco Destaques Livres
    if (section.type === 'highlights' && Array.isArray(section.cards)) {
      const updatedCards: HighlightCard[] = await Promise.all(
        section.cards.map(async (card): Promise<HighlightCard> => {
          const src = card?.image?.src?.trim();
          if (src && /^https?:\/\//i.test(src)) {
            const file = await downloadExternalImage(src);
            if (file) {
              const { stored } = await storeFiles([file], 'home', { subCategory: 'destaques' });
              if (stored.length > 0) {
                return {
                  ...card,
                  image: {
                    ...card.image,
                    alt: card.image?.alt ?? card.title ?? '',
                    src: stored[0].url,
                  },
                };
              }
            }
          }
          return {
            ...card,
            image: {
              ...card.image,
              src: card.image?.src ?? '',
              alt: card.image?.alt ?? card.title ?? '',
            },
          };
        }),
      );
      result.push({ ...section, cards: updatedCards });
      continue;
    }

    // 5. Bloco Cartões Temáticos
    if (section.type === 'theme-cards' && Array.isArray(section.cards)) {
      const updatedCards: ThemeCard[] = await Promise.all(
        section.cards.map(async (card): Promise<ThemeCard> => {
          const illuSrc = card?.illustration?.src?.trim();
          if (illuSrc && /^https?:\/\//i.test(illuSrc)) {
            const file = await downloadExternalImage(illuSrc);
            if (file) {
              const { stored } = await storeFiles([file], 'home', { subCategory: 'cartoes' });
              if (stored.length > 0) {
                return {
                  ...card,
                  illustration: {
                    src: stored[0].url,
                    alt: card.illustration?.alt ?? '',
                  },
                };
              }
            }
          }
          return card;
        }),
      );
      result.push({ ...section, cards: updatedCards });
      continue;
    }

    // 6. Bloco Introdução
    if (section.type === 'intro' && section.image?.src) {
      const src = section.image.src.trim();
      if (/^https?:\/\//i.test(src)) {
        const file = await downloadExternalImage(src);
        if (file) {
          const { stored } = await storeFiles([file], 'home', { subCategory: 'intro' });
          if (stored.length > 0) {
            result.push({
              ...section,
              image: { ...section.image, src: stored[0].url },
            });
            continue;
          }
        }
      }
    }

    result.push(section);
  }

  return result;
}

/**
 * Extrai recursivamente todas as URLs de mídias de armazenamento (/api/media/home/...)
 * referenciadas nas seções da Home.
 */
function extractMediaUrlsFromSections(sections: unknown): Set<string> {
  const urls = new Set<string>();

  function traverse(obj: unknown) {
    if (!obj || typeof obj !== 'object') return;

    if (Array.isArray(obj)) {
      for (const item of obj) traverse(item);
      return;
    }

    const record = obj as Record<string, unknown>;
    for (const val of Object.values(record)) {
      if (typeof val === 'string') {
        if (val.startsWith('/api/media/home/')) {
          urls.add(val);
        }
      } else if (typeof val === 'object' && val !== null) {
        traverse(val);
      }
    }
  }

  traverse(sections);
  return urls;
}

export async function saveHomeSections(sectionsJson: string) {
  const user = await authorize();

  const parseSections = (rawJson: string): HomeSection[] => {
    try {
      const raw = JSON.parse(rawJson);
      if (!Array.isArray(raw)) throw new Error('A lista de seções precisa ser um array.');
      return raw as HomeSection[];
    } catch (err) {
      if (err instanceof SyntaxError) throw new Error('JSON inválido.');
      throw err;
    }
  };

  const parsed = parseSections(sectionsJson);

  // Auto-ingestão de qualquer imagem com link externo para o MinIO
  const ingestedSections = await ingestExternalImagesInSections(parsed);

  const before = await getSystemSetting<HomeSection[]>(KEY);
  await setSystemSetting(KEY, ingestedSections);

  // Sincronizar armazenamento: remover do MinIO imagens que foram retiradas da composição da Home
  if (before && Array.isArray(before)) {
    const beforeUrls = extractMediaUrlsFromSections(before);
    const afterUrls = extractMediaUrlsFromSections(parsed);

    const orphanedUrls = Array.from(beforeUrls).filter((url) => !afterUrls.has(url));
    if (orphanedUrls.length > 0) {
      for (const url of orphanedUrls) {
        await deleteStoredFile(url);
      }

      const existingImages = (await getSystemSetting<HomeImageRecord[]>('home_images')) ?? [];
      const updatedImages = existingImages.filter((img) => !orphanedUrls.includes(img.url));
      await setSystemSetting('home_images', updatedImages);
    }
  }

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
  return { success: true, sections: parsed };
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
  return { success: true };
}

export async function searchCollections(q: string) {
  await authorize();
  return prisma.collection.findMany({
    where: { title: { contains: q, mode: 'insensitive' } },
    orderBy: { title: 'asc' },
    take: 20,
    select: { id: true, slug: true, title: true, coverUrl: true },
  });
}

export async function getCollectionsBySlugs(slugs: string[]) {
  await authorize();
  if (!slugs || slugs.length === 0) return [];
  return prisma.collection.findMany({
    where: { slug: { in: slugs } },
    select: {
      id: true,
      slug: true,
      title: true,
      description: true,
      coverUrl: true,
      eyebrow: true,
      _count: { select: { items: true } },
    },
  });
}

export async function getDistinctPersonRoleTitles(): Promise<string[]> {
  await authorize();
  const roles = await prisma.personRole.findMany({
    distinct: ['title'],
    select: { title: true },
    orderBy: { title: 'asc' },
  });
  return roles.map((r) => r.title).filter(Boolean);
}

export async function searchPeople(q: string) {
  await authorize();
  return prisma.person.findMany({
    where: { name: { contains: q, mode: 'insensitive' } },
    orderBy: { name: 'asc' },
    take: 20,
    select: {
      id: true,
      slug: true,
      name: true,
      role: true,
      coverUrl: true,
      roles: {
        select: { id: true, title: true, period: true, color: true },
        orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
      },
    },
  });
}

export async function getPeopleBySlugs(slugs: string[]) {
  await authorize();
  if (!slugs || slugs.length === 0) return [];
  return prisma.person.findMany({
    where: { slug: { in: slugs } },
    select: {
      id: true,
      slug: true,
      name: true,
      role: true,
      coverUrl: true,
      roles: {
        select: { id: true, title: true, period: true, color: true },
        orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
      },
    },
  });
}

export async function getFeaturedCollectionsPreview(slugs?: string[], limit: number = 6) {
  await authorize();
  if (slugs && slugs.length > 0) {
    const collections = await prisma.collection.findMany({
      where: { slug: { in: slugs } },
      select: {
        id: true,
        slug: true,
        title: true,
        description: true,
        coverUrl: true,
        eyebrow: true,
        _count: { select: { items: true } },
      },
    });
    const map = new Map(collections.map((c) => [c.slug, c]));
    return slugs.map((s) => map.get(s)).filter(Boolean) as typeof collections;
  }

  return prisma.collection.findMany({
    where: { status: PublishStatus.PUBLICADO, kind: CollectionKind.PADRAO },
    orderBy: [{ featured: 'desc' }, { position: 'asc' }, { publishedAt: 'desc' }],
    take: limit,
    select: {
      id: true,
      slug: true,
      title: true,
      description: true,
      coverUrl: true,
      eyebrow: true,
      _count: { select: { items: true } },
    },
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
  const subCategory = (formData.get('subCategory') as string) || 'geral';

  if (!file || file.size === 0) {
    throw new Error('Nenhum arquivo de imagem foi enviado.');
  }

  const { stored, rejected } = await storeFiles([file], 'home', { subCategory });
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
    after: { url: storedFile.url, fileName: storedFile.fileName, subCategory },
  });

  return { success: true, url: storedFile.url, fileName: storedFile.fileName };
}

export async function importHomeImageByUrlAction(url: string, subCategory = 'geral') {
  const user = await authorize();
  const trimmed = url?.trim();
  if (!trimmed) {
    throw new Error('URL da imagem não pode ser vazia.');
  }

  // Se já for uma URL do próprio bucket/sistema, apenas retorna
  if (trimmed.startsWith('/api/media/')) {
    return { success: true, url: trimmed };
  }

  // Baixar do link externo e salvar na pasta contextual correspondente no MinIO
  const file = await downloadExternalImage(trimmed);
  if (!file) {
    // Se não for possível baixar via backend (ex: restrição do site externo), aceita a URL direta como fallback
    return { success: true, url: trimmed };
  }

  const { stored, rejected } = await storeFiles([file], 'home', { subCategory });
  if (rejected.length > 0 || stored.length === 0) {
    return { success: true, url: trimmed };
  }

  const storedFile = stored[0];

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
    after: { url: storedFile.url, fileName: storedFile.fileName, subCategory },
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
