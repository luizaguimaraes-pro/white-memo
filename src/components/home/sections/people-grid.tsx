import type { SectionComponent } from '@/components/home/types';
import { Band, SectionHeader, GRID_COLUMNS } from '@/components/home/band';
import { PersonCard } from '@/components/acervo/person-card';

/**
 * Bloco Grade de Pessoas / Personalidades (people-grid).
 *
 * Apresenta uma galeria curada ou filtrada por cargo (ex: presidentes, patronos,
 * pesquisadores) com ordenação cronológica de mandato, nome ou ordem manual.
 */
export const PeopleGrid: SectionComponent<'people-grid'> = async ({ section, ctx }) => {
  const people = await ctx.repo.people({
    roleTitles: section.roleTitles,
    slugs: section.slugs,
    order: section.order,
    limit: section.limit,
  });

  if (!people || people.length === 0) return null;

  const cols = section.columns ?? 4;

  return (
    <Band section={section}>
      {section.title && (
        <SectionHeader
          title={section.title}
          description={section.description}
          align={section.align}
        />
      )}
      <div className={`grid gap-gutter ${GRID_COLUMNS[cols] ?? GRID_COLUMNS[4]}`}>
        {people.map((person) => (
          <PersonCard
            key={person.id}
            person={person}
            cardStyle={section.cardStyle ?? 'card'}
            showRole={section.showRole ?? true}
            showPeriod={section.showPeriod ?? true}
          />
        ))}
      </div>
    </Band>
  );
};
