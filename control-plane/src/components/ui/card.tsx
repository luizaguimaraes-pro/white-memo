import * as React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

export interface CardProps {
  readonly title: string;
  readonly hint?: string;
  readonly icon?: React.ReactNode;
  readonly badge?: React.ReactNode;
  readonly children: React.ReactNode;
  readonly className?: string;
}

export function Card({
  title,
  hint,
  icon,
  badge,
  children,
  className,
}: CardProps): React.JSX.Element {
  return (
    <section
      className={cn(
        'rounded-xl border border-white/[0.08] bg-slate-900/90 shadow-lg shadow-black/40 overflow-hidden transition-all',
        className
      )}
    >
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.06] bg-slate-950/40">
        <h2 className="flex items-center gap-2.5 text-sm font-bold tracking-wider text-slate-200 uppercase">
          {icon && <span className="text-blue-400">{icon}</span>}
          <span>{title}</span>
        </h2>
        {badge}
      </div>
      <div className="flex flex-col gap-4 p-6">
        {hint && <p className="text-xs text-slate-400 leading-relaxed">{hint}</p>}
        {children}
      </div>
    </section>
  );
}

export interface KpiCardProps {
  readonly title: string;
  readonly value: string | number;
  readonly description: string;
  readonly icon: React.ReactNode;
  readonly iconColorClass?: string;
  readonly iconBgClass?: string;
  readonly subtitle?: string;
}

export function KpiCard({
  title,
  value,
  description,
  icon,
  iconColorClass = 'text-blue-400',
  iconBgClass = 'bg-blue-500/10 border-blue-500/20',
  subtitle,
}: KpiCardProps): React.JSX.Element {
  return (
    <div className="p-5 rounded-xl bg-slate-900/90 border border-white/[0.08] shadow-md shadow-black/30 relative overflow-hidden transition-all hover:border-white/[0.14]">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-400">{title}</span>
        <div className={cn('p-2.5 rounded-lg border flex items-center justify-center', iconBgClass, iconColorClass)}>
          {icon}
        </div>
      </div>
      <div className="mt-4">
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-black text-slate-100 tracking-tight">{value}</span>
          {subtitle && <span className="text-xs text-slate-400 font-medium">{subtitle}</span>}
        </div>
        <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{description}</p>
      </div>
    </div>
  );
}

export interface BadgeProps {
  readonly children: React.ReactNode;
  readonly variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'purple';
  readonly className?: string;
}

export function Badge({
  children,
  variant = 'default',
  className,
}: BadgeProps): React.JSX.Element {
  const variantStyles = {
    default: 'bg-slate-800 text-slate-300 border-slate-700/60',
    success: 'bg-emerald-950/70 text-emerald-300 border-emerald-800/60',
    warning: 'bg-amber-950/70 text-amber-300 border-amber-800/60',
    danger: 'bg-rose-950/70 text-rose-300 border-rose-800/60',
    info: 'bg-sky-950/70 text-sky-300 border-sky-800/60',
    purple: 'bg-indigo-950/70 text-indigo-300 border-indigo-800/60',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border tracking-wide uppercase',
        variantStyles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
