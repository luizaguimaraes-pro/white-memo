import Link from 'next/link';
import { LuCirclePlay as PlayCircle } from 'react-icons/lu';
import type { SectionBadgeIcon, SectionBadgeVariant } from '@/lib/brand/contract';
import { SectionBadge } from '@/components/home/section-badge';
import { sanitizeRichHtml } from '@/lib/security/sanitize-html';

export interface SectionHeadingProps {
  readonly title?: string;
  readonly description?: string;
  readonly action?: { readonly label: string; readonly href: string };
  readonly badge?: string;
  readonly showBadge?: boolean;
  readonly badgeIcon?: SectionBadgeIcon;
  readonly badgeVariant?: SectionBadgeVariant;
  readonly badgeHref?: string;
}

export function SectionHeading({
  title,
  description,
  action,
  badge,
  showBadge,
  badgeIcon,
  badgeVariant,
  badgeHref,
}: SectionHeadingProps): React.JSX.Element {
  const isBadgeVisible = showBadge !== undefined ? showBadge : Boolean(badge?.trim());
  const effectiveBadge = isBadgeVisible ? (badge?.trim() || undefined) : undefined;

  return (
    <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row sm:flex-wrap sm:items-end justify-between gap-3 sm:gap-4">
      <div className="min-w-0">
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
          <span aria-hidden className="mb-3 block h-1 w-10 rounded-pill bg-action" />
        )}
        {title && (
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight break-words [overflow-wrap:anywhere] whitespace-pre-line">
            {title.includes('<br') ? <span dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(title) }} /> : title}
          </h2>
        )}
        {description && (
          <div
            className="mt-2 max-w-2xl text-sm sm:text-base text-ink-muted prose prose-sm max-w-none prose-p:my-1 break-words [overflow-wrap:anywhere] [&_a]:[overflow-wrap:anywhere] [&_img]:max-w-full [&_pre]:overflow-x-auto [&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto"
            dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(description) }}
          />
        )}
      </div>
      {action && action.label && action.href && (
        action.label.toLowerCase().includes('vídeo') ||
        action.label.toLowerCase().includes('video') ||
        action.href.includes('#') ? (
          <Link
            href={action.href}
            className="inline-flex w-fit items-center gap-2 rounded-full bg-[#E7000B] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-red-900/20 transition-all hover:-translate-y-0.5 hover:bg-[#c80009] hover:shadow-red-900/40"
          >
            <PlayCircle size={18} strokeWidth={2.5} />
            {action.label}
          </Link>
        ) : (
          <Link
            href={action.href}
            className="text-sm font-semibold text-link underline-offset-4 hover:underline"
          >
            {action.label} →
          </Link>
        )
      )}
    </div>
  );
}
