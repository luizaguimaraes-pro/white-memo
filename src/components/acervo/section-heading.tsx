import Link from 'next/link';
import type { SectionBadgeIcon, SectionBadgeVariant } from '@/lib/brand/contract';
import { SectionBadge } from '@/components/home/section-badge';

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
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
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
          <h2 className="text-2xl font-bold tracking-tight break-words whitespace-pre-line">
            {title.includes('<br') ? <span dangerouslySetInnerHTML={{ __html: title }} /> : title}
          </h2>
        )}
        {description && (
          <div
            className="mt-2 max-w-2xl text-ink-muted prose prose-sm max-w-none prose-p:my-1"
            dangerouslySetInnerHTML={{ __html: description }}
          />
        )}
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
