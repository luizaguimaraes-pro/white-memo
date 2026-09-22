import Link from 'next/link';
import { parseMediaFraming } from '@/lib/media/framing';

export interface PersonCardRole {
  id: string;
  title: string;
  period?: string | null;
  color?: string | null;
}

export interface PersonCardData {
  id: string;
  slug: string;
  name: string;
  coverUrl?: string | null;
  biography?: string | null;
  role?: string | null;
  featured?: boolean;
  itemCount?: number;
  _count?: { items: number };
  roles?: PersonCardRole[];
}

export interface PersonCardProps {
  person: PersonCardData;
  cardStyle?: 'card' | 'portrait' | 'minimal';
  showRole?: boolean;
  showPeriod?: boolean;
  className?: string;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? '') : '';
  return (first + last).toUpperCase();
}

/**
 * Cartão de personalidade (acervo público e grade da home).
 *
 * Exibe foto oficial ou monograma de iniciais, selo de destaque, papéis/cargos
 * históricos com suas cores e períodos, contagem de acervo e link para o perfil.
 */
export function PersonCard({
  person,
  cardStyle = 'card',
  showRole = true,
  showPeriod = true,
  className = '',
}: PersonCardProps) {
  const { cleanUrl, style: framingStyle } = parseMediaFraming(person.coverUrl);
  const itemCount = person.itemCount ?? person._count?.items;

  // 1. Estilo Retrato / Poster
  if (cardStyle === 'portrait') {
    return (
      <Link
        href={`/p/${person.slug}`}
        className={`group relative flex flex-col overflow-hidden rounded-3xl bg-raised shadow-sm ring-1 ring-black/5 transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-xl hover:ring-black/10 aspect-[3/4] ${className}`}
      >
        <div className="absolute inset-0 bg-sunken">
          {person.coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={cleanUrl || person.coverUrl}
              alt={person.name}
              loading="lazy"
              style={framingStyle}
              className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            />
          ) : (
            <div className="flex size-full items-center justify-center bg-surface-2 text-4xl font-bold text-ink-muted">
              {getInitials(person.name)}
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
        </div>

        {person.featured && (
          <span className="absolute top-3 right-3 rounded-pill bg-action/90 px-2.5 py-0.5 text-[10px] font-bold text-on-action backdrop-blur-xs shadow-xs">
            Destaque
          </span>
        )}

        <div className="relative mt-auto p-5 text-white">
          {showRole && person.roles && person.roles.length > 0 && (
            <div className="mb-1.5 flex flex-wrap gap-1.5">
              {person.roles.map((r) => (
                <span
                  key={r.id}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider backdrop-blur-xs border border-white/20"
                  style={{
                    backgroundColor: r.color ? `${r.color}35` : 'rgba(255,255,255,0.15)',
                    color: r.color ? r.color : '#FFFFFF',
                  }}
                >
                  {r.color && (
                    <span
                      className="size-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: r.color }}
                      aria-hidden="true"
                    />
                  )}
                  {r.title}
                </span>
              ))}
            </div>
          )}
          <h2 className="text-lg font-bold leading-tight drop-shadow-sm group-hover:text-action-contrast">
            {person.name}
          </h2>
          {showRole && !person.roles?.length && person.role && (
            <p className="mt-1 text-xs text-white/80">{person.role}</p>
          )}
        </div>
      </Link>
    );
  }

  // 2. Estilo Minimalista (compacto)
  if (cardStyle === 'minimal') {
    return (
      <Link
        href={`/p/${person.slug}`}
        className={`group flex items-center gap-3.5 rounded-2xl border border-line-subtle bg-surface p-3 transition-all hover:bg-surface-2 hover:border-line hover:shadow-xs ${className}`}
      >
        <div className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-sunken">
          {person.coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={cleanUrl || person.coverUrl}
              alt={person.name}
              loading="lazy"
              style={framingStyle}
              className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex size-full items-center justify-center bg-surface-2 text-sm font-bold text-ink-muted">
              {getInitials(person.name)}
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-bold text-ink transition-colors group-hover:text-link">
            {person.name}
          </h2>
          {showRole && (person.role || (person.roles && person.roles[0]?.title)) && (
            <p className="truncate text-xs text-ink-muted">
              {person.roles?.[0]?.title ?? person.role}
            </p>
          )}
        </div>
      </Link>
    );
  }

  // 3. Estilo Padrão (Card) — idêntico a /p/page.tsx
  return (
    <Link
      href={`/p/${person.slug}`}
      className={`group relative flex flex-col overflow-hidden rounded-3xl bg-raised p-5 shadow-sm ring-1 ring-black/5 transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-lg hover:ring-black/10 ${className}`}
    >
      {/* Foto ou Iniciais */}
      <div className="relative mb-4 aspect-square w-full overflow-hidden rounded-2xl bg-sunken">
        {person.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cleanUrl || person.coverUrl}
            alt={person.name}
            loading="lazy"
            style={framingStyle}
            className="size-full transition-transform duration-300 ease-out group-hover:scale-105"
          />
        ) : (
          <div className="flex size-full items-center justify-center bg-surface-2 text-2xl font-bold text-ink-muted">
            {getInitials(person.name)}
          </div>
        )}
        {person.featured && (
          <span className="absolute top-2 right-2 rounded-pill bg-action/90 px-2.5 py-0.5 text-[10px] font-bold text-on-action backdrop-blur-xs shadow-xs">
            Destaque
          </span>
        )}
      </div>

      {/* Informações da Personalidade */}
      <div className="flex flex-1 flex-col justify-between">
        <div>
          <h2 className="text-base font-bold leading-snug text-ink transition-colors group-hover:text-link">
            {person.name}
          </h2>

          {/* Cargos e papéis históricos com suporte a PersonRole.color */}
          {showRole && (
            person.roles && person.roles.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5 items-center">
                {person.roles.map((r) => {
                  const hasColor = Boolean(r.color);
                  return (
                    <span
                      key={r.id}
                      className="inline-flex items-center gap-1.5 rounded-md border border-line-subtle px-2 py-0.5 text-[11px] font-semibold tracking-wide"
                      style={
                        hasColor
                          ? {
                              borderColor: `${r.color}40`,
                              backgroundColor: `${r.color}15`,
                              color: r.color!,
                            }
                          : undefined
                      }
                    >
                      {hasColor && (
                        <span
                          className="size-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: r.color! }}
                          aria-hidden="true"
                        />
                      )}
                      <span>{r.title}</span>
                      {showPeriod && r.period && (
                        <>
                          <span className="opacity-40">•</span>
                          <span className="text-[10px] font-normal opacity-75">{r.period}</span>
                        </>
                      )}
                    </span>
                  );
                })}
              </div>
            ) : person.role ? (
              <p className="mt-1 text-xs font-medium text-ink-muted">{person.role}</p>
            ) : null
          )}

          {person.biography && (
            <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-ink-muted">
              {person.biography}
            </p>
          )}
        </div>

        {itemCount !== undefined && (
          <div className="mt-4 flex items-center justify-between border-t border-line-subtle pt-3 text-[11px] font-semibold text-ink-muted">
            <span>
              {itemCount} {itemCount === 1 ? 'item' : 'itens'} no acervo
            </span>
            <span className="text-link group-hover:underline">Ver perfil →</span>
          </div>
        )}
      </div>
    </Link>
  );
}
