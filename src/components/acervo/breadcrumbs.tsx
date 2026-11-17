'use client';

import Link from 'next/link';
import {
  LuHouse,
  LuLayers,
  LuFolder,
  LuUser,
  LuSearch,
  LuFileText,
  LuChevronRight,
  LuChevronDown,
} from 'react-icons/lu';
import { getMediaIcon } from './media-icons';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { generateBreadcrumbJsonLd } from '@/lib/acervo/breadcrumbs';
import type {
  BreadcrumbKind,
  AlternateCollection,
} from '@/lib/acervo/breadcrumbs';
import type { MediaType } from '@/generated/prisma';
import { cn } from '@/lib/utils';

export interface BreadcrumbItem {
  readonly label: string;
  readonly href?: string;
  readonly kind?: BreadcrumbKind;
  readonly mediaType?: MediaType;
}

export interface BreadcrumbsProps {
  readonly trail: ReadonlyArray<BreadcrumbItem>;
  readonly alternateCollections?: ReadonlyArray<AlternateCollection>;
  readonly itemSlug?: string;
  readonly className?: string;
  readonly baseUrl?: string;
}

function renderKindIcon(crumb: BreadcrumbItem, index: number) {
  // 1. Início / Raiz
  if (crumb.kind === 'home' || (index === 0 && crumb.label.toLowerCase() === 'início')) {
    return <LuHouse size={13} className="shrink-0 text-ink-muted/80" />;
  }

  // 2. Grupo
  if (crumb.kind === 'group') {
    return <LuLayers size={13} className="shrink-0 text-ink-muted/80" />;
  }

  // 3. Coleção
  if (crumb.kind === 'collection') {
    return <LuFolder size={13} className="shrink-0 text-ink-muted/80" />;
  }

  // 4. Personalidade
  if (crumb.kind === 'person') {
    return <LuUser size={13} className="shrink-0 text-ink-muted/80" />;
  }

  // 5. Busca
  if (crumb.kind === 'search') {
    return <LuSearch size={13} className="shrink-0 text-ink-muted/80" />;
  }

  // 6. Página Personalizável
  if (crumb.kind === 'page') {
    return <LuFileText size={13} className="shrink-0 text-ink-muted/80" />;
  }

  // 7. Item de Acervo com Ícone Específico de Mídia
  if (crumb.mediaType) {
    const MediaIcon = getMediaIcon(crumb.mediaType);
    return <MediaIcon className="size-3.5 shrink-0 text-ink-muted/80" />;
  }

  return null;
}

export function Breadcrumbs({
  trail,
  alternateCollections = [],
  itemSlug,
  className,
  baseUrl = '',
}: BreadcrumbsProps) {
  if (!trail || trail.length === 0) return null;

  const jsonLd = generateBreadcrumbJsonLd(trail, baseUrl);

  return (
    <nav aria-label="Trilha de navegação" className={cn('mb-6 w-full min-w-0 max-w-full', className)}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ol className="flex w-full sm:inline-flex sm:w-auto max-w-full flex-wrap items-center gap-x-1 gap-y-1 sm:gap-1.5 rounded-2xl bg-surface/90 border border-line-subtle px-2.5 py-1.5 sm:px-3 text-xs sm:text-sm text-ink-muted shadow-2xs backdrop-blur-xs">
        {trail.map((crumb, index) => {
          const last = index === trail.length - 1;
          const isCollectionSegment =
            crumb.kind === 'collection' ||
            (!crumb.kind && index === trail.length - 2 && Boolean(itemSlug));
          const hasAlternates =
            isCollectionSegment && alternateCollections.length > 0 && Boolean(itemSlug);

          return (
            <li
              key={`${crumb.label}-${index}`}
              className="inline-flex items-center gap-1 sm:gap-1.5 min-w-0 max-w-full"
            >
              {crumb.href && !last ? (
                <div className="flex items-center gap-1 min-w-0 max-w-full">
                  <Link
                    href={crumb.href}
                    className="inline-flex items-center gap-1.5 rounded-lg px-1.5 sm:px-2 py-0.5 font-medium text-ink-muted hover:text-ink hover:bg-surface-2 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action min-w-0 max-w-full"
                    title={crumb.label}
                  >
                    {renderKindIcon(crumb, index)}
                    <span className="truncate max-w-[190px] sm:max-w-[220px] md:max-w-[260px]">
                      {crumb.label}
                    </span>
                  </Link>

                  {/* Seletor multicontexto ("+N coleções") */}
                  {hasAlternates && (
                    <Popover>
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-action/10 px-2 py-0.5 text-[11px] font-bold text-action hover:bg-action/20 border border-action/20 transition-colors cursor-pointer"
                          title={`Este item também está catalogado em outras ${alternateCollections.length} coleção(ões). Clique para alternar.`}
                          aria-label={`Ver mais ${alternateCollections.length} coleções deste item`}
                        >
                          <span>+{alternateCollections.length}</span>
                          <LuChevronDown size={11} className="shrink-0" />
                        </button>
                      </PopoverTrigger>
                      <PopoverContent
                        align="start"
                        sideOffset={6}
                        className="w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-line bg-raised p-3 shadow-xl text-ink"
                      >
                        <div className="flex items-center justify-between border-b border-line-subtle pb-2 mb-2">
                          <span className="text-xs font-bold text-ink flex items-center gap-1.5">
                            <LuFolder className="size-3.5 text-action" />
                            Também presente em:
                          </span>
                          <span className="text-[10px] text-ink-muted font-medium">
                            {alternateCollections.length}{' '}
                            {alternateCollections.length === 1 ? 'outra coleção' : 'outras coleções'}
                          </span>
                        </div>
                        <ul className="space-y-1 max-h-60 overflow-y-auto pr-1">
                          {alternateCollections.map((alt) => (
                            <li key={alt.id}>
                              <Link
                                href={`/item/${itemSlug}?c=${alt.slug}${
                                  alt.groupSlug ? `&g=${alt.groupSlug}` : ''
                                }`}
                                className="flex flex-col gap-0.5 rounded-xl p-2 hover:bg-surface-2 transition-colors group/alt border border-transparent hover:border-line-subtle"
                              >
                                <span className="text-xs font-semibold text-ink group-hover/alt:text-action transition-colors">
                                  {alt.title}
                                </span>
                                {alt.groupName && (
                                  <span className="text-[10px] text-ink-muted flex items-center gap-1">
                                    <LuLayers size={10} className="opacity-70" />
                                    {alt.groupName}
                                  </span>
                                )}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </PopoverContent>
                    </Popover>
                  )}
                </div>
              ) : (
                <span
                  className={cn(
                    'inline-flex items-start sm:items-center gap-1.5 rounded-lg px-2 py-0.5 min-w-0 max-w-full',
                    last
                      ? 'font-semibold text-ink bg-surface-2/60 sm:max-w-md md:max-w-lg lg:max-w-2xl'
                      : 'text-ink-muted'
                  )}
                  aria-current={last ? 'page' : undefined}
                  title={crumb.label}
                >
                  <span className="mt-0.5 sm:mt-0 shrink-0 inline-flex">
                    {renderKindIcon(crumb, index)}
                  </span>
                  <span
                    className={cn(
                      'min-w-0 break-words [overflow-wrap:anywhere]',
                      last ? 'line-clamp-2 sm:line-clamp-1' : 'truncate'
                    )}
                  >
                    {crumb.label}
                  </span>
                </span>
              )}

              {!last && (
                <LuChevronRight
                  size={13}
                  aria-hidden="true"
                  className="text-ink-muted/40 shrink-0"
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
