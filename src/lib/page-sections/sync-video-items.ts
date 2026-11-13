import { MediaType, PublishStatus } from '@/generated/prisma';
import type { PrismaClient } from '@/generated/prisma';
import type { PageSection, VideoEmbedItem } from '@/lib/brand/contract';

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
    if (match?.[1]) return match[1];
  }
  if (id.startsWith('http://') || id.startsWith('https://')) return id;
  if (item.embedPlatform === 'YOUTUBE') return `https://www.youtube.com/watch?v=${id}`;
  if (item.embedPlatform === 'VIMEO') return `https://vimeo.com/${id}`;
  return `https://app.iptvmax.com/s/embed?v=${id}`;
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
  const entries: Array<{ item: VideoEmbedItem; contextTitle: string }> = [];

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

  for (let i = 0; i < entries.length; i++) {
    const { item: vItem, contextTitle } = entries[i];
    const itemTitle = vItem.title.trim();
    const baseSlug = slugify(itemTitle) || 'video';
    const uniqueSuffix = (vItem.id || `v${i}`).replace(/[^a-z0-9]/gi, '').slice(-6).toLowerCase() || `${i}`;
    const itemSlug = `${baseSlug}-${uniqueSuffix}`.slice(0, 90);
    const embedUrl = resolveVideoEmbedUrl(vItem);
    const thumbUrl = vItem.thumbnailUrl?.trim() || null;

    if (!embedUrl) continue;

    try {
      let existing = await db.item.findFirst({
        where: {
          OR: [
            { slug: itemSlug },
            { embedUrl },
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

        if (!existingFile) {
          await db.mediaFile.create({
            data: {
              itemId: existing.id,
              url: thumbUrl,
              thumbnailUrl: thumbUrl,
              fileName: `${baseSlug}.jpg`,
              mimeType: 'image/jpeg',
              sizeBytes: 1000,
              position: 0,
            },
          });
        } else if (existingFile.thumbnailUrl !== thumbUrl) {
          await db.mediaFile.update({
            where: { id: existingFile.id },
            data: {
              url: thumbUrl,
              thumbnailUrl: thumbUrl,
            },
          });
        }
      }
    } catch {
      // Ignora colisão isolada de slug para não interromper o salvamento da página
    }
  }
}
