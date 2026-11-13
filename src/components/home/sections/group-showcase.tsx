import { Band, SectionHeader } from '@/components/home/band';
import { CollectionDeck } from '@/components/home/collection-deck';
import type { SectionComponent } from '@/components/home/types';

/** Vitrine de um grupo da taxonomia — as coleções que ele reúne. */
export const GroupShowcase: SectionComponent<'group-showcase'> = async ({ section, ctx }) => {
  const collections = await ctx.repo.collectionsOfGroup(section.groupSlug, section.limit ?? 6);
  if (collections.length === 0 && !ctx.isDraft) return null;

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
      {collections.length > 0 && (
        <CollectionDeck
          collections={collections}
          display={section.display}
          columns={section.columns}
          label={section.title}
          groupSlug={section.groupSlug}
          searchable={ctx.first}
        />
      )}
    </Band>
  );
};
