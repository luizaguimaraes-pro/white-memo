import Link from 'next/link';
import { MediaType } from '@/generated/prisma';
import { coverFor } from '@/lib/placeholder';
import { MediaBadge, MEDIA_TOKEN } from './acervo/media-badge';
import { HiOutlineBookOpen, HiOutlineDocumentText, HiArrowTopRightOnSquare, HiOutlineFolder } from 'react-icons/hi2';
import { parseMediaFraming } from '@/lib/media/framing';
import { stripHtml } from '@/lib/utils/strings';
import { getCompositeMediaLabel, MEDIA_LABEL } from '@/lib/acervo';

export { MediaBadge, MEDIA_TOKEN };
export { PersonCard } from './acervo/person-card';
export { getItemCoverUrl } from '@/lib/acervo';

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

export { SectionHeading } from './acervo/section-heading';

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
    <div style={{ aspectRatio: '4 / 3' }} className={`relative ${aspect} w-full overflow-hidden bg-gray-100`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        loading="lazy"
        draggable={false}
        style={{ ...MOTION, ...framingStyle }}
        className="size-full object-cover transition-transform duration-500 select-none ease-out group-hover:scale-105"
      />
      <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/50 via-transparent to-transparent opacity-40 transition-opacity duration-300 group-hover:opacity-20" />
      {type === MediaType.VIDEO && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="flex size-11 items-center justify-center rounded-full border border-white/25 bg-black/50 text-white backdrop-blur-md shadow-lg transition-all duration-300 group-hover:scale-110 group-hover:bg-[#E5171E] group-hover:border-[#E5171E]">
            <svg className="size-4.5 fill-current translate-x-0.5" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
        </div>
      )}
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

export interface CollectionCardProps {
  readonly slug: string;
  readonly title: string;
  readonly description?: string | null;
  readonly eyebrow?: string | null;
  readonly coverUrl?: string | null;
  readonly itemCount?: number;
  readonly href?: string;
}

