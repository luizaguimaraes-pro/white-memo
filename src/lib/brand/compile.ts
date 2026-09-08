/**
 * Compilador de tema: MemoriaConfig -> CSS Custom Properties.
 *
 * Roda no servidor a cada boot (e é cacheado). O resultado é um bloco <style>
 * injetado no layout. Consequência prática: trocar a marca do cliente não
 * exige rebuild nem invalida o bundle JS — só muda o valor das variáveis.
 */
import {
  type MemoriaConfig,
  type FormConfig,
  type TypographyConfig,
  BORDER_WEIGHT,
} from './contract';
import {
  generateScale,
  generateNeutralScale,
  contrast,
  stepWithContrast,
  pickActionPair,
  STEPS,
  type ColorScale,
  type ScaleStep,
} from './oklch';

/** Passo vizinho na escala, usado para estados hover/active coerentes. */
function neighbour(step: ScaleStep, offset: number): ScaleStep {
  const index = STEPS.indexOf(step);
  const target = index + offset;
  if (target >= 0 && target < STEPS.length) return STEPS[target];
  // Perto da ponta, inverte o sentido para o estado ainda ser perceptível.
  return STEPS[Math.max(0, Math.min(STEPS.length - 1, index - offset))];
}

export interface ContrastIssue {
  pair: string;
  ratio: number;
  required: number;
  hint: string;
}

export interface CompiledTheme {
  cssVars: string;
  brandScale: ColorScale;
  neutralScale: ColorScale;
  /**
   * Impressão digital do tema. Entra na URL de qualquer recurso derivado da
   * marca (arte gerada, OG image) para que a troca de identidade invalide o
   * cache. Sem isso, uma CDN com `immutable` continuaria servindo as capas do
   * cliente anterior depois do rebranding — o pior defeito possível num white
   * label, porque só aparece depois da entrega.
   */
  hash: string;
  /** Falhas de contraste WCAG AA. Vazio = tema aprovado. */
  issues: ContrastIssue[];
}

/** FNV-1a — barato e suficiente para invalidação de cache. */
function fingerprint(input: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < input.length; index++) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(36);
}

const RADIUS: Record<FormConfig['radius'], { sm: string; card: string; pill: string }> = {
  sharp: { sm: '0px', card: '0px', pill: '2px' },
  soft: { sm: '4px', card: '10px', pill: '999px' },
  round: { sm: '8px', card: '18px', pill: '999px' },
};

const DENSITY: Record<FormConfig['density'], { gutter: string; row: string; section: string }> = {
  comfortable: { gutter: '1.25rem', row: '0.875rem', section: '4.5rem' },
  compact: { gutter: '0.875rem', row: '0.5rem', section: '3rem' },
};

const TYPE_SCALE: Record<TypographyConfig['scale'], Record<string, string>> = {
  // Escala densa: tabelas e listas longas, típico de arquivo público.
  compact: { xs: '0.75rem', sm: '0.8125rem', base: '0.9375rem', lg: '1.0625rem', xl: '1.25rem', '2xl': '1.5rem', '3xl': '1.875rem', '4xl': '2.25rem' },
  default: { xs: '0.75rem', sm: '0.875rem', base: '1rem', lg: '1.125rem', xl: '1.375rem', '2xl': '1.75rem', '3xl': '2.25rem', '4xl': '3rem' },
  // Escala editorial: salto grande entre corpo e título, para narrativa.
  editorial: { xs: '0.8125rem', sm: '0.9375rem', base: '1.0625rem', lg: '1.25rem', xl: '1.625rem', '2xl': '2.25rem', '3xl': '3.25rem', '4xl': '4.5rem' },
};

const MOTION: Record<MemoriaConfig['motion'], { fast: string; base: string; slow: string }> = {
  none: { fast: '0ms', base: '0ms', slow: '0ms' },
  subtle: { fast: '120ms', base: '200ms', slow: '320ms' },
  expressive: { fast: '160ms', base: '280ms', slow: '480ms' },
};

