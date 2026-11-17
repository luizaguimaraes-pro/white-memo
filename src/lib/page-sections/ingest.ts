import { storeFiles, downloadExternalImage, type StoredFile } from '@/lib/uploads';
import type { PageSection, HighlightCard, ThemeCard } from '@/lib/brand/contract';

function pickPreferredWebpUrl(file: Pick<StoredFile, 'url' | 'thumbnailUrl' | 'displayUrl'>): string {
  return file.displayUrl ?? file.thumbnailUrl ?? file.url;
}

/**
 * Percorre as seções de uma página ou da home e garante que qualquer imagem referenciada
 * por link externo (http/https) seja baixada, otimizada e salva no MinIO dentro do escopo
 * correto (ex: `home` ou `pages/${slug}`).
 */
export async function ingestExternalImages(
  sections: PageSection[],
  scope: string,
): Promise<PageSection[]> {
  const result: PageSection[] = [];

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
              const { stored } = await storeFiles([file], scope, { subCategory: 'patrocinadores' });
              if (stored.length > 0) {
                return {
                  ...logo,
                  image: {
                    ...logo.image,
                    src: pickPreferredWebpUrl(stored[0]),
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
          const { stored } = await storeFiles([file], scope, { subCategory: 'hero' });
          if (stored.length > 0) {
            result.push({
              ...section,
              image: { ...section.image, src: pickPreferredWebpUrl(stored[0]) },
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
          const { stored } = await storeFiles([file], scope, { subCategory: 'banners' });
          if (stored.length > 0) {
            result.push({
              ...section,
              image: { ...section.image, src: pickPreferredWebpUrl(stored[0]) },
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
              const { stored } = await storeFiles([file], scope, { subCategory: 'destaques' });
              if (stored.length > 0) {
                return {
                  ...card,
                  image: {
                    ...card.image,
                    alt: card.image?.alt ?? card.title ?? '',
                    src: pickPreferredWebpUrl(stored[0]),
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
              const { stored } = await storeFiles([file], scope, { subCategory: 'cartoes' });
              if (stored.length > 0) {
                return {
                  ...card,
                  illustration: {
                    src: pickPreferredWebpUrl(stored[0]),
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
          const { stored } = await storeFiles([file], scope, { subCategory: 'intro' });
          if (stored.length > 0) {
            result.push({
              ...section,
              image: { ...section.image, src: pickPreferredWebpUrl(stored[0]) },
            });
            continue;
          }
        }
      }
    }

    // 7. Bloco Barra de Navegação
    if (section.type === 'navigation-bar' && section.logoUrl) {
      const src = section.logoUrl.trim();
      if (/^https?:\/\//i.test(src)) {
        const file = await downloadExternalImage(src);
        if (file) {
          const { stored } = await storeFiles([file], scope, { subCategory: 'logos' });
          if (stored.length > 0) {
            result.push({
              ...section,
              logoUrl: pickPreferredWebpUrl(stored[0]),
            });
            continue;
          }
        }
      }
    }

    // 8. Bloco Carrossel de Vídeos
    if (section.type === 'video-carousel' && Array.isArray(section.items)) {
      const updatedItems = await Promise.all(
        section.items.map(async (item) => {
          const src = item?.thumbnailUrl?.trim();
          if (src && /^https?:\/\//i.test(src)) {
            const file = await downloadExternalImage(src);
            if (file) {
              const { stored } = await storeFiles([file], scope, { subCategory: 'videos' });
              if (stored.length > 0) {
                return { ...item, thumbnailUrl: pickPreferredWebpUrl(stored[0]) };
              }
            }
          }
          return item;
        }),
      );
      result.push({ ...section, items: updatedItems });
      continue;
    }

    // 9. Bloco Categorias de Vídeos
    if (section.type === 'video-category' && Array.isArray(section.categories)) {
      const updatedCategories = await Promise.all(
        section.categories.map(async (cat) => {
          if (!Array.isArray(cat.items)) return cat;
          const updatedItems = await Promise.all(
            cat.items.map(async (item) => {
              const src = item?.thumbnailUrl?.trim();
              if (src && /^https?:\/\//i.test(src)) {
                const file = await downloadExternalImage(src);
                if (file) {
                  const { stored } = await storeFiles([file], scope, { subCategory: 'videos' });
                  if (stored.length > 0) {
                    return { ...item, thumbnailUrl: pickPreferredWebpUrl(stored[0]) };
                  }
                }
              }
              return item;
            }),
          );
          return { ...cat, items: updatedItems };
        }),
      );
      result.push({ ...section, categories: updatedCategories });
      continue;
    }

    // 10. Bloco Colunas Lado a Lado
    if (section.type === 'columns' && Array.isArray(section.items)) {
      const updatedItems = await Promise.all(
        section.items.map(async (slot) => {
          const src = slot?.image?.src?.trim();
          if (src && /^https?:\/\//i.test(src)) {
            const file = await downloadExternalImage(src);
            if (file) {
              const { stored } = await storeFiles([file], scope, { subCategory: 'colunas' });
              if (stored.length > 0) {
                return {
                  ...slot,
                  image: {
                    ...slot.image,
                    alt: slot.image?.alt ?? slot.title ?? '',
                    src: pickPreferredWebpUrl(stored[0]),
                  },
                };
              }
            }
          }
          return slot;
        }),
      );
      result.push({ ...section, items: updatedItems });
      continue;
    }

    result.push(section);
  }

  return result;
}

/**
 * Extrai recursivamente todas as URLs de mídias de armazenamento (`/api/media/${scope}/...`)
 * referenciadas nas seções.
 */
export function extractMediaUrls(sections: unknown, scope: string): Set<string> {
  const urls = new Set<string>();
  const prefix = `/api/media/${scope}/`;

  function traverse(obj: unknown) {
    if (!obj || typeof obj !== 'object') return;

    if (Array.isArray(obj)) {
      for (const item of obj) traverse(item);
      return;
    }

    const record = obj as Record<string, unknown>;
    for (const val of Object.values(record)) {
      if (typeof val === 'string') {
        if (val.startsWith(prefix)) {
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
