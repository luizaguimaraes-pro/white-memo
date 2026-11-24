import Link from 'next/link';
import { ItemCard } from '@/components/acervo';
import { Band, SectionHeader } from '@/components/home/band';
import { Carousel, Slide } from '@/components/home/carousel';
import type { SectionComponent } from '@/components/home/types';
import type { CollectionRow } from '@/lib/home/repository';

/**
 * Uma faixa por coleção do grupo, itens em carrossel.
 *
 * É a forma de apresentar acervo audiovisual: o visitante percorre o grupo
 * inteiro sem abrir uma página por coleção. Coleção sem item publicado é
 * omitida — um título com nada embaixo parece falha de carregamento, não
 * curadoria em andamento.
 */
export const CollectionRows: SectionComponent<'collection-rows'> = async ({ section, ctx }) => {
  const rows = (
    await ctx.repo.collectionRows(section.groupSlug, section.limit ?? 6, section.itemsPerRow ?? 12)
  ).filter((row) => row.items.length > 0);

  if (rows.length === 0) return null;

  const hasHeader = Boolean(
    section.title ||
    section.description ||
    (section.showBadge !== false && section.badge?.trim())
  );

  return (
    <Band section={section}>
      {hasHeader && (
        <SectionHeader
          title={section.title}
          description={section.description}
          align={section.align}
          badge={section.badge}
          showBadge={section.showBadge}
          badgeIcon={section.badgeIcon}
          badgeVariant={section.badgeVariant}
          badgeHref={section.badgeHref}
        />
      )}

      <div className="flex flex-col gap-10 sm:gap-14">
        {rows.map((row) => (
          <Row key={row.id} row={row} />
        ))}
      </div>

      {section.more && (
        <div className="mt-10 flex justify-center">
          <Link
            href={section.more.href}
            className="inline-flex items-center rounded-pill border border-line bg-raised px-8 py-3.5 text-sm font-bold text-link shadow-raised transition-colors hover:bg-action hover:text-on-action"
          >
            {section.more.label}
          </Link>
        </div>
      )}
    </Band>
  );
};

function Row({ row }: { row: CollectionRow }) {
  return (
    <div>
      <div className="mb-5 sm:mb-6 flex flex-wrap items-end justify-between gap-3 min-w-0">
        <h3 className="min-w-0 border-l-4 border-action pl-3 sm:pl-4 font-display text-lg sm:text-xl font-bold tracking-tight uppercase md:text-2xl break-words [overflow-wrap:anywhere]">
          <Link href={`/c/${row.slug}`} className="hover:text-link">
            {row.title}
          </Link>
        </h3>
        <Link
          href={`/c/${row.slug}`}
          className="text-sm font-semibold text-link underline-offset-4 hover:underline"
        >
          Ver coleção →
        </Link>
      </div>

      <Carousel label={row.title} perView={4}>
        {row.items.map((item) => (
          <Slide key={item.id} perView={4}>
            <ItemCard
              slug={item.slug}
              title={item.title}
              description={item.description}
              type={item.type}
              files={item.files}
              dateLabel={item.dateLabel}
              coverUrl={item.coverUrl}
              href={`/item/${item.slug}?c=${row.slug}`}
            />
          </Slide>
        ))}
      </Carousel>
    </div>
  );
}
