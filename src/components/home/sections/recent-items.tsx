import { ItemCard, EmptyState } from '@/components/acervo';
import { Band, SectionHeader, GRID_COLUMNS } from '@/components/home/band';
import { Carousel, Slide } from '@/components/home/carousel';
import type { SectionComponent } from '@/components/home/types';

/**
 * Últimos itens publicados — a prova de vida do acervo.
 *
 * Única seção que se mantém visível vazia: numa implantação recém-entregue, o
 * estado vazio explica que o acervo está em catalogação, e isso é informação.
 */
export const RecentItems: SectionComponent<'recent-items'> = async ({ section, ctx }) => {
  const items = await ctx.repo.recentItems(section.limit ?? 8);

  const display = section.display ?? 'grid';
  const requestedPerView = (section.columns ?? 4) as 2 | 3 | 4 | 5;
  // Garante transbordo: se os itens cabem todos na tela, cada slide fica
  // mais largo para forçar pelo menos 1 slide para fora da viewport.
  const perView = (display === 'carousel' && items.length <= requestedPerView)
    ? Math.max(items.length - 1, 2) as 2 | 3 | 4 | 5
    : requestedPerView;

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
      ) : display === 'carousel' ? (
        <Carousel label={section.title || 'Itens recentes'} perView={perView}>
          {items.map((item) => (
            <Slide key={item.id} perView={perView}>
              <ItemCard
                slug={item.slug}
                title={item.title}
                description={item.description}
                type={item.type}
                dateLabel={item.dateLabel}
                coverUrl={item.coverUrl}
              />
            </Slide>
          ))}
        </Carousel>
      ) : (
        <div className={`grid gap-gutter ${GRID_COLUMNS[section.columns ?? 4]}`}>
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
