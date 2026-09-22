import Link from 'next/link';
import { MediaType } from '@/generated/prisma';
import { coverFor } from '@/lib/placeholder';
import { MediaBadge, MEDIA_TOKEN } from './acervo/media-badge';
import { HiOutlineBookOpen, HiOutlineDocumentText, HiArrowTopRightOnSquare } from 'react-icons/hi2';
import { parseMediaFraming } from '@/lib/media/framing';

export { MediaBadge, MEDIA_TOKEN };
export { PersonCard } from './acervo/person-card';

/**
 * Duração de transição vinda do tema.
 *
 * A skin `arquivo-publico` declara `motion: 'none'` e recebe 0ms — órgão
 * público costuma exigir interface sóbria. A preferência do sistema
 * (`prefers-reduced-motion`) continua vencendo por cima disso, no CSS base.
 */
const MOTION = { transitionDuration: 'var(--t-motion-base)' } as const;

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 text-xs font-bold tracking-widest text-link uppercase">
      <span aria-hidden className="size-1.5 rounded-pill bg-action" />
      {children}
    </span>
  );
}

export function SectionHeading({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: { label: string; href: string };
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <span aria-hidden className="mb-3 block h-1 w-10 rounded-pill bg-action" />
        <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
        {description && <div className="mt-2 max-w-2xl text-ink-muted prose prose-sm max-w-none prose-p:my-1" dangerouslySetInnerHTML={{ __html: description }} />}
      </div>
      {action && (
        <Link
          href={action.href}
          className="text-sm font-semibold text-link underline-offset-4 hover:underline"
        >
          {action.label} →
        </Link>
      )}
    </div>
  );
}

interface CardMedia {
  readonly coverUrl?: string | null;
  readonly title: string;
  readonly type?: MediaType;
  readonly aspect?: string;
}

