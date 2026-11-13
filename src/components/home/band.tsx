import Link from 'next/link';
import { LuCirclePlay as PlayCircle } from 'react-icons/lu';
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
  className = 'py-6 md:py-8',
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
  readonly align?: 'left' | 'center' | 'right';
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

  if (align === 'center') {
    return (
      <div className="mb-6 md:mb-8 flex flex-col items-center text-center">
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
          <span aria-hidden className="mb-3 block h-1 w-12 rounded-pill bg-[#E20F19] shadow-xs" />
        )}
        {title && (
          <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-gray-900 break-words whitespace-pre-line">
            {title.includes('<br') ? <span dangerouslySetInnerHTML={{ __html: title }} /> : title}
          </h2>
        )}
        {description && (
          <div
            className="mt-3 w-full max-w-3xl text-sm sm:text-base md:text-lg leading-relaxed text-gray-600 prose prose-sm sm:prose-base max-w-none prose-p:my-1 text-center"
            dangerouslySetInnerHTML={{ __html: description }}
          />
        )}
        {action && action.label && action.href && (
          <Link
            href={action.href}
            className="mt-5 inline-flex w-fit items-center gap-2 rounded-full bg-[#E7000B] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-red-900/20 transition-all hover:-translate-y-0.5 hover:bg-[#c80009] hover:shadow-red-900/40"
          >
            {action.label.toLowerCase().includes('vídeo') ||
            action.label.toLowerCase().includes('video') ||
            action.href.includes('#') ? (
              <PlayCircle size={18} strokeWidth={2.5} />
            ) : null}
            {action.label}
          </Link>
        )}
      </div>
    );
  }

  if (align === 'right') {
    return (
      <div className="mb-8 md:mb-10 flex flex-col items-end text-right">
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
          <span aria-hidden className="mb-3 block h-1 w-12 rounded-pill bg-[#E20F19] shadow-xs" />
        )}
        {title && (
          <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-gray-900 break-words whitespace-pre-line">
            {title.includes('<br') ? <span dangerouslySetInnerHTML={{ __html: title }} /> : title}
          </h2>
        )}
        {description && (
          <div
            className="mt-3 w-full max-w-3xl text-sm sm:text-base md:text-lg leading-relaxed text-gray-600 prose prose-sm sm:prose-base max-w-none prose-p:my-1 text-right"
            dangerouslySetInnerHTML={{ __html: description }}
          />
        )}
        {action && action.label && action.href && (
          <Link
            href={action.href}
            className="mt-5 inline-flex w-fit items-center gap-2 rounded-full bg-[#E7000B] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-red-900/20 transition-all hover:-translate-y-0.5 hover:bg-[#c80009] hover:shadow-red-900/40"
          >
            {action.label.toLowerCase().includes('vídeo') ||
            action.label.toLowerCase().includes('video') ||
            action.href.includes('#') ? (
              <PlayCircle size={18} strokeWidth={2.5} />
            ) : null}
            {action.label}
          </Link>
        )}
      </div>
    );
  }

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

/** Colunas da grade por quantidade pedida na configuração. */
export const GRID_COLUMNS: Record<number, string> = {
  1: 'grid-cols-1 sm:grid-cols-1',
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4',
  5: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5',
  6: 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6',
};
