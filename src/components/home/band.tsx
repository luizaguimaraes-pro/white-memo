import Link from 'next/link';
import type { HomeSection, SectionBadgeIcon, SectionBadgeVariant } from '@/lib/brand/contract';
import { SectionHeading } from '@/components/acervo/section-heading';
import { SectionBadge } from './section-badge';

/**
 * Casca da seção: âncora, fundo e respiro.
 *
 * Existe para que `id` e `tone` valham para qualquer tipo sem que cada
 * renderizador repita a mesma `<section>`. O fundo `muted` cobre a largura da
 * tela e o conteúdo continua no container — é o que separa blocos temáticos
 * numa home longa sem inventar cor fora do tema.
 */
export function Band({
  section,
  children,
  className = 'py-12 md:py-16 lg:py-20',
}: {
  section: HomeSection;
  children: React.ReactNode;
  className?: string;
}) {
  const muted = section.tone === 'muted';
  const brand = (section as { tone?: string }).tone === 'brand';
  const accent = (section as { tone?: string }).tone === 'accent';

  const toneClass = brand
    ? 'border-y border-line-subtle bg-brand-soft/50'
    : accent
      ? 'border-y border-line-subtle bg-accent-soft/50'
      : muted
        ? 'border-y border-line-subtle bg-sunken'
        : '';

  return (
    <section
      id={section.id}
      className={`${toneClass} ${
        section.id ? 'scroll-mt-24' : ''
      } ${className}`}
    >
      <div className="container-memo">{children}</div>
    </section>
  );
}

/**
 * Cabeçalho de seção com alinhamento configurável.
 *
 * Alinhado à esquerda reaproveita `SectionHeading`, que é o padrão do acervo
 * inteiro; centralizado é a variante de home institucional. Duas formas do
 * mesmo elemento, não dois elementos.
 */
export interface SectionHeaderProps {
  readonly title?: string;
  readonly description?: string;
  readonly align?: 'left' | 'center';
  readonly action?: { readonly label: string; readonly href: string };
  readonly badge?: string;
  readonly showBadge?: boolean;
  readonly badgeIcon?: SectionBadgeIcon;
  readonly badgeVariant?: SectionBadgeVariant;
  readonly badgeHref?: string;
}

export function SectionHeader({
  title,
  description,
  align,
  action,
  badge,
  showBadge,
  badgeIcon,
  badgeVariant,
  badgeHref,
}: SectionHeaderProps): React.JSX.Element {
  const isBadgeVisible = showBadge !== undefined ? showBadge : Boolean(badge?.trim());
  const effectiveBadge = isBadgeVisible ? (badge?.trim() || undefined) : undefined;

  if (align !== 'center') {
    return (
      <SectionHeading
        title={title}
        description={description}
        action={action}
        badge={effectiveBadge}
        badgeIcon={badgeIcon}
        badgeVariant={badgeVariant}
        badgeHref={badgeHref}
      />
    );
  }

  return (
    <div className="mb-10 flex flex-col items-center text-center">
      {effectiveBadge ? (
        <div className="mb-3">
          <SectionBadge
            text={effectiveBadge}
            icon={badgeIcon}
            variant={badgeVariant}
            href={badgeHref}
          />
        </div>
      ) : (
        <span aria-hidden className="mb-3 block h-1.5 w-12 rounded-pill bg-action shadow-xs" />
      )}
      {title && (
        <h2 className="font-display text-3xl font-extrabold tracking-tight text-ink md:text-4xl break-words whitespace-pre-line">
          {title.includes('<br') ? <span dangerouslySetInnerHTML={{ __html: title }} /> : title}
        </h2>
      )}
      {description && (
        <div
          className="mt-3 max-w-2xl text-ink-2 font-normal leading-relaxed prose prose-sm sm:prose-base max-w-none prose-p:my-1"
          dangerouslySetInnerHTML={{ __html: description }}
        />
      )}
      {action && (
        <Link
          href={action.href}
          className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-link underline-offset-4 hover:underline"
        >
          {action.label} →
        </Link>
      )}
    </div>
  );
}

/** Colunas da grade por quantidade pedida na configuração. */
export const GRID_COLUMNS: Record<number, string> = {
  1: 'grid-cols-1 sm:grid-cols-1',
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-2 lg:grid-cols-3',
  4: 'sm:grid-cols-2 lg:grid-cols-4',
  5: 'sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5',
  6: 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6',
};
