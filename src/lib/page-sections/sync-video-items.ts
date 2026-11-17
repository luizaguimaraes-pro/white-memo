import { MediaType, PublishStatus } from '@/generated/prisma';
import type { PrismaClient } from '@/generated/prisma';
import type { PageSection, VideoEmbedItem } from '@/lib/brand/contract';
import { getVideoLookupKeys } from '@/lib/acervo';

function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export interface SectionVideoEntry {
  readonly item: VideoEmbedItem;
  readonly contextTitle: string;
}

/**
 * Extrai todos os itens de vídeo configurados em seções `video-carousel` e `video-category`.
 */
export function extractSectionVideoEntries(
  sections: ReadonlyArray<PageSection>,
): SectionVideoEntry[] {
  const entries: SectionVideoEntry[] = [];

  for (const section of sections) {
    if (!section || typeof section !== 'object') continue;

    if (section.type === 'video-carousel' && Array.isArray(section.items)) {
      const ctxTitle = section.title || 'Vídeos';
      for (const item of section.items) {
        if (item?.title?.trim()) {
          entries.push({ item, contextTitle: ctxTitle });
        }
      }
    } else if (section.type === 'video-category' && Array.isArray(section.categories)) {
      const secTitle = section.title || 'Vídeos';
      for (const cat of section.categories) {
        if (!Array.isArray(cat.items)) continue;
        const ctxTitle = cat.categoryTitle?.trim() || secTitle;
        for (const item of cat.items) {
          if (item?.title?.trim()) {
            entries.push({ item, contextTitle: ctxTitle });
          }
        }
      }
    }
  }

  return entries;
}

/**
 * Constrói o slug determinístico de um vídeo de seção para correspondência e persistência.
 */
export function buildSectionVideoSlug(
  title: string,
  itemId?: string,
  fallbackIndex = 0,
): string {
  const baseSlug = slugify(title) || 'video';
  const uniqueSuffix =
    (itemId || `v${fallbackIndex}`).replace(/[^a-z0-9]/gi, '').slice(-6).toLowerCase() ||
    `${fallbackIndex}`;
  return `${baseSlug}-${uniqueSuffix}`.slice(0, 90);
}

export function resolveVideoEmbedUrl(item: VideoEmbedItem): string | null {
  if (item.videoSource === 'NATIVE_UPLOAD' && item.videoUrl?.trim()) {
    return item.videoUrl.trim();
  }
  if (item.videoUrl?.trim()) {
    return item.videoUrl.trim();
  }
  const id = item.embedId?.trim();
  if (!id) return null;

  if (id.includes('<iframe') && id.includes('src=')) {
    const match = id.match(/src=["'](.*?)["']/);
    if (match?.[1]) return match[1].trim();
  }
  if (id.startsWith('http://') || id.startsWith('https://')) return id;
  if (item.embedPlatform === 'YOUTUBE') return `https://www.youtube.com/watch?v=${id}`;
  if (item.embedPlatform === 'VIMEO') return `https://vimeo.com/${id}`;
  return `https://app.iptvmax.com/s/embed?v=${id}`;
}

function inferImageMimeType(url: string): string {
  const clean = url.split(/[?#]/)[0]?.toLowerCase() ?? '';
  if (clean.endsWith('.webp')) return 'image/webp';
  if (clean.endsWith('.png')) return 'image/png';
  return 'image/jpeg';
}

/**
 * Sincroniza os vídeos configurados nas seções `video-carousel` e `video-category`
 * da Home/Páginas com a tabela `Item` (e `MediaFile` para capas) no banco de dados,
 * sem criar coleções artificiais.
 */
export async function syncSectionVideosToDatabase(
  sections: PageSection[],
  customPrisma?: PrismaClient,
): Promise<void> {
  const db = customPrisma ?? (await import('@/lib/db')).prisma;
  const entries = extractSectionVideoEntries(sections);

  for (let i = 0; i < entries.length; i++) {
    const { item: vItem, contextTitle } = entries[i];
    const itemTitle = vItem.title.trim();
    const baseSlug = slugify(itemTitle) || 'video';
    const itemSlug = buildSectionVideoSlug(itemTitle, vItem.id, i);
    const embedUrl = resolveVideoEmbedUrl(vItem);
    const thumbUrl = vItem.thumbnailUrl?.trim() || null;

    if (!embedUrl) continue;

    const embedCandidates = getVideoLookupKeys(embedUrl).filter((k) => !k.startsWith('yt:') && !k.startsWith('vimeo:'));

    try {
      let existing = await db.item.findFirst({
        where: {
          OR: [
            { slug: itemSlug },
            ...embedCandidates.map((candidate) => ({ embedUrl: candidate })),
            { title: { equals: itemTitle, mode: 'insensitive' }, type: MediaType.VIDEO },
          ],
        },
      });

      if (!existing) {
        existing = await db.item.create({
          data: {
            slug: itemSlug,
            title: itemTitle,
            description: vItem.description || null,
            type: MediaType.VIDEO,
            rights: 'Domínio Público',
            status: PublishStatus.PUBLICADO,
            publishedAt: new Date(),
            embedUrl,
            searchText: `${itemTitle} ${contextTitle} vídeo`,
          },
        });
      } else {
        existing = await db.item.update({
          where: { id: existing.id },
          data: {
            title: itemTitle,
            description: vItem.description ?? existing.description,
            type: MediaType.VIDEO,
            embedUrl: embedUrl || existing.embedUrl,
            status: PublishStatus.PUBLICADO,
          },
        });
      }

      if (thumbUrl) {
        const existingFile = await db.mediaFile.findFirst({
          where: { itemId: existing.id },
          orderBy: { position: 'asc' },
        });
        const mimeType = inferImageMimeType(thumbUrl);

        if (!existingFile) {
          await db.mediaFile.create({
            data: {
              itemId: existing.id,
              url: thumbUrl,
              thumbnailUrl: thumbUrl,
              fileName: `${baseSlug}.${mimeType === 'image/webp' ? 'webp' : mimeType === 'image/png' ? 'png' : 'jpg'}`,
              mimeType,
              sizeBytes: 1000,
              position: 0,
            },
          });
        } else if (existingFile.thumbnailUrl !== thumbUrl || existingFile.url !== thumbUrl) {
          await db.mediaFile.update({
            where: { id: existingFile.id },
            data: {
              url: thumbUrl,
              thumbnailUrl: thumbUrl,
              mimeType,
            },
          });
        }
      }
    } catch {
      // Ignora colisão isolada de slug para não interromper o salvamento da página
    }
  }
}
