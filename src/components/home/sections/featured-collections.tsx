import { Band, SectionHeader } from '@/components/home/band';
import { CollectionDeck } from '@/components/home/collection-deck';
import type { SectionComponent } from '@/components/home/types';

/**
 * Coleções em destaque. Sem `slugs`, usa as marcadas como destaque no painel —
 * assim a curadoria muda a home sem pedir alteração de configuração.
 */
export const FeaturedCollections: SectionComponent<'featured-collections'> = async ({
  section,
  ctx,
}) => {
  const collections = await ctx.repo.featuredCollections(section.limit ?? 6, section.slugs);
  // Seção sem conteúdo não vira espaço vazio: some até a curadoria publicar.
  if (collections.length === 0) return null;

  return (
    <Band section={section}>
      <SectionHeader
        title={section.title}
        description={section.description}
        align={section.align}
        action={section.action}
        badge={section.badge}
        showBadge={section.showBadge}
        badgeIcon={section.badgeIcon}
        badgeVariant={section.badgeVariant}
        badgeHref={section.badgeHref}
      />
      <CollectionDeck
        collections={collections}
        display={section.display}
        columns={section.columns}
        cardStyle={section.cardStyle}
        label={section.title}
      />
    </Band>
  );
};
