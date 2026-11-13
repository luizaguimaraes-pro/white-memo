import type { SectionComponent } from '@/components/home/types';
import { Band, SectionHeader, GRID_COLUMNS } from '@/components/home/band';
import { PersonCard } from '@/components/acervo/person-card';
import { LuUsers as Users } from 'react-icons/lu';

/**
 * Bloco Grade de Pessoas / Personalidades (people-grid).
 *
 * Apresenta uma galeria curada ou filtrada por cargo (ex: presidentes, patronos,
 * pesquisadores) com ordenação cronológica de mandato, nome ou ordem manual.
 */
export const PeopleGrid: SectionComponent<'people-grid'> = async ({ section, ctx }) => {
  const hasSlugs = Boolean(section.slugs && section.slugs.length > 0);
  const hasRoles = Boolean(section.roleTitles && section.roleTitles.length > 0);

  const people =
    hasSlugs || hasRoles
      ? await ctx.repo.people({
          roleTitles: section.roleTitles,
          slugs: section.slugs,
          order: section.order,
          limit: section.limit,
        })
      : [];

  const hasPeople = Boolean(people && people.length > 0);
  const isBadgeVisible = section.showBadge !== undefined ? section.showBadge : Boolean(section.badge?.trim());
  const badgeText = isBadgeVisible ? (section.badge?.trim() || null) : null;
  const hasHeader = Boolean(section.title || section.description || badgeText || section.action);

  if (!hasPeople) {
    if (!ctx.isDraft) return null;

    return (
      <Band section={section}>
        {hasHeader && (
          <SectionHeader
            title={section.title}
            badge={badgeText ?? undefined}
            badgeIcon={section.badgeIcon}
            badgeVariant={section.badgeVariant}
            badgeHref={section.badgeHref}
            description={section.description}
            align={section.align}
            action={section.action}
          />
        )}
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-amber-300/80 bg-amber-50/50 dark:border-amber-700/50 dark:bg-amber-950/20 p-8 text-center my-4">
          <Users className="h-8 w-8 text-amber-800/60 dark:text-amber-200/60 mb-2" />
          <p className="text-sm font-semibold text-amber-950 dark:text-amber-200">
            Grade de pessoas (em rascunho)
          </p>
          <p className="text-xs text-amber-900/70 dark:text-amber-300/70 mt-1 max-w-sm">
            Nenhuma personalidade foi adicionada ainda. As pessoas selecionadas no painel de edição aparecerão aqui.
          </p>
        </div>
      </Band>
    );
  }

  const isHorizontal = section.cardStyle === 'horizontal';
  const defaultCols = isHorizontal ? 2 : 4;
  // Para cartões horizontais, limitar a no máximo 2 colunas para nunca espremer o cartão em formato vertical
  const rawCols = section.columns ?? defaultCols;
  const cols = isHorizontal ? Math.min(rawCols, 2) : rawCols;

  return (
    <Band section={section}>
      {hasHeader && (
        <SectionHeader
          title={section.title}
          badge={badgeText ?? undefined}
          badgeIcon={section.badgeIcon}
          badgeVariant={section.badgeVariant}
          badgeHref={section.badgeHref}
          description={section.description}
          align={section.align}
          action={section.action}
        />
      )}
      <div className={`grid gap-4 sm:gap-5 lg:gap-6 ${GRID_COLUMNS[cols] ?? GRID_COLUMNS[defaultCols]}`}>
        {people.map((person) => (
          <PersonCard
            key={person.id}
            person={person}
            cardStyle={section.cardStyle ?? 'card'}
            cardSize={section.cardSize ?? 'normal'}
            photoWidth={section.photoWidth ?? 'medium'}
            rolesDisplay={section.rolesDisplay ?? 'primary'}
            showRole={section.showRole ?? true}
            showPeriod={section.showPeriod ?? true}
            visibleRoleTitles={section.roleTitles}
            descriptionLines={section.descriptionLines ?? (isHorizontal ? 0 : 4)}
          />
        ))}
      </div>
    </Band>
  );
};
