import Link from 'next/link';
import Image from 'next/image';
import { HiCalendar, HiFolder, HiArrowRight } from 'react-icons/hi2';
import { Band, SectionHeader } from '@/components/home/band';
import { parseMediaFraming } from '@/lib/media/framing';
import type { SectionComponent } from '@/components/home/types';

/**
 * Seção de Linha do Tempo da Home.
 *
 * Apresenta a trajetória cronológica da instituição através de coleções
 * e marcos temporais históricos ordenados por referenceDate.
 */
export const Timeline: SectionComponent<'timeline'> = async ({ section, ctx }) => {
  const events = await ctx.repo.timeline(section.groupSlug, section.order ?? 'asc');

  const sectionWithId = {
    ...section,
    id: section.id || 'linha-do-tempo',
  };

  const title = section.title || 'Linha do Tempo';
  const description =
    section.description ||
    'Acompanhe os marcos históricos e conjuntos documentais organizados cronologicamente.';

  if (events.length === 0) {
    return (
      <Band section={sectionWithId}>
        <SectionHeader
          title={title}
          description={description}
          align={section.align}
          badge={section.badge}
          showBadge={section.showBadge}
          badgeIcon={section.badgeIcon}
          badgeVariant={section.badgeVariant}
          badgeHref={section.badgeHref}
        />
        <div className="rounded-card border border-dashed border-line bg-surface/50 p-6 sm:p-12 text-center text-ink-muted shadow-xs">
          <HiCalendar className="mx-auto size-10 text-ink-muted/60 mb-3" aria-hidden="true" />
          <p className="text-base font-semibold text-ink">Nenhum marco cronológico encontrado</p>
          <p className="mt-1 text-sm text-ink-2">
            As coleções cadastradas com data de referência aparecerão aqui em ordem cronológica.
          </p>
        </div>
      </Band>
    );
  }

  const years = Array.from(
    new Set(events.map((e) => e.year).filter((y): y is number => y !== null)),
  );

  return (
    <Band section={sectionWithId}>
      <SectionHeader
        title={title}
        description={description}
        align={section.align}
        badge={section.badge}
        showBadge={section.showBadge}
        badgeIcon={section.badgeIcon}
        badgeVariant={section.badgeVariant}
        badgeHref={section.badgeHref}
      />

      {years.length > 1 && (
        <nav
          aria-label="Navegar por anos da linha do tempo"
          className="mb-8 flex flex-wrap items-center gap-2"
        >
          <span className="text-xs font-bold uppercase tracking-wider text-ink-muted mr-1">
            Anos:
          </span>
          {years.map((year) => (
            <a
              key={year}
              href={`#timeline-ano-${year}`}
              className="inline-flex items-center rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold text-ink-2 shadow-2xs transition-all hover:border-action hover:bg-surface-2 hover:text-action focus-visible:outline-2 focus-visible:outline-action"
            >
              {year}
            </a>
          ))}
        </nav>
      )}

      <div className="relative border-l-2 border-line-subtle ml-3 md:ml-6 pl-6 md:pl-10 space-y-10 py-2">
        {events.map((event, index) => {
          const yearAnchorId =
            event.year && (index === 0 || events[index - 1]?.year !== event.year)
              ? `timeline-ano-${event.year}`
              : undefined;

          return (
            <div
              key={event.id}
              id={yearAnchorId}
              className="relative scroll-mt-32 group"
            >
              {/* Marco / Ponto na linha */}
              <div
                className="absolute -left-[31px] md:-left-[47px] top-1.5 flex size-4 items-center justify-center rounded-full bg-action ring-4 ring-page transition-transform duration-200 group-hover:scale-125"
                aria-hidden="true"
              >
                <div className="size-1.5 rounded-full bg-on-action" />
              </div>

              {/* Cabeçalho do marco */}
              <div className="mb-2 flex flex-wrap items-center gap-2">
                {event.dateLabel && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-action/10 px-2.5 py-0.5 text-xs font-bold text-action tracking-wide">
                    <HiCalendar className="size-3.5" aria-hidden="true" />
                    {event.dateLabel}
                  </span>
                )}
                {event.eyebrow && (
                  <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                    {event.eyebrow}
                  </span>
                )}
                {event.groupName && !event.eyebrow && (
                  <span className="text-[11px] font-semibold text-ink-muted">
                    {event.groupName}
                  </span>
                )}
              </div>

              {/* Cartão do marco */}
              <Link
                href={`/c/${event.slug}`}
                className="block rounded-card border border-line bg-raised p-4 sm:p-5 md:p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-action/40 hover:shadow-md focus-visible:outline-2 focus-visible:outline-action"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  {event.coverUrl && (() => {
                    const { cleanUrl, style: framingStyle } = parseMediaFraming(event.coverUrl);
                    return (
                      <div className="relative aspect-video sm:aspect-square w-full sm:w-32 shrink-0 overflow-hidden rounded-lg bg-surface-2">
                        <Image
                          src={cleanUrl || event.coverUrl}
                          alt={event.title}
                          fill
                          unoptimized
                          style={framingStyle}
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                          sizes="(max-width: 640px) 100vw, 128px"
                        />
                      </div>
                    );
                  })()}

                  <div className="min-w-0 flex-1">
                    <h3 className="text-base sm:text-lg font-bold text-ink transition-colors group-hover:text-action break-words [overflow-wrap:anywhere]">
                      {event.title}
                    </h3>

                    {event.description && (
                      <p className="mt-1.5 line-clamp-2 text-xs sm:text-sm text-ink-2 leading-relaxed break-words [overflow-wrap:anywhere]">
                        {event.description}
                      </p>
                    )}

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 sm:gap-4 border-t border-line-subtle pt-3 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-medium text-ink-muted">
                        <HiFolder className="size-3.5 text-action" aria-hidden="true" />
                        {event.itemCount} {event.itemCount === 1 ? 'item' : 'itens'}
                      </span>

                      <span className="inline-flex items-center gap-1 font-semibold text-action group-hover:underline">
                        Explorar acervo
                        <HiArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            </div>
          );
        })}
      </div>
    </Band>
  );
};
