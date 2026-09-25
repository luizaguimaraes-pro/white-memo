import Link from 'next/link';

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
        <h2 className="text-2xl font-bold tracking-tight break-words whitespace-pre-line">
          {title.includes('<br') ? <span dangerouslySetInnerHTML={{ __html: title }} /> : title}
        </h2>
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
