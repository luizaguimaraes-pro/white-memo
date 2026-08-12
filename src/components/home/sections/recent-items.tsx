import { ItemCard, EmptyState } from '@/components/acervo';
import { Band, SectionHeader } from '@/components/home/band';
import type { SectionComponent } from '@/components/home/types';

/**
 * Últimos itens publicados — a prova de vida do acervo.
 *
 * Única seção que se mantém visível vazia: numa implantação recém-entregue, o
 * estado vazio explica que o acervo está em catalogação, e isso é informação.
 */
export const RecentItems: SectionComponent<'recent-items'> = async ({ section, ctx }) => {
  const items = await ctx.repo.recentItems(section.limit ?? 8);

  return (
    <Band section={section}>
      <SectionHeader
        title={section.title}
        align={section.align}
        action={{ label: 'Buscar no acervo', href: '/busca' }}
      />
      {items.length === 0 ? (
        <EmptyState
          title="O acervo ainda está sendo catalogado"
          description="Os primeiros itens aparecem aqui assim que a curadoria publicar."
        />
      ) : (
        <div className="grid gap-gutter sm:grid-cols-2 lg:grid-cols-4">
          {items.map((item) => (
            <ItemCard
              key={item.id}
              slug={item.slug}
              title={item.title}
              description={item.description}
              type={item.type}
              dateLabel={item.dateLabel}
              coverUrl={item.coverUrl}
            />
          ))}
        </div>
      )}
    </Band>
  );
};
