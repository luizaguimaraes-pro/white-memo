import Link from 'next/link';
import { parseMediaFraming } from '@/lib/media/framing';
import { stripHtml } from '@/lib/utils/strings';
import { LuCalendar, LuAward, LuArrowRight } from 'react-icons/lu';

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
  cardStyle?: 'card' | 'horizontal' | 'portrait' | 'minimal';
  cardSize?: 'compact' | 'normal' | 'expanded';
  photoWidth?: 'narrow' | 'medium' | 'wide';
  rolesDisplay?: 'primary' | 'all';
  showRole?: boolean;
  showPeriod?: boolean;
  visibleRoleTitles?: string[];
  /** Quantidade máxima de linhas visíveis da descrição (0 para ocultar, padrão: 4) */
  descriptionLines?: number;
  className?: string;
}

const LINE_CLAMP_CLASSES: Record<number, string> = {
  1: 'line-clamp-1',
  2: 'line-clamp-2',
  3: 'line-clamp-3',
  4: 'line-clamp-4',
  5: 'line-clamp-5',
  6: 'line-clamp-6',
};

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? '') : '';
  return (first + last).toUpperCase();
}

/**
 * Retorna o símbolo institucional correspondente ao cargo histórico:
 * - Entidades do acervo (fundações, institutos, memoriais): emblema institucional (/brasao-institucional.svg).
 * - Organização mantenedora e mandatos: símbolo da organização (/brasao-organizacao.svg).
 */
export function getRoleSymbol(title?: string | null): { src: string; alt: string } {
  const normalized = (title ?? '').toLowerCase();
  if (
    normalized.includes('fundação') ||
    normalized.includes('fundacao') ||
    normalized.includes('instituto') ||
    normalized.includes('memorial')
  ) {
    return { src: '/brasao-institucional.svg', alt: 'Emblema Institucional' };
  }
  return { src: '/brasao-organizacao.svg', alt: 'Símbolo da Organização' };
}

/**
 * Ícone oficial institucional do cargo ou mandato.
 */
export function RoleIcon({
  title,
  className = 'size-5 shrink-0 object-contain',
}: {
  title?: string | null;
  className?: string;
}): React.JSX.Element {
  const { src, alt } = getRoleSymbol(title);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      width={24}
      height={24}
      loading="lazy"
      className={className}
    />
  );
}

/**
 * Ícone institucional do cargo (alias mantido para retrocompatibilidade).
 */
export function DoveIcon({
  title,
  className = 'size-5 shrink-0 object-contain',
}: {
  title?: string | null;
  className?: string;
  style?: React.CSSProperties;
}): React.JSX.Element {
  return <RoleIcon title={title} className={className} />;
}

/**
 * Cartão de personalidade (acervo público e grade da home).
 *
 * Exibe foto oficial ou monograma de iniciais, selo de destaque, papéis/cargos
 * históricos com suas cores e períodos em etiquetas modernas, biografia legível,
 * contagem de acervo e link para o perfil.
 */