async function Cover({ coverUrl, title, type = MediaType.IMAGEM, aspect = 'aspect-[4/3]' }: CardMedia) {
  const { cleanUrl, style: framingStyle } = parseMediaFraming(coverUrl);
  const src = await coverFor(cleanUrl || coverUrl, title, type);
  return (
    <div className={`relative ${aspect} overflow-hidden bg-sunken`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        loading="lazy"
        style={{ ...MOTION, ...framingStyle }}
        className="size-full object-cover transition-transform ease-out group-hover:scale-[1.04]"
      />
      {/* Fio interno: separa a capa do corpo do cartão quando a arte gerada
          termina em tom claro, sem precisar de borda dura. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit]"
        style={{ boxShadow: 'inset 0 -1px 0 0 var(--t-border-subtle)' }}
      />
    </div>
  );
}

export function CollectionCard({
  slug,
  title,
  description,
  eyebrow,
  coverUrl,
  itemCount,
}: {
  slug: string;
  title: string;
  description?: string | null;
  eyebrow?: string | null;
  coverUrl?: string | null;
  itemCount?: number;
}) {
  return (
    <article
      style={MOTION}
      className="group relative flex h-full min-h-[460px] flex-col overflow-hidden rounded-2xl bg-raised shadow-sm border border-line-subtle transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-md hover:border-line"
    >
      <Cover coverUrl={coverUrl} title={title} aspect="aspect-[4/3]" />
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-action/10 px-2 py-0.5 text-[11px] font-bold tracking-wider text-action uppercase">
            <HiOutlineBookOpen className="size-3.5 shrink-0" />
            <span>{eyebrow || 'ACERVO'}</span>
          </span>
          {typeof itemCount === 'number' && (
            <span className="text-[10px] font-semibold tracking-wide text-ink-muted uppercase">
              {itemCount} {itemCount === 1 ? 'item' : 'itens'}
            </span>
          )}
        </div>

        <h3
          title={title}
          className="text-base sm:text-lg font-bold leading-snug tracking-tight transition-colors group-hover:text-link break-words line-clamp-2 group-hover:line-clamp-none min-h-[2.75rem]"
        >
          <Link href={`/c/${slug}`} className="after:absolute after:inset-0">
            {title}
          </Link>
        </h3>

        {description && (
          <p className="mt-2 line-clamp-3 text-xs sm:text-sm leading-relaxed text-ink-muted break-words">
            {description}
          </p>
        )}

        <div className="mt-auto pt-6 pb-1 text-center">
          <span className="text-xs font-bold tracking-wider text-action group-hover:text-action-hover uppercase transition-colors">
            EXPLORAR ACERVO
          </span>
        </div>
      </div>
    </article>
  );
}

export interface ItemCardProps {
  readonly slug: string;
  readonly title: string;
  readonly description?: string | null;
  readonly type: MediaType;
  readonly dateLabel?: string | null;
  readonly coverUrl?: string | null;
  readonly collectionTitle?: string | null;
  readonly layout?: 'grid' | 'list';
  readonly pageMatches?: ReadonlyArray<{ readonly mediaFileId: string; readonly pageNumber: number; readonly snippet: string }>;
  readonly searchQuery?: string;
}

export function ItemCard({
  slug,
  title,
  description,
  type,
  dateLabel,
  coverUrl,
  collectionTitle,
  layout = 'grid',
  pageMatches,
  searchQuery,
}: ItemCardProps) {
  const itemHref = `/item/${slug}${searchQuery ? `?q=${encodeURIComponent(searchQuery)}` : ''}`;

  if (layout === 'list') {
    return (
      <article
        style={MOTION}
        className="group relative flex flex-col sm:flex-row gap-5 rounded-3xl bg-raised border border-line-subtle p-4 sm:p-5 shadow-sm transition-all duration-300 ease-out hover:shadow-md hover:border-line"
      >
        <div className="w-full sm:w-40 md:w-48 shrink-0 overflow-hidden rounded-2xl bg-sunken border border-line-subtle relative aspect-[3/4] shadow-xs">
          <Link href={itemHref} className="block size-full" tabIndex={-1}>
            <Cover coverUrl={coverUrl} title={title} type={type} aspect="aspect-[3/4]" />
          </Link>
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2.5 mb-2">
              <MediaBadge type={type} />
              {dateLabel && <span className="text-xs font-semibold text-ink-muted">{dateLabel}</span>}
              {collectionTitle && (
                <span className="text-xs font-medium text-ink-muted/80 before:content-['•'] before:mr-2">
                  {collectionTitle}
                </span>
              )}
            </div>

            <h3 title={title} className="text-lg sm:text-xl font-bold leading-snug tracking-tight text-ink transition-colors group-hover:text-link break-words">
              <Link href={itemHref} title={title}>
                {title}
              </Link>
            </h3>

            {description && (
              <p className="mt-2 line-clamp-2 text-sm text-ink-muted leading-relaxed break-words">
                {description}
              </p>
            )}
          </div>

          {pageMatches && pageMatches.length > 0 && (
            <div className="mt-2 pt-3 border-t border-line-subtle/60 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-action">
                  <HiOutlineDocumentText className="size-4 shrink-0" />
                  <span>
                    {pageMatches.length} {pageMatches.length === 1 ? 'citação no texto original' : 'citações encontradas no texto'}
                  </span>
                </span>
                <span className="text-[11px] text-ink-muted hidden sm:inline">
                  Clique na citação para abrir no leitor
                </span>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {pageMatches.slice(0, 4).map((match, idx) => {
                  const pageHref = `/item/${slug}?fileId=${match.mediaFileId}&pagina=${match.pageNumber}${searchQuery ? `&q=${encodeURIComponent(searchQuery)}` : ''}`;
                  return (
                    <Link
                      key={idx}
                      href={pageHref}
                      className="group/snip flex flex-col justify-between rounded-xl bg-surface-2/60 hover:bg-surface-2 hover:border-action/40 border border-line-subtle p-3 transition-all cursor-pointer"
                    >
                      <div
                        className="search-snippet line-clamp-2 text-xs leading-relaxed text-ink-2 mb-2"
                        dangerouslySetInnerHTML={{ __html: match.snippet }}
                      />
                      <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-line-subtle/40">
                        <span className="inline-flex items-center gap-1 font-bold text-action">
                          Pág. {match.pageNumber}
                          <HiArrowTopRightOnSquare className="size-3 opacity-60 group-hover/snip:opacity-100" />
                        </span>
                        <span className="text-ink-muted text-[10px] group-hover/snip:text-action transition-colors">
                          Abrir página →
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </article>
    );
  }

  return (
    <article
      style={MOTION}
      className="group relative flex h-full min-h-[460px] flex-col overflow-hidden rounded-2xl bg-raised shadow-sm border border-line-subtle transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-md hover:border-line"
    >
      <div className="relative">
        <Cover coverUrl={coverUrl} title={title} type={type} aspect="aspect-[4/3]" />
        {pageMatches && pageMatches.length > 0 && (
          <span className="absolute top-3 right-3 z-10 inline-flex items-center gap-1 rounded-full bg-raised/95 backdrop-blur-xs px-2.5 py-1 text-[11px] font-bold text-action shadow-xs border border-line-subtle">
            <HiOutlineDocumentText className="size-3.5" />
            {pageMatches.length} {pageMatches.length === 1 ? 'citação' : 'citações'}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2 mb-2.5">
          <MediaBadge type={type} />
          {dateLabel && <span className="text-xs font-semibold text-ink-muted">{dateLabel}</span>}
          {collectionTitle && (
            <span className="text-xs font-medium text-ink-muted/80 truncate max-w-[140px]">
              • {collectionTitle}
            </span>
          )}
        </div>

        <h3
          title={title}
          className="text-base sm:text-lg font-bold leading-snug tracking-tight text-ink transition-colors group-hover:text-link break-words line-clamp-2 group-hover:line-clamp-none min-h-[2.75rem]"
        >
          <Link href={itemHref} className={pageMatches && pageMatches.length > 0 ? '' : 'after:absolute after:inset-0'}>
            {title}
          </Link>
        </h3>

        {description && <p className="mt-2 line-clamp-3 text-xs sm:text-sm text-ink-muted leading-relaxed break-words">{description}</p>}

        {pageMatches && pageMatches.length > 0 ? (
          <div className="mt-auto pt-3 border-t border-line-subtle/50 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-action flex items-center gap-1">
                <HiOutlineDocumentText className="size-3.5" />
                Trechos no original
              </span>
              <span className="text-[10px] text-ink-muted">Pular para pág.</span>
            </div>

            <div className="space-y-1.5">
              {pageMatches.slice(0, 2).map((match, idx) => {
                const pageHref = `/item/${slug}?fileId=${match.mediaFileId}&pagina=${match.pageNumber}${searchQuery ? `&q=${encodeURIComponent(searchQuery)}` : ''}`;
                return (
                  <Link
                    key={idx}
                    href={pageHref}
                    className="group/snip block rounded-xl bg-surface-2/60 hover:bg-surface-2 hover:border-action/30 border border-line-subtle p-2.5 transition-all relative z-10"
                  >
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold bg-raised text-action border border-line-subtle group-hover/snip:border-action/40">
                        Pág. {match.pageNumber}
                        <HiArrowTopRightOnSquare className="size-2.5 opacity-60" />
                      </span>
                      <span className="text-[10px] text-ink-muted opacity-0 group-hover/snip:opacity-100 transition-opacity">
                        Ir à página
                      </span>
                    </div>
                    <div
                      className="search-snippet line-clamp-2 text-xs leading-relaxed text-ink-2"
                      dangerouslySetInnerHTML={{ __html: match.snippet }}
                    />
                  </Link>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="mt-auto pt-6 pb-1 text-center">
            <span className="text-xs font-bold tracking-wider text-action group-hover:text-action-hover uppercase transition-colors">
              {type === MediaType.DOCUMENTO ? 'VER DOCUMENTO' : type === MediaType.VIDEO ? 'ASSISTIR VÍDEO' : type === MediaType.AUDIO ? 'OUVIR ÁUDIO' : 'VER IMAGEM'}
            </span>
          </div>
        )}
      </div>
    </article>
  );
}


export function Breadcrumbs({ trail }: { trail: Array<{ label: string; href?: string }> }) {
  return (
    <nav aria-label="Trilha de navegação" className="mb-6">
      <ol className="flex flex-wrap items-center gap-2 text-sm">
        {trail.map((crumb, index) => {
          const last = index === trail.length - 1;
          return (
            <li key={`${crumb.label}-${index}`} className="flex items-center gap-2">
              {crumb.href && !last ? (
                <Link href={crumb.href} className="text-ink-muted hover:text-link">
                  {crumb.label}
                </Link>
              ) : (
                <span className={last ? 'font-semibold text-ink' : 'text-ink-muted'} aria-current={last ? 'page' : undefined}>
                  {crumb.label}
                </span>
              )}
              {!last && (
                <span aria-hidden className="text-ink-muted">
                  ›
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="rounded-card border border-dashed border-line bg-raised p-12 text-center">
      <p className="font-display text-lg font-semibold">{title}</p>
      {description && <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">{description}</p>}
    </div>
  );
}

export { Pagination } from './acervo/pagination';