export function CollectionCard({
  slug,
  title,
  description,
  eyebrow,
  coverUrl,
  itemCount,
  href,
}: CollectionCardProps) {
  const collectionHref = href || `/c/${slug}`;
  const badgeLabel = eyebrow || 'COLEÇÃO';
  const cleanDescription = description ? stripHtml(description).trim() : null;

  return (
    <article
      style={MOTION}
      className="group relative flex h-full w-full min-w-0 group-hover:h-auto min-h-full cursor-pointer flex-col overflow-hidden rounded-xl sm:rounded-2xl border border-gray-200/80 bg-white shadow-xs transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-xl hover:border-red-200 hover:z-30"
    >
      <Link
        href={collectionHref}
        tabIndex={-1}
        aria-hidden="true"
        className="absolute inset-0 z-10"
      />
      <div style={{ aspectRatio: '4 / 3' }} className="relative aspect-[4/3] w-full overflow-hidden bg-gray-100">
        <Cover coverUrl={coverUrl} title={title} aspect="aspect-[4/3]" />
        {typeof itemCount === 'number' && (
          <div className="pointer-events-none absolute top-2.5 right-2.5 z-20">
            <span className="flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-gray-800 uppercase shadow-xs backdrop-blur-xs border border-black/5">
              {itemCount} {itemCount === 1 ? 'arquivo' : 'arquivos'}
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 min-w-0 flex-col p-4 sm:p-5 lg:p-6">
        <div className="mb-2.5 flex items-center gap-2">
          <div className="rounded-lg bg-red-50 p-1.5 text-[#E5171E]">
            <HiOutlineBookOpen className="size-4 shrink-0" />
          </div>
          <span className="text-[11px] sm:text-xs font-bold tracking-widest text-gray-400 uppercase truncate">
            {badgeLabel}
          </span>
        </div>

        <h3
          title={title}
          className="mb-2 sm:mb-3 line-clamp-2 group-hover:line-clamp-none text-base sm:text-lg lg:text-[1.125rem] font-bold leading-snug text-gray-900 transition-colors group-hover:text-[#E5171E] break-words [overflow-wrap:anywhere]"
        >
          <Link href={collectionHref} className="relative z-20">
            {title}
          </Link>
        </h3>

        {cleanDescription && (
          <p className="mb-4 flex-1 line-clamp-3 text-xs sm:text-sm leading-relaxed text-gray-500 break-words [overflow-wrap:anywhere]">
            {cleanDescription}
          </p>
        )}

        <div className="mt-auto flex items-center justify-end border-t border-gray-100 pt-3 sm:pt-4">
          <span className="flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase text-[#E5171E] transition-all duration-300 group-hover:translate-x-1">
            Explorar Coleção <span aria-hidden className="text-sm leading-none">›</span>
          </span>
        </div>
      </div>
    </article>
  );
}

export interface GroupCardProps {
  readonly slug: string;
  readonly title: string;
  readonly description?: string | null;
  readonly eyebrow?: string | null;
  readonly coverUrl?: string | null;
  readonly countLabel?: string | null;
  readonly href?: string;
}

export function GroupCard({
  slug,
  title,
  description,
  eyebrow,
  coverUrl,
  countLabel,
  href,
}: GroupCardProps) {
  const groupHref = href || `/g/${slug}`;
  const badgeLabel = eyebrow || 'AGRUPAMENTO';
  const cleanDescription = description ? stripHtml(description).trim() : null;

  return (
    <article
      style={MOTION}
      className="group relative flex h-full w-full min-w-0 group-hover:h-auto min-h-full cursor-pointer flex-col overflow-hidden rounded-xl sm:rounded-2xl border border-gray-200/80 bg-white shadow-xs transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-xl hover:border-red-200 hover:z-30"
    >
      <Link
        href={groupHref}
        tabIndex={-1}
        aria-hidden="true"
        className="absolute inset-0 z-10"
      />
      <div style={{ aspectRatio: '4 / 3' }} className="relative aspect-[4/3] w-full overflow-hidden bg-gray-100">
        <Cover coverUrl={coverUrl} title={title} aspect="aspect-[4/3]" />
        {countLabel && (
          <div className="pointer-events-none absolute top-2.5 right-2.5 z-20">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-gray-800 uppercase shadow-xs backdrop-blur-xs border border-black/5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#E5171E]" />
              {countLabel}
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 min-w-0 flex-col p-4 sm:p-5 lg:p-6">
        <div className="mb-2.5 flex items-center gap-2">
          <div className="rounded-lg bg-red-50 p-1.5 text-[#E5171E]">
            <HiOutlineFolder className="size-4 shrink-0" />
          </div>
          <span className="text-[11px] sm:text-xs font-bold tracking-widest text-gray-400 uppercase truncate">
            {badgeLabel}
          </span>
        </div>

        <h3
          title={title}
          className="mb-2 sm:mb-3 line-clamp-2 group-hover:line-clamp-none text-base sm:text-lg lg:text-[1.125rem] font-bold leading-snug text-gray-900 transition-colors group-hover:text-[#E5171E] break-words [overflow-wrap:anywhere]"
        >
          <Link href={groupHref} className="relative z-20">
            {title}
          </Link>
        </h3>

        {cleanDescription && (
          <p className="mb-4 flex-1 line-clamp-3 text-xs sm:text-sm leading-relaxed text-gray-500 break-words [overflow-wrap:anywhere]">
            {cleanDescription}
          </p>
        )}

        <div className="mt-auto flex items-center justify-end border-t border-gray-100 pt-3 sm:pt-4">
          <span className="flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase text-[#E5171E] transition-all duration-300 group-hover:translate-x-1">
            Explorar Agrupamento <span aria-hidden className="text-sm leading-none">›</span>
          </span>
        </div>
      </div>
    </article>
  );
}

/** Renderiza snippet do PostgreSQL (`<b>termo</b>`) com escape nativo do React (sem `dangerouslySetInnerHTML`). */
function HighlightedSnippet({ snippet }: { readonly snippet: string }) {
  const parts = snippet.split(/(<b>.*?<\/b>)/gi);
  return (
    <>
      {parts.map((part, index) => {
        if (/^<b>.*<\/b>$/i.test(part)) {
          return <b key={index}>{part.slice(3, -4)}</b>;
        }
        return <span key={index}>{part}</span>;
      })}
    </>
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
  readonly compact?: boolean;
  readonly pageMatches?: ReadonlyArray<{ readonly mediaFileId: string; readonly pageNumber: number; readonly snippet: string }>;
  readonly searchQuery?: string;
  readonly href?: string;
  readonly files?: ReadonlyArray<{
    readonly url?: string | null;
    readonly mimeType?: string | null;
    readonly fileName?: string | null;
  }> | null;
  readonly mediaLabel?: string | null;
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
  compact = false,
  pageMatches,
  searchQuery,
  href,
  files,
  mediaLabel,
}: ItemCardProps) {
  const itemHref = href || `/item/${slug}${searchQuery ? `?q=${encodeURIComponent(searchQuery)}` : ''}`;
  const cleanDescription = description ? stripHtml(description).trim() : null;
  const compositeBadgeLabel = mediaLabel || (files ? getCompositeMediaLabel(type, files) : undefined);

  const ctaLabel =
    type === MediaType.LIVRO
      ? 'LER PUBLICAÇÃO'
      : type === MediaType.DOCUMENTO
        ? 'VER DOCUMENTO'
        : type === MediaType.VIDEO
          ? 'ASSISTIR VÍDEO'
          : type === MediaType.AUDIO
            ? 'OUVIR ÁUDIO'
            : 'VER IMAGEM';

  if (layout === 'list') {
    return (
      <article
        style={MOTION}
        className="group relative flex cursor-pointer flex-col sm:flex-row gap-3.5 sm:gap-4 rounded-2xl bg-raised border border-line-subtle p-3.5 sm:p-4 shadow-xs transition-all duration-300 ease-out hover:shadow-md hover:border-line"
      >
        <Link
          href={itemHref}
          tabIndex={-1}
          aria-hidden="true"
          className="absolute inset-0 z-10"
        />
        <div className="w-full sm:w-28 md:w-36 shrink-0 overflow-hidden rounded-xl bg-sunken border border-line-subtle relative aspect-[4/3] shadow-2xs">
          <Cover coverUrl={coverUrl} title={title} type={type} aspect="aspect-[4/3]" />
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <MediaBadge type={type} label={compositeBadgeLabel} files={files} />
              {dateLabel && (
                <span className="inline-flex items-center rounded-md border border-red-100 bg-white px-2 py-0.5 text-xs font-bold text-[#E7000B] shadow-xs">
                  {dateLabel}
                </span>
              )}
              {collectionTitle && (
                <span className="text-xs font-medium text-ink-muted/80 before:content-['•'] before:mr-2">
                  {collectionTitle}
                </span>
              )}
            </div>

            <h3 title={title} className="text-base sm:text-lg font-bold leading-snug tracking-tight text-ink transition-colors group-hover:text-link break-words line-clamp-2 group-hover:line-clamp-none">
              <Link href={itemHref} title={title} className="relative z-20">
                {title}
              </Link>
            </h3>

            {cleanDescription && (
              <p className="mt-1.5 line-clamp-2 text-xs sm:text-sm text-ink-muted leading-relaxed break-words">
                {cleanDescription}
              </p>
            )}
          </div>

          {pageMatches && pageMatches.length > 0 && (
            <div className="mt-1.5 pt-2.5 border-t border-line-subtle/60 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-action">
                  <HiOutlineDocumentText className="size-3.5 shrink-0" />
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
                      className="group/snip relative z-20 flex flex-col justify-between rounded-xl bg-surface-2/60 hover:bg-surface-2 hover:border-action/40 border border-line-subtle p-2.5 transition-all cursor-pointer"
                    >
                      <div className="search-snippet line-clamp-2 text-xs leading-relaxed text-ink-2 mb-1.5">
                        <HighlightedSnippet snippet={match.snippet} />
                      </div>
                      <div className="flex items-center justify-between text-[11px] pt-1 border-t border-line-subtle/40">
                        <span className="inline-flex items-center gap-1 font-bold text-action">
                          Pág. {match.pageNumber}
                          <HiArrowTopRightOnSquare className="size-3 opacity-60 group-hover/snip:opacity-100" />
                        </span>
                        <span className="text-[10px] text-ink-muted group-hover/snip:text-action transition-colors">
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
      className="group relative flex h-full w-full min-w-0 group-hover:h-auto min-h-full cursor-pointer flex-col overflow-hidden rounded-xl sm:rounded-2xl border border-gray-200/80 bg-white shadow-xs transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-xl hover:border-red-200 hover:z-30"
    >
      <Link
        href={itemHref}
        tabIndex={-1}
        aria-hidden="true"
        className="absolute inset-0 z-10"
      />
      <div style={{ aspectRatio: '4 / 3' }} className="relative aspect-[4/3] w-full overflow-hidden bg-gray-100">
        <Cover
          coverUrl={coverUrl}
          title={title}
          type={type}
          aspect="aspect-[4/3]"
        />
        <span className="pointer-events-none absolute top-2.5 left-2.5 z-20 inline-flex items-center rounded-md bg-black/65 backdrop-blur-md px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase text-white shadow-sm border border-white/15">
          {compositeBadgeLabel || MEDIA_LABEL[type]}
        </span>
        {pageMatches && pageMatches.length > 0 && (
          <span className="pointer-events-none absolute top-2.5 right-2.5 z-20 inline-flex items-center gap-1 rounded-full bg-white/95 backdrop-blur-xs px-2.5 py-0.5 text-[10px] font-bold text-action shadow-xs border border-black/5">
            <HiOutlineDocumentText className="size-3" />
            {pageMatches.length} {pageMatches.length === 1 ? 'citação' : 'citações'}
          </span>
        )}
      </div>

      <div className={`relative flex flex-1 min-w-0 flex-col ${compact ? 'p-4' : 'p-4 sm:p-5 lg:p-6'}`}>
        {dateLabel && (
          <div className="pointer-events-none absolute -top-4 right-3 sm:right-5 z-30 rounded-lg border border-gray-100 bg-white px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-bold text-[#E7000B] shadow-md">
            {dateLabel}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 mb-2.5">
          <MediaBadge type={type} label={compositeBadgeLabel} files={files} />
          {collectionTitle && (
            <span className="text-[11px] font-medium text-gray-400 truncate max-w-[130px]">
              • {collectionTitle}
            </span>
          )}
        </div>

        <h3
          title={title}
          className={`${
            compact ? 'text-sm font-bold' : 'text-base sm:text-lg lg:text-[1.125rem] font-bold'
          } mb-2 sm:mb-3 leading-snug text-gray-900 transition-colors group-hover:text-[#E5171E] break-words [overflow-wrap:anywhere] line-clamp-2 group-hover:line-clamp-none`}
        >
          <Link href={itemHref} className="relative z-20">
            {title}
          </Link>
        </h3>

        {cleanDescription && (
          <p
            className={`mb-4 flex-1 ${
              compact ? 'line-clamp-2 text-xs' : 'line-clamp-3 text-xs sm:text-sm'
            } text-gray-500 leading-relaxed break-words [overflow-wrap:anywhere]`}
          >
            {cleanDescription}
          </p>
        )}

        {pageMatches && pageMatches.length > 0 ? (
          <div className="mt-auto pt-3 border-t border-gray-100 space-y-1.5">
            <div className="flex items-center justify-between text-[10px]">
              <span className="font-semibold text-action flex items-center gap-1">
                <HiOutlineDocumentText className="size-3" />
                Trechos no original
              </span>
              <span className="text-[10px] text-gray-400">Pular para pág.</span>
            </div>

            <div className="space-y-1.5">
              {pageMatches.slice(0, 2).map((match, idx) => {
                const pageHref = `/item/${slug}?fileId=${match.mediaFileId}&pagina=${match.pageNumber}${searchQuery ? `&q=${encodeURIComponent(searchQuery)}` : ''}`;
                return (
                  <Link
                    key={idx}
                    href={pageHref}
                    className="group/snip relative z-20 block rounded-lg bg-surface-2/60 hover:bg-surface-2 hover:border-action/30 border border-line-subtle p-2 transition-all"
                  >
                    <div className="flex items-center justify-between gap-1 mb-0.5">
                      <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold bg-raised text-action border border-line-subtle group-hover/snip:border-action/40">
                        Pág. {match.pageNumber}
                        <HiArrowTopRightOnSquare className="size-2.5 opacity-60" />
                      </span>
                      <span className="text-[10px] text-ink-muted opacity-0 group-hover/snip:opacity-100 transition-opacity">
                        Ir à página
                      </span>
                    </div>
                    <div className="search-snippet line-clamp-2 text-[11px] leading-relaxed text-ink-2">
                      <HighlightedSnippet snippet={match.snippet} />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="mt-auto pt-4 sm:pt-5 flex items-center justify-end border-t border-gray-100">
            <span className="flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase text-[#E5171E] transition-all duration-300 group-hover:translate-x-1">
              {compact ? ctaLabel : 'Ver Detalhes'} <span aria-hidden className="text-sm leading-none">›</span>
            </span>
          </div>
        )}
      </div>
    </article>
  );
}

export { Breadcrumbs } from './acervo/breadcrumbs';
export type { BreadcrumbsProps, BreadcrumbItem } from './acervo/breadcrumbs';

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="rounded-card border border-dashed border-line bg-raised p-12 text-center">
      <p className="font-display text-lg font-semibold">{title}</p>
      {description && <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">{description}</p>}
    </div>
  );
}

export { Pagination } from './acervo/pagination';