export function PersonCard({
  person,
  cardStyle = 'card',
  cardSize = 'normal',
  photoWidth = 'medium',
  rolesDisplay = 'primary',
  showRole = true,
  showPeriod = true,
  visibleRoleTitles,
  descriptionLines = 4,
  className = '',
}: PersonCardProps) {
  const { cleanUrl, style: framingStyle } = parseMediaFraming(person.coverUrl);
  const itemCount = person.itemCount ?? person._count?.items;

  const filteredRoles = (person.roles || []).filter(
    (r) => !visibleRoleTitles || visibleRoleTitles.length === 0 || visibleRoleTitles.includes(r.title)
  );

  const activeRoleTitle =
    filteredRoles[0]?.title ??
    (!visibleRoleTitles || visibleRoleTitles.length === 0 || (person.role && visibleRoleTitles.includes(person.role))
      ? person.role
      : null);

  const clampClass = LINE_CLAMP_CLASSES[descriptionLines] ?? 'line-clamp-4';

  // 1. Estilo Horizontal ("Deitado") — foto 3:4 à esquerda e dados com caixa de cargo à direita
  if (cardStyle === 'horizontal') {
    const maxWidthClass =
      cardSize === 'compact'
        ? 'max-w-xl'
        : cardSize === 'expanded'
          ? 'max-w-3xl'
          : 'max-w-2xl';

    const photoWidthClass =
      photoWidth === 'narrow'
        ? (cardSize === 'compact' ? 'w-28 sm:w-36' : cardSize === 'expanded' ? 'w-36 sm:w-44' : 'w-32 sm:w-40')
        : photoWidth === 'wide'
          ? (cardSize === 'compact' ? 'w-36 sm:w-44' : cardSize === 'expanded' ? 'w-48 sm:w-56' : 'w-44 sm:w-48')
          : (cardSize === 'compact' ? 'w-32 sm:w-40' : cardSize === 'expanded' ? 'w-44 sm:w-48' : 'w-36 sm:w-44');

    const paddingClass =
      cardSize === 'compact'
        ? 'p-4 sm:p-5'
        : cardSize === 'expanded'
          ? 'p-6 sm:p-8'
          : 'p-5 sm:p-6 md:p-8';

    const titleClass =
      cardSize === 'compact'
        ? 'line-clamp-2 font-serif text-lg sm:text-xl font-bold leading-tight tracking-tight text-ink transition-colors group-hover:text-action'
        : cardSize === 'expanded'
          ? 'line-clamp-2 font-serif text-2xl sm:text-3xl font-bold leading-tight tracking-tight text-ink transition-colors group-hover:text-action'
          : 'line-clamp-2 font-serif text-xl sm:text-2xl font-bold leading-tight tracking-tight text-ink transition-colors group-hover:text-action';

    return (
      <Link
        href={`/p/${person.slug}`}
        className={`group relative flex w-full ${maxWidthClass} flex-row overflow-hidden rounded-xl border border-line-subtle bg-surface shadow-xs transition-all duration-300 ease-out hover:-translate-y-1 hover:border-line hover:shadow-lg dark:hover:shadow-black/40 ${className}`}
      >
        {/* Foto à Esquerda — aspect-[3/4] fixo para nunca espichar verticalmente */}
        <div className={`relative ${photoWidthClass} shrink-0 overflow-hidden bg-sunken aspect-[3/4]`}>
          {person.coverUrl ? (
            <div className="relative size-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={cleanUrl || person.coverUrl}
                alt={person.name}
                loading="lazy"
                style={framingStyle}
                className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-40 transition-opacity duration-300 group-hover:opacity-20" />
            </div>
          ) : (
            <div className="flex size-full items-center justify-center bg-surface-2 font-serif text-3xl sm:text-4xl font-bold text-ink-muted">
              {getInitials(person.name)}
            </div>
          )}

          {person.featured && (
            <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-action/95 px-2 py-0.5 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-white shadow-md backdrop-blur-xs">
              <LuAward className="size-3" aria-hidden="true" />
              Destaque
            </span>
          )}
        </div>

        {/* Informações à Direita */}
        <div className={`flex flex-1 flex-col justify-center ${paddingClass} min-w-0`}>
          <h2 className={titleClass}>
            {person.name}
          </h2>

          {/* Caixa de Cargo & Mandato */}
          {showRole && (filteredRoles.length > 0 || activeRoleTitle) && (
            <div className="mt-3.5 sm:mt-4 flex w-full flex-col gap-2.5">
              {rolesDisplay === 'all' && filteredRoles.length > 1 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {filteredRoles.map((r) => {
                    return (
                      <div
                        key={r.id}
                        className="rounded-xl border border-line-subtle/80 bg-surface-2/40 p-2.5 sm:px-3 sm:py-2.5 flex flex-col gap-1 transition-colors group-hover:bg-surface-2/70"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <RoleIcon
                            title={r.title}
                            className="size-4 shrink-0 object-contain"
                          />
                          <span className="text-xs font-bold uppercase tracking-wider text-ink truncate">
                            {r.title}
                          </span>
                        </div>
                        {showPeriod && r.period && (
                          <div className="mt-1 ml-5.5 flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                            <LuCalendar className="size-3 shrink-0 text-ink-muted/80" aria-hidden="true" />
                            <span>{r.period}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                (() => {
                  const primary = filteredRoles[0];
                  const title = primary?.title ?? activeRoleTitle;
                  const period = primary?.period;
                  const extraCount = filteredRoles.length - 1;

                  if (!title) return null;

                  return (
                    <div className="flex flex-col gap-2">
                      <div className="flex flex-col rounded-xl border border-line-subtle/80 bg-surface-2/40 p-3 sm:p-4 transition-colors group-hover:bg-surface-2/70">
                        <div className="flex items-center gap-2.5 sm:gap-3">
                          <RoleIcon
                            title={title}
                            className="size-5 shrink-0 object-contain"
                          />
                          <span className="truncate text-xs sm:text-sm font-bold uppercase tracking-wider text-ink">
                            {title}
                          </span>
                        </div>

                        {showPeriod && period && (
                          <div className="mt-2 ml-6.5 sm:ml-8 flex items-center gap-2 text-xs sm:text-sm font-semibold text-ink-muted">
                            <LuCalendar className="size-3.5 shrink-0 text-ink-muted/70" aria-hidden="true" />
                            <span>{period}</span>
                          </div>
                        )}
                      </div>

                      {extraCount > 0 && (
                        <p className="text-[11px] font-medium text-ink-muted/80 pl-1">
                          + {extraCount} {extraCount === 1 ? 'outro mandato' : 'outros mandatos'}
                        </p>
                      )}
                    </div>
                  );
                })()
              )}
            </div>
          )}

          {/* Biografia resumida (se houver e descriptionLines > 0) */}
          {descriptionLines > 0 && person.biography && (() => {
            const cleanBio = stripHtml(person.biography);
            return cleanBio ? (
              <p className={`mt-3 ${clampClass} text-xs sm:text-sm leading-relaxed text-ink-2/85 font-normal`}>
                {cleanBio}
              </p>
            ) : null;
          })()}
        </div>
      </Link>
    );
  }

  // 2. Estilo Retrato / Poster
  if (cardStyle === 'portrait') {
    return (
      <Link
        href={`/p/${person.slug}`}
        className={`group relative flex flex-col overflow-hidden rounded-3xl bg-raised shadow-sm ring-1 ring-black/5 transition-all duration-300 ease-out hover:-translate-y-1.5 hover:shadow-xl hover:ring-black/10 aspect-[3/4] ${className}`}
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
            <div className="flex size-full items-center justify-center bg-surface-2 font-serif text-4xl font-bold text-ink-muted">
              {getInitials(person.name)}
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
        </div>

        {person.featured && (
          <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-action/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-md backdrop-blur-xs">
            <LuAward className="size-3" aria-hidden="true" />
            Destaque
          </span>
        )}

        <div className="relative mt-auto p-5 text-white">
          {showRole && filteredRoles.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {filteredRoles.map((r) => (
                <span
                  key={r.id}
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide backdrop-blur-md border border-white/20 shadow-xs"
                  style={{
                    backgroundColor: r.color ? `${r.color}35` : 'rgba(255,255,255,0.18)',
                    color: r.color ? r.color : '#FFFFFF',
                  }}
                >
                  <span
                    className="size-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: r.color ?? '#FFFFFF' }}
                    aria-hidden="true"
                  />
                  <span>{r.title}</span>
                  {showPeriod && r.period && (
                    <span className="text-[10px] text-white/80 font-normal">
                      • {r.period}
                    </span>
                  )}
                </span>
              ))}
            </div>
          )}
          <h2 className="font-serif text-xl font-bold leading-tight drop-shadow-sm group-hover:text-action-contrast">
            {person.name}
          </h2>
          {showRole && !filteredRoles.length && activeRoleTitle && (
            <p className="mt-1 text-xs text-white/85">{activeRoleTitle}</p>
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
          <h2 className="truncate text-sm font-bold text-ink transition-colors group-hover:text-action">
            {person.name}
          </h2>
          {showRole && (activeRoleTitle || (filteredRoles && filteredRoles[0]?.title)) && (
            <p className="truncate text-xs text-ink-muted">
              {filteredRoles?.[0]?.title ?? activeRoleTitle}
              {showPeriod && filteredRoles?.[0]?.period && ` • ${filteredRoles[0].period}`}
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
      className={`group relative flex flex-col overflow-hidden rounded-3xl border border-line-subtle/80 bg-surface p-5 shadow-xs transition-all duration-300 ease-out hover:-translate-y-1.5 hover:border-line hover:shadow-xl dark:hover:shadow-black/40 ${className}`}
    >
      {/* Foto ou Iniciais */}
      <div className="relative mb-4 aspect-square w-full overflow-hidden rounded-2xl bg-sunken ring-1 ring-black/5 dark:ring-white/10">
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
          <div className="flex size-full items-center justify-center bg-surface-2 font-serif text-3xl font-bold text-ink-muted">
            {getInitials(person.name)}
          </div>
        )}

        {/* Gradiente sutil no hover */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

        {person.featured && (
          <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-action/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-md backdrop-blur-xs">
            <LuAward className="size-3" aria-hidden="true" />
            Destaque
          </span>
        )}
      </div>

      {/* Informações da Personalidade */}
      <div className="flex flex-1 flex-col justify-between">
        <div>
          <h2 className="font-serif text-lg sm:text-xl font-bold leading-tight tracking-tight text-ink transition-colors group-hover:text-action">
            {person.name}
          </h2>

          {/* Cargos e papéis históricos com suporte a PersonRole.color */}
          {showRole && (
            filteredRoles.length > 0 ? (
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                {filteredRoles.map((r) => {
                  const hasColor = Boolean(r.color);
                  return (
                    <div key={r.id} className="flex flex-wrap items-center gap-1.5">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold tracking-tight shadow-2xs transition-all"
                        style={
                          hasColor
                            ? {
                                borderColor: `${r.color}35`,
                                backgroundColor: `${r.color}15`,
                                color: r.color!,
                                borderWidth: '1px',
                              }
                            : {
                                borderColor: 'var(--t-border-subtle)',
                                backgroundColor: 'var(--t-action-secondary-bg)',
                                color: 'var(--t-text-primary)',
                                borderWidth: '1px',
                              }
                        }
                      >
                        <span
                          className="size-1.5 rounded-full shrink-0"
                          style={{
                            backgroundColor: hasColor ? r.color! : 'var(--t-action-primary-bg)',
                            boxShadow: hasColor ? `0 0 6px ${r.color}80` : undefined,
                          }}
                          aria-hidden="true"
                        />
                        <span>{r.title}</span>
                      </span>

                      {showPeriod && r.period && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-line-subtle bg-surface-2/80 px-2.5 py-1 text-[11px] font-medium text-ink-2 shadow-2xs backdrop-blur-xs">
                          <LuCalendar className="size-3 text-ink-muted/80 shrink-0" aria-hidden="true" />
                          <span>{r.period}</span>
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : activeRoleTitle ? (
              <div className="mt-2.5 flex items-center">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line-subtle bg-surface-2 px-2.5 py-1 text-xs font-semibold text-ink shadow-2xs">
                  <span className="size-1.5 rounded-full bg-action shrink-0" aria-hidden="true" />
                  <span>{activeRoleTitle}</span>
                </span>
              </div>
            ) : null
          )}

          {person.biography && (() => {
            const cleanBio = stripHtml(person.biography);
            return cleanBio ? (
              <p
                className={`mt-3 ${clampClass} text-xs sm:text-[13px] leading-relaxed text-ink-2/85 font-normal`}
              >
                {cleanBio}
              </p>
            ) : null;
          })()}
        </div>

        {itemCount !== undefined && (
          <div className="mt-5 flex items-center justify-between border-t border-line-subtle/80 pt-3.5 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-ink-muted">
              <span className="size-1.5 rounded-full bg-ink-muted/40" />
              {itemCount} {itemCount === 1 ? 'item' : 'itens'} no acervo
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-action transition-transform duration-200 group-hover:translate-x-0.5">
              Ver perfil
              <LuArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </div>
        )}
      </div>
    </Link>
  );
}
