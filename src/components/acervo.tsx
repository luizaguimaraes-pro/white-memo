import Link from 'next/link';
import type { MediaType } from '@/generated/prisma';
import { coverFor } from '@/lib/placeholder';
import { MEDIA_LABEL } from '@/lib/acervo';

/* Cada tipo tem token próprio — por isso `acervo.badge.*` existe no tema. */
const MEDIA_TOKEN: Record<MediaType, string> = {
  IMAGEM: 'bg-badge-imagem text-badge-imagem-ink',
  DOCUMENTO: 'bg-badge-documento text-badge-documento-ink',
  LIVRO: 'bg-badge-livro text-badge-livro-ink',
  VIDEO: 'bg-badge-video text-badge-video-ink',
  AUDIO: 'bg-badge-audio text-badge-audio-ink',
  MULTIMIDIA: 'bg-badge-video text-badge-video-ink',
};

export function MediaBadge({ type }: { type: MediaType }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-pill px-2 py-0.5 text-[11px] font-semibold tracking-wide uppercase ${MEDIA_TOKEN[type]}`}
    >
      {MEDIA_LABEL[type]}
    </span>
  );
}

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

import { parseMediaFraming } from '@/lib/media/framing';

interface CardMedia {
  coverUrl?: string | null;
  title: string;
  type?: MediaType | 'IMAGEM';
}

async function Cover({ coverUrl, title, type = 'IMAGEM' }: CardMedia) {
  const { cleanUrl, style: framingStyle } = parseMediaFraming(coverUrl);
  const src = await coverFor(cleanUrl || coverUrl, title, type);
  return (
    <div className="relative aspect-[4/3] overflow-hidden bg-sunken">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        loading="lazy"
        style={{ ...MOTION, ...framingStyle }}
        className="size-full transition-transform ease-out group-hover:scale-[1.04]"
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
      className="group relative flex h-full flex-col overflow-hidden rounded-3xl bg-raised shadow-sm ring-1 ring-black/5 transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-lg hover:ring-black/10"
    >
      <Cover coverUrl={coverUrl} title={title} />
      <div className="flex flex-1 flex-col gap-3 p-gutter">
        <div className="flex flex-wrap items-center gap-3">
          {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
          {typeof itemCount === 'number' && (
            <span className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
              {itemCount} {itemCount === 1 ? 'item' : 'itens'}
            </span>
          )}
        </div>
        <h3 className="text-lg leading-snug font-bold transition-colors group-hover:text-link break-words">
          <Link href={`/c/${slug}`} className="after:absolute after:inset-0">
            {title}
          </Link>
        </h3>
        {description && <p className="line-clamp-3 text-sm leading-relaxed text-ink-muted break-words">{description}</p>}
      </div>
    </article>
  );
}

export function ItemCard({
  slug,
  title,
  description,
  type,
  dateLabel,
  coverUrl,
  layout = 'grid',
}: {
  slug: string;
  title: string;
  description?: string | null;
  type: MediaType;
  dateLabel?: string | null;
  coverUrl?: string | null;
  layout?: 'grid' | 'list';
}) {
  if (layout === 'list') {
    return (
      <article
        style={MOTION}
        className="group relative flex gap-4 rounded-sm border-b border-line-subtle px-2 py-row transition-colors hover:bg-surface-2-hover"
      >
        <div className="hidden w-28 shrink-0 overflow-hidden rounded-sm sm:block">
          <Cover coverUrl={coverUrl} title={title} type={type} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5 py-1">
          <div className="flex flex-wrap items-center gap-3">
            <MediaBadge type={type} />
            {dateLabel && <span className="text-xs font-medium text-ink-muted">{dateLabel}</span>}
          </div>
          <h3 className="leading-snug font-semibold break-words">
            <Link href={`/item/${slug}`} className="after:absolute after:inset-0">
              {title}
            </Link>
          </h3>
          {description && <p className="line-clamp-2 text-sm text-ink-muted break-words">{description}</p>}
        </div>
      </article>
    );
  }

  return (
    <article
      style={MOTION}
      className="group relative flex h-full flex-col overflow-hidden rounded-3xl bg-raised shadow-sm ring-1 ring-black/5 transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-lg hover:ring-black/10"
    >
      <Cover coverUrl={coverUrl} title={title} type={type} />
      <div className="flex flex-1 flex-col gap-2.5 p-gutter">
        <div className="flex flex-wrap items-center gap-3">
          <MediaBadge type={type} />
          {dateLabel && <span className="text-xs font-medium text-ink-muted">{dateLabel}</span>}
        </div>
        <h3 className="leading-snug font-semibold transition-colors group-hover:text-link break-words">
          <Link href={`/item/${slug}`} className="after:absolute after:inset-0">
            {title}
          </Link>
        </h3>
        {description && <p className="line-clamp-2 text-sm text-ink-muted break-words">{description}</p>}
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
