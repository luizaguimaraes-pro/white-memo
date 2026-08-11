import Image from 'next/image';
import { config } from '@config/index';

type Tone = 'on-action' | 'on-page';

/**
 * Marca do cliente.
 *
 * Sem arquivo de logo configurado, compomos um lockup tipográfico com a fonte
 * de display e a cor do cliente. Uma implantação nunca começa exibindo um
 * retângulo vazio — nem, muito menos, a marca do cliente anterior.
 */
export function Logo({ tone = 'on-page', compact = false }: { tone?: Tone; compact?: boolean }) {
  const { institution, brand } = config;
  const source = tone === 'on-action' ? (brand.logo?.headerDark ?? brand.logo?.header) : brand.logo?.header;

  if (source) {
    return (
      <Image
        src={source.src}
        alt={source.alt}
        width={source.width ?? 200}
        height={source.height ?? 48}
        priority
        className="h-10 w-auto object-contain"
      />
    );
  }

  const inkClass = tone === 'on-action' ? 'text-on-action' : 'text-ink';
  const mutedClass = tone === 'on-action' ? 'text-on-action/75' : 'text-ink-muted';

  return (
    <span className="flex items-center gap-2.5">
      <span
        aria-hidden
        className="grid size-9 shrink-0 place-items-center rounded-[10px] text-sm font-bold tracking-tight text-on-action"
        style={
          tone === 'on-action'
            ? { background: 'color-mix(in oklab, var(--t-text-on-action) 18%, transparent)' }
            : {
                // Degradê curto entre marca e apoio: dá profundidade ao símbolo
                // sem depender de um arquivo de logo que o cliente ainda não enviou.
                background:
                  'linear-gradient(135deg, var(--t-action-primary-bg) 0%, var(--t-accent-600) 100%)',
                boxShadow: '0 1px 2px rgb(0 0 0 / 0.12)',
              }
        }
      >
        {initials(institution.name)}
      </span>
      <span className="flex flex-col leading-tight">
        <span className={`font-display text-[15px] font-bold tracking-tight ${inkClass}`}>
          {compact ? institution.shortName : institution.name}
        </span>
        {!compact && (
          <span className={`text-[11px] font-medium tracking-wide uppercase ${mutedClass}`}>
            {institution.organization}
          </span>
        )}
      </span>
    </span>
  );
}

function initials(name: string): string {
  const words = name
    .split(/\s+/)
    .filter((word) => word.length > 2 && !['de', 'da', 'do', 'dos', 'das'].includes(word.toLowerCase()));
  return words
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');
}
