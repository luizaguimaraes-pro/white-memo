import Link from 'next/link';
import {
  LuUsers as Users,
  LuAward as Award,
  LuSparkles as Sparkles,
  LuBookOpen as BookOpen,
  LuHistory as History,
} from 'react-icons/lu';
import type { SectionBadgeIcon, SectionBadgeVariant } from '@/lib/brand/contract';

export interface SectionBadgeProps {
  readonly text: string;
  readonly icon?: SectionBadgeIcon;
  readonly variant?: SectionBadgeVariant;
  readonly href?: string;
  readonly className?: string;
}

function renderBadgeIcon(icon: SectionBadgeIcon = 'dot', variant: SectionBadgeVariant = 'subtle'): React.JSX.Element {
  const iconClass = variant === 'solid' ? 'size-3.5 shrink-0 text-on-action' : 'size-3.5 shrink-0 text-action';

  switch (icon) {
    case 'users':
      return <Users className={iconClass} aria-hidden="true" />;
    case 'award':
      return <Award className={iconClass} aria-hidden="true" />;
    case 'sparkles':
      return <Sparkles className={iconClass} aria-hidden="true" />;
    case 'book':
      return <BookOpen className={iconClass} aria-hidden="true" />;
    case 'history':
      return <History className={iconClass} aria-hidden="true" />;
    case 'dot':
    default:
      return (
        <span
          aria-hidden="true"
          className={`size-1.5 rounded-full shrink-0 ${
            variant === 'solid' ? 'bg-on-action' : 'bg-action shadow-[0_0_6px_var(--t-action-primary-bg)]'
          }`}
        />
      );
  }
}

/**
 * Etiqueta / Selo (Badge) destacado para cabeçalhos de seções da Home e Acervo.
 * Suporta diferentes variantes cromáticas, ícones temáticos e link opcional.
 */
export function SectionBadge({
  text,
  icon = 'dot',
  variant = 'subtle',
  href,
  className = '',
}: SectionBadgeProps): React.JSX.Element {
  const variantStyles = {
    subtle: 'border border-line-subtle bg-surface-2/80 text-ink shadow-xs backdrop-blur-xs',
    brand: 'border border-action/25 bg-action/10 text-action shadow-xs backdrop-blur-xs',
    solid: 'border border-action bg-action text-on-action shadow-xs backdrop-blur-xs',
  }[variant] ?? 'border border-line-subtle bg-surface-2/80 text-ink shadow-xs backdrop-blur-xs';

  const content = (
    <>
      {renderBadgeIcon(icon, variant)}
      <span className="truncate">{text}</span>
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className={`inline-flex max-w-full items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold tracking-wide transition-all duration-150 hover:scale-[1.02] active:scale-[0.98] ${
          variant === 'subtle'
            ? 'hover:border-focus hover:bg-surface-2 hover:text-ink-strong'
            : variant === 'brand'
              ? 'hover:bg-action/15 hover:border-action/45'
              : 'hover:opacity-95 hover:shadow-md'
        } ${variantStyles} ${className}`}
      >
        {content}
      </Link>
    );
  }

  return (
    <span
      className={`inline-flex max-w-full items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold tracking-wide transition-all ${variantStyles} ${className}`}
    >
      {content}
    </span>
  );
}
