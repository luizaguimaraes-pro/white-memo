import Image from 'next/image';
import { getTenantConfig } from '@/lib/brand/tenant';

type Tone = 'on-action' | 'on-page';

/**
 * Marca do cliente.
 *
 * Sem arquivo de logo configurado, compomos um lockup tipográfico com a fonte
 * de display e a cor do cliente. Uma implantação nunca começa exibindo um
 * retângulo vazio — nem, muito menos, a marca do cliente anterior.
 */
export async function Logo({ tone = 'on-page', compact = false }: { tone?: Tone; compact?: boolean }) {
  const config = await getTenantConfig();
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
    // `min-w-0` no conjunto e `truncate` no texto: sem os dois, o nome da
    // instituição não cede espaço nenhum e empurra o que vem depois para fora
    // da tela em telefone. Nome comprido é a regra neste produto — "Centro de
    // Memória Institucional" já não cabe em 375px ao lado de um botão.
    <span className="flex min-w-0 items-center gap-3">
      {brand.logo?.mark?.src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={brand.logo.mark.src}
          alt={brand.logo.mark.alt || institution.name}
          className="size-11 shrink-0 rounded-[12px] object-cover shadow-sm border border-line-subtle"
        />
      ) : (
        <span
          aria-hidden
          className="grid size-11 shrink-0 place-items-center rounded-[12px] text-base font-bold tracking-tight text-on-action"
          style={
            tone === 'on-action'
              ? { background: 'color-mix(in oklab, var(--t-text-on-action) 18%, transparent)' }
              : {
                  background: 'var(--t-action-primary-bg)',
                  boxShadow: '0 1px 2px rgb(0 0 0 / 0.12)',
                }
          }
        >
          {initials(institution.name)}
        </span>
      )}
      <span className="flex min-w-0 flex-col leading-tight">
        <span className={`font-display truncate text-[15px] font-bold tracking-tight ${inkClass}`}>
          {compact ? institution.shortName : institution.name}
        </span>
        {!compact && (
          // A mantenedora some no telefone: é a informação menos essencial do
          // lockup e a primeira a roubar linha de um nome já comprido.
          <span
            className={`hidden truncate text-[11px] font-medium tracking-wide uppercase sm:block ${mutedClass}`}
          >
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