const SHADOW: Record<FormConfig['elevation'], { raised: string; overlay: string }> = {
  flat: { raised: 'none', overlay: '0 4px 16px rgb(0 0 0 / 0.10)' },
  layered: {
    raised: '0 1px 2px rgb(0 0 0 / 0.05), 0 4px 12px rgb(0 0 0 / 0.06)',
    overlay: '0 8px 32px rgb(0 0 0 / 0.16)',
  },
};

/** Cores de estado. Não vêm da marca: vermelho de erro precisa parecer erro. */
const STATUS = {
  info: { bg: '#eff6ff', fg: '#1e40af', border: '#bfdbfe' },
  success: { bg: '#f0fdf4', fg: '#166534', border: '#bbf7d0' },
  warning: { bg: '#fffbeb', fg: '#92400e', border: '#fde68a' },
  danger: { bg: '#fef2f2', fg: '#991b1b', border: '#fecaca' },
} as const;

function check(
  issues: ContrastIssue[],
  pair: string,
  fg: string,
  bg: string,
  required: number,
  hint: string,
) {
  const ratio = contrast(fg, bg);
  if (ratio < required) issues.push({ pair, ratio: Math.round(ratio * 100) / 100, required, hint });
}

export function compileTheme(config: MemoriaConfig): CompiledTheme {
  const { brand, typography, form, motion } = config;

  const brandScale = generateScale(brand.primary);
  const accentScale = generateScale(brand.secondary ?? brand.primary);
  const neutralScale = generateNeutralScale(brand.primary, brand.neutralTint ?? 'brand');

  const surfacePage = neutralScale[50];
  const surfaceRaised = '#ffffff';
  const surfaceSunken = neutralScale[100];

  const textPrimary = neutralScale[950];
  // Texto secundário e auxiliar são derivados por contraste, não fixados num
  // passo: a matiz do neutro muda com a marca e um passo que passa em AA para
  // um cliente reprova por 0,05 no seguinte.
  const textSecondary = stepWithContrast(neutralScale, surfaceRaised, 7, 'darker');
  const textMuted = stepWithContrast(neutralScale, surfacePage, 4.5, 'darker');

  // A ação carrega a marca, mas nunca ao custo da legibilidade: o passo é
  // escolhido, não presumido.
  const action = pickActionPair(brandScale, brand.primary, neutralScale[950], 4.5);
  const actionBg = action.bg;
  const actionFg = action.fg;
  const actionHover = brandScale[neighbour(action.step, 1)];
  const actionActive = brandScale[neighbour(action.step, 2)];

  // Link precisa de 4.5:1 contra a superfície, então buscamos o passo que
  // atende em vez de fixar brand-600 e torcer.
  const textLink = stepWithContrast(brandScale, surfaceRaised, 4.5, 'darker');

  const issues: ContrastIssue[] = [];
  check(issues, 'text.primary / surface.page', textPrimary, surfacePage, 4.5, 'Escureça o neutro 950.');
  check(issues, 'text.secondary / surface.raised', textSecondary, surfaceRaised, 4.5, 'Use um passo mais escuro para texto secundário.');
  check(issues, 'text.muted / surface.page', textMuted, surfacePage, 4.5, 'Texto auxiliar ainda precisa de AA.');
  check(issues, 'action.primary.fg / action.primary.bg', actionFg, actionBg, 4.5, 'A cor de marca não sustenta texto legível: informe uma primária mais escura ou mais clara.');
  check(issues, 'text.link / surface.raised', textLink, surfaceRaised, 4.5, 'A marca é clara demais para servir de cor de link.');
  check(issues, 'border.focus / surface.page', brandScale[700], surfacePage, 3, 'O anel de foco precisa de 3:1 — exigência de navegação por teclado.');

  const radius = RADIUS[form.radius];
  const density = DENSITY[form.density];
  const shadow = SHADOW[form.elevation];
  const type = TYPE_SCALE[typography.scale];
  const speed = MOTION[motion];
  const borderBase = form.borderWeight === BORDER_WEIGHT.HAIRLINE ? '1px' : '1.5px';

  const lines: string[] = [];
  const push = (name: string, value: string) => lines.push(`  ${name}: ${value};`);

  for (const [step, value] of Object.entries(brandScale)) push(`--t-brand-${step}`, value);
  for (const [step, value] of Object.entries(accentScale)) push(`--t-accent-${step}`, value);
  for (const [step, value] of Object.entries(neutralScale)) push(`--t-neutral-${step}`, value);

  push('--t-surface-page', surfacePage);
  push('--t-surface-raised', surfaceRaised);
  push('--t-surface-sunken', surfaceSunken);
  push('--t-surface-overlay', 'rgb(0 0 0 / 0.55)');
  push('--t-surface-inverse', neutralScale[950]);

  push('--t-text-primary', textPrimary);
  push('--t-text-secondary', textSecondary);
  push('--t-text-muted', textMuted);
  push('--t-text-link', textLink);
  push('--t-text-on-action', actionFg);
  push('--t-text-on-inverse', neutralScale[50]);

  push('--t-action-primary-bg', actionBg);
  push('--t-action-primary-fg', actionFg);
  push('--t-action-primary-hover', actionHover);
  push('--t-action-primary-active', actionActive);
  push('--t-action-primary-disabled', neutralScale[300]);

  push('--t-action-secondary-bg', surfaceRaised);
  push('--t-action-secondary-fg', textPrimary);
  push('--t-action-secondary-hover', neutralScale[100]);
  push('--t-action-secondary-active', neutralScale[200]);

  push('--t-border-subtle', neutralScale[200]);
  push('--t-border-default', neutralScale[300]);
  push('--t-border-strong', neutralScale[400]);
  push('--t-border-focus', brandScale[700]);
  push('--t-border-width', borderBase);

  for (const [name, tokens] of Object.entries(STATUS)) {
    push(`--t-status-${name}-bg`, tokens.bg);
    push(`--t-status-${name}-fg`, tokens.fg);
    push(`--t-status-${name}-border`, tokens.border);
  }

  // Tokens de domínio: o produto tem vocabulário próprio. É isso que impede
  // o design system de virar um Bootstrap com outro nome.
  push('--t-acervo-badge-image', accentScale[100]);
  push('--t-acervo-badge-image-fg', accentScale[800]);
  push('--t-acervo-badge-video', brandScale[100]);
  push('--t-acervo-badge-video-fg', brandScale[800]);
  push('--t-acervo-badge-document', neutralScale[200]);
  push('--t-acervo-badge-document-fg', neutralScale[800]);
  push('--t-acervo-badge-livro', brandScale[200]);
  push('--t-acervo-badge-livro-fg', brandScale[900]);
  push('--t-acervo-badge-audio', accentScale[200]);
  push('--t-acervo-badge-audio-fg', accentScale[900]);

  push('--t-chat-user-bg', actionBg);
  push('--t-chat-user-fg', actionFg);
  push('--t-chat-ai-bg', surfaceSunken);
  push('--t-chat-ai-fg', textPrimary);

  // Superfície do hero. Vira token porque precisa inverter no modo escuro:
  // um degradê preso a `brand-50` fica luminoso demais sobre fundo preto.
  push('--t-hero-from', brandScale[50]);
  push('--t-hero-dot', brandScale[200]);
  push('--t-hero-glow', brandScale[100]);

  push('--t-radius-sm', radius.sm);
  push('--t-radius-card', radius.card);
  push('--t-radius-pill', radius.pill);
  push('--t-shadow-raised', shadow.raised);
  push('--t-shadow-overlay', shadow.overlay);

  push('--t-space-gutter', density.gutter);
  push('--t-space-row', density.row);
  push('--t-space-section', density.section);

  const SANS_STACK = 'ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif';
  const SERIF_STACK = 'ui-serif, Georgia, Cambria, Times New Roman, serif';
  const stackFor = (kind: 'sans' | 'serif' | undefined) =>
    kind === 'serif' ? SERIF_STACK : SANS_STACK;

  push('--t-font-display', `"${typography.display}", ${stackFor(typography.displayKind)}`);
  push('--t-font-body', `"${typography.body}", ${stackFor(typography.bodyKind)}`);
  push('--t-font-mono', `${typography.mono ?? 'ui-monospace'}, monospace`);
  push('--t-font-base-size', `${typography.baseSize}px`);
  for (const [name, value] of Object.entries(type)) push(`--t-text-${name}`, value);

  push('--t-motion-fast', speed.fast);
  push('--t-motion-base', speed.base);
  push('--t-motion-slow', speed.slow);

  // Dark mode derivado. Inversão automática falha em marcas institucionais com
  // cores escuras saturadas, então as superfícies escuras vêm do neutro — não
  // de uma inversão cega da escala de marca.
  const darkLines: string[] = [];
  const pushDark = (name: string, value: string) => darkLines.push(`    ${name}: ${value};`);
  // No escuro a ação permanece a mesma sempre que puder: clarear a marca "por
  // via das dúvidas" transforma um vermelho institucional em rosa e descaracteriza
  // o cliente. Só subimos na escala quando a cor perde separação do fundo escuro.
  const darkSurface = neutralScale[950];
  const darkAction =
    contrast(actionBg, darkSurface) >= 3
      ? action
      : pickActionPair(brandScale, brandScale[neighbour(action.step, -2)], neutralScale[950], 4.5);
  const darkActionBg = darkAction.bg;
  const darkActionFg = darkAction.fg;

  pushDark('--t-surface-page', neutralScale[950]);
  pushDark('--t-surface-raised', neutralScale[900]);
  pushDark('--t-surface-sunken', '#0b0b0c');
  pushDark('--t-surface-inverse', neutralScale[50]);
  pushDark('--t-text-primary', neutralScale[50]);
  pushDark('--t-text-secondary', neutralScale[300]);
  pushDark('--t-text-muted', neutralScale[400]);
  pushDark('--t-text-link', stepWithContrast(brandScale, neutralScale[950], 4.5, 'lighter'));
  pushDark('--t-text-on-action', darkActionFg);
  pushDark('--t-text-on-inverse', neutralScale[950]);
  pushDark('--t-action-primary-bg', darkActionBg);
  pushDark('--t-action-primary-fg', darkActionFg);
  pushDark('--t-action-primary-hover', brandScale[neighbour(darkAction.step, -1)]);
  pushDark('--t-action-primary-active', brandScale[neighbour(darkAction.step, -2)]);
  pushDark('--t-action-secondary-bg', neutralScale[800]);
  pushDark('--t-action-secondary-fg', neutralScale[50]);
  pushDark('--t-action-secondary-hover', neutralScale[700]);
  pushDark('--t-border-subtle', neutralScale[800]);
  pushDark('--t-border-default', neutralScale[700]);
  pushDark('--t-border-strong', neutralScale[600]);
  pushDark('--t-border-focus', brandScale[400]);
  pushDark('--t-chat-ai-bg', neutralScale[800]);
  pushDark('--t-chat-ai-fg', neutralScale[50]);
  pushDark('--t-acervo-badge-document', neutralScale[800]);
  pushDark('--t-acervo-badge-document-fg', neutralScale[100]);
  pushDark('--t-acervo-badge-livro', brandScale[900]);
  pushDark('--t-acervo-badge-livro-fg', brandScale[100]);
  pushDark('--t-hero-from', neutralScale[900]);
  pushDark('--t-hero-dot', neutralScale[700]);
  pushDark('--t-hero-glow', brandScale[900]);

  check(issues, 'dark: text.primary / surface.page', neutralScale[50], neutralScale[950], 4.5, 'Ajuste os extremos do neutro no modo escuro.');
  check(issues, 'dark: action.primary.fg / bg', darkActionFg, darkActionBg, 4.5, 'A marca clareada ainda não sustenta texto no modo escuro.');

  const cssVars = [
    ':root {',
    ...lines,
    '}',
    '',
    '@media (prefers-color-scheme: dark) {',
    '  :root:not([data-theme="light"]) {',
    ...darkLines,
    '  }',
    '}',
    '',
    ':root[data-theme="dark"] {',
    ...darkLines.map((l) => l.replace(/^ {4}/, '  ')),
    '}',
  ].join('\n');

  // A aparência entra na impressão digital porque a arte gerada depende dela:
  // sem isso, trocar de claro para escuro deixaria as capas antigas em cache.
  const hash = fingerprint(`${cssVars}|${config.appearance ?? 'light'}`);

  return { cssVars, brandScale, neutralScale, hash, issues };
}
