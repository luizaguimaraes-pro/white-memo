import { describe, it, expect } from 'vitest';
import { compileTheme } from '@/lib/brand/compile';
import { contrast, generateScale } from '@/lib/brand/oklch';
import { FALLBACK_CONFIG } from '@/lib/brand/fallback';
import { SKINS } from '@/lib/brand/skins';
import type { MemoriaConfig } from '@/lib/brand/contract';

function configWith(patch: Partial<MemoriaConfig>): MemoriaConfig {
  return { ...structuredClone(FALLBACK_CONFIG), ...patch };
}

/** Lê o valor de uma custom property no bloco `:root` do CSS compilado. */
function rootVar(css: string, name: string): string | null {
  const root = css.slice(css.indexOf(':root {'), css.indexOf('\n}'));
  const match = root.match(new RegExp(`^\\s*${name}:\\s*(.+);$`, 'm'));
  return match ? match[1] : null;
}

/** Idem, no bloco `[data-theme="dark"]`. */
function darkVar(css: string, name: string): string | null {
  const dark = css.slice(css.indexOf(':root[data-theme="dark"] {'));
  const match = dark.match(new RegExp(`^\\s*${name}:\\s*(.+);$`, 'm'));
  return match ? match[1] : null;
}

const MARCAS = ['#2563EB', '#8B0000', '#0B3D2E', '#FFD400', '#6B7280', '#7C3AED', '#B45309'];

describe('compileTheme — estrutura do CSS', () => {
  const tema = compileTheme(FALLBACK_CONFIG);

  it('abre :root e fecha os três blocos de aparência', () => {
    expect(tema.cssVars).toContain(':root {');
    expect(tema.cssVars).toContain('@media (prefers-color-scheme: dark) {');
    expect(tema.cssVars).toContain(':root:not([data-theme="light"]) {');
    expect(tema.cssVars).toContain(':root[data-theme="dark"] {');
  });

  it('emite a escala de marca, de acento e de neutro completas', () => {
    for (const step of [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]) {
      expect(rootVar(tema.cssVars, `--t-brand-${step}`)).toMatch(/^#[0-9a-f]{6}$/i);
      expect(rootVar(tema.cssVars, `--t-accent-${step}`)).toMatch(/^#[0-9a-f]{6}$/i);
      expect(rootVar(tema.cssVars, `--t-neutral-${step}`)).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it('emite os tokens semânticos que os componentes consomem', () => {
    const obrigatorios = [
      '--t-surface-page', '--t-surface-raised', '--t-surface-sunken', '--t-surface-inverse',
      '--t-text-primary', '--t-text-secondary', '--t-text-muted', '--t-text-link', '--t-text-on-action',
      '--t-action-primary-bg', '--t-action-primary-fg', '--t-action-primary-hover', '--t-action-primary-active',
      '--t-border-subtle', '--t-border-default', '--t-border-strong', '--t-border-focus', '--t-border-width',
      '--t-radius-sm', '--t-radius-card', '--t-radius-pill',
      '--t-shadow-raised', '--t-shadow-overlay',
      '--t-space-gutter', '--t-space-row', '--t-space-section',
      '--t-font-display', '--t-font-body', '--t-font-mono', '--t-font-base-size',
      '--t-motion-fast', '--t-motion-base', '--t-motion-slow',
    ];
    for (const token of obrigatorios) {
      expect(rootVar(tema.cssVars, token), token).not.toBeNull();
    }
  });

  it('emite as quatro famílias de estado, que não vêm da marca', () => {
    for (const nome of ['info', 'success', 'warning', 'danger']) {
      for (const parte of ['bg', 'fg', 'border']) {
        expect(rootVar(tema.cssVars, `--t-status-${nome}-${parte}`)).toMatch(/^#[0-9a-f]{6}$/i);
      }
    }
  });

  it('emite os tokens de domínio do acervo — o design system tem vocabulário próprio', () => {
    for (const tipo of ['image', 'video', 'document', 'livro', 'audio']) {
      expect(rootVar(tema.cssVars, `--t-acervo-badge-${tipo}`)).not.toBeNull();
      expect(rootVar(tema.cssVars, `--t-acervo-badge-${tipo}-fg`)).not.toBeNull();
    }
  });

  it('repete o bloco escuro na media query e no seletor explícito', () => {
    const porMedia = tema.cssVars
      .slice(tema.cssVars.indexOf('@media'), tema.cssVars.indexOf(':root[data-theme="dark"]'))
      .match(/--t-[\w-]+:/g);
    const porSeletor = tema.cssVars
      .slice(tema.cssVars.indexOf(':root[data-theme="dark"]'))
      .match(/--t-[\w-]+:/g);
    expect(porMedia).toEqual(porSeletor);
  });
});

describe('compileTheme — contraste', () => {
  it('a configuração de fallback sobe sem nenhuma falha de contraste', () => {
    expect(compileTheme(FALLBACK_CONFIG).issues).toEqual([]);
  });

  it.each(MARCAS)('a marca %s produz ação e link legíveis', (primary) => {
    const tema = compileTheme(configWith({ brand: { primary, neutralTint: 'brand' } }));

    const actionBg = rootVar(tema.cssVars, '--t-action-primary-bg')!;
    const actionFg = rootVar(tema.cssVars, '--t-action-primary-fg')!;
    expect(contrast(actionBg, actionFg)).toBeGreaterThanOrEqual(4.5);

    const link = rootVar(tema.cssVars, '--t-text-link')!;
    expect(contrast(link, '#ffffff')).toBeGreaterThanOrEqual(4.5);
  });

  it.each(MARCAS)('a marca %s mantém o anel de foco em 3:1 sobre a página', (primary) => {
    const tema = compileTheme(configWith({ brand: { primary, neutralTint: 'brand' } }));
    const foco = rootVar(tema.cssVars, '--t-border-focus')!;
    const pagina = rootVar(tema.cssVars, '--t-surface-page')!;
    expect(contrast(foco, pagina)).toBeGreaterThanOrEqual(3);
  });

  it.each(MARCAS)('a marca %s continua legível no modo escuro', (primary) => {
    const tema = compileTheme(configWith({ brand: { primary, neutralTint: 'brand' } }));
    expect(contrast(darkVar(tema.cssVars, '--t-text-primary')!, darkVar(tema.cssVars, '--t-surface-page')!))
      .toBeGreaterThanOrEqual(4.5);
    expect(contrast(darkVar(tema.cssVars, '--t-action-primary-bg')!, darkVar(tema.cssVars, '--t-action-primary-fg')!))
      .toBeGreaterThanOrEqual(4.5);
    expect(contrast(darkVar(tema.cssVars, '--t-text-link')!, darkVar(tema.cssVars, '--t-surface-page')!))
      .toBeGreaterThanOrEqual(4.5);
  });

  it('relata a falha com par, razão, exigência e dica em vez de lançar', () => {
    // Escala degenerada de propósito: cinza médio não sustenta nada.
    const tema = compileTheme(configWith({ brand: { primary: '#7f7f7f', neutralTint: 'pure' } }));
    for (const issue of tema.issues) {
      expect(issue.pair).toBeTruthy();
      expect(issue.hint).toBeTruthy();
      expect(issue.ratio).toBeLessThan(issue.required);
      expect(issue.ratio).toBeGreaterThanOrEqual(1);
    }
  });

  it('mantém o botão de ação separado do fundo no modo escuro para marcas de luminosidade média', () => {
    for (const primary of ['#2563EB', '#8B0000', '#FFD400', '#B45309']) {
      const tema = compileTheme(configWith({ brand: { primary, neutralTint: 'brand' } }));
      const fundo = darkVar(tema.cssVars, '--t-surface-page')!;
      const acao = darkVar(tema.cssVars, '--t-action-primary-bg')!;
      expect(contrast(acao, fundo), `marca ${primary}`).toBeGreaterThanOrEqual(3);
    }
  });

  /*
   * DEFEITO CONHECIDO — ver o relatório da suíte.
   *
   * `pickActionPair` garante contraste entre o fundo do botão e o texto dele,
   * mas nunca entre o fundo do botão e a superfície da página. No modo escuro
   * o compilador só reescolhe a ação quando ela perde separação do fundo, e a
   * reescolha usa `neighbour(step, -2)` apenas como referência de luminosidade
   * — sem reconferir o resultado. Marca institucional escura (verde, marinho)
   * termina com botão a 1,8–2,7:1 do fundo, e `issues` continua vazio: o
   * validador dá o tema por aprovado.
   *
   * `it.fails` mantém a suíte verde enquanto o defeito existe e quebra no dia
   * em que ele for corrigido — que é quando este teste deve virar `it`.
   */
  it.fails('DEFEITO: marca institucional escura deixa o botão sem separação do fundo escuro', () => {
    for (const primary of ['#0B3D2E', '#1a1a2e', '#003366']) {
      const tema = compileTheme(configWith({ brand: { primary, neutralTint: 'brand' } }));
      const fundo = darkVar(tema.cssVars, '--t-surface-page')!;
      const acao = darkVar(tema.cssVars, '--t-action-primary-bg')!;
      expect(contrast(acao, fundo), `marca ${primary}`).toBeGreaterThanOrEqual(3);
    }
  });

  it.fails('DEFEITO: o validador não acusa a ação apagada no modo escuro', () => {
    const tema = compileTheme(configWith({ brand: { primary: '#1a1a2e', neutralTint: 'brand' } }));
    expect(tema.issues.map((i) => i.pair)).toContain('dark: action.primary.bg / surface.page');
  });
});

describe('compileTheme — a forma vem da configuração', () => {
  it('o raio muda com o estilo de forma', () => {
    const sharp = compileTheme(configWith({ form: { ...FALLBACK_CONFIG.form, radius: 'sharp' } }));
    const round = compileTheme(configWith({ form: { ...FALLBACK_CONFIG.form, radius: 'round' } }));
    expect(rootVar(sharp.cssVars, '--t-radius-card')).toBe('0px');
    expect(rootVar(round.cssVars, '--t-radius-card')).toBe('18px');
  });

  it('a densidade muda o respiro entre seções', () => {
    const confortavel = compileTheme(configWith({ form: { ...FALLBACK_CONFIG.form, density: 'comfortable' } }));
    const compacto = compileTheme(configWith({ form: { ...FALLBACK_CONFIG.form, density: 'compact' } }));
    expect(rootVar(confortavel.cssVars, '--t-space-section')).toBe('4.5rem');
    expect(rootVar(compacto.cssVars, '--t-space-section')).toBe('3rem');
  });

  it('a elevação plana zera a sombra elevada', () => {
    const plano = compileTheme(configWith({ form: { ...FALLBACK_CONFIG.form, elevation: 'flat' } }));
    expect(rootVar(plano.cssVars, '--t-shadow-raised')).toBe('none');
  });

  it('a espessura de borda acompanha o peso escolhido', () => {
    const fino = compileTheme(configWith({ form: { ...FALLBACK_CONFIG.form, borderWeight: 'hairline' } }));
    const marcado = compileTheme(configWith({ form: { ...FALLBACK_CONFIG.form, borderWeight: 'defined' } }));
    expect(rootVar(fino.cssVars, '--t-border-width')).toBe('1px');
    expect(rootVar(marcado.cssVars, '--t-border-width')).toBe('1.5px');
  });

  it('movimento "none" zera todas as durações — respeita quem desliga animação', () => {
    const parado = compileTheme(configWith({ motion: 'none' }));
    expect(rootVar(parado.cssVars, '--t-motion-fast')).toBe('0ms');
    expect(rootVar(parado.cssVars, '--t-motion-base')).toBe('0ms');
    expect(rootVar(parado.cssVars, '--t-motion-slow')).toBe('0ms');
  });

  it('a escala tipográfica muda o corpo e o salto até o título', () => {
    const compacta = compileTheme(configWith({ typography: { ...FALLBACK_CONFIG.typography, scale: 'compact' } }));
    const editorial = compileTheme(configWith({ typography: { ...FALLBACK_CONFIG.typography, scale: 'editorial' } }));
    expect(rootVar(compacta.cssVars, '--t-text-base')).toBe('0.9375rem');
    expect(rootVar(editorial.cssVars, '--t-text-4xl')).toBe('4.5rem');
  });
});

describe('compileTheme — pilha de fontes', () => {
  it('uma display serifada cai em serifada, não em sem-serifa', () => {
    const tema = compileTheme(
      configWith({
        typography: { ...FALLBACK_CONFIG.typography, display: 'Playfair Display', displayKind: 'serif' },
      }),
    );
    const stack = rootVar(tema.cssVars, '--t-font-display')!;
    expect(stack.startsWith('"Playfair Display"')).toBe(true);
    expect(stack).toContain('Georgia');
    expect(stack).not.toContain('system-ui');
  });

  it('sem "kind" declarado, o fallback é sem-serifa', () => {
    const tema = compileTheme(
      configWith({ typography: { ...FALLBACK_CONFIG.typography, display: 'Alguma', displayKind: undefined } }),
    );
    expect(rootVar(tema.cssVars, '--t-font-display')).toContain('system-ui');
  });

  it('sem mono declarada, usa a mono do sistema', () => {
    const tema = compileTheme(
      configWith({ typography: { ...FALLBACK_CONFIG.typography, mono: undefined } }),
    );
    expect(rootVar(tema.cssVars, '--t-font-mono')).toBe('ui-monospace, monospace');
  });

  it('o corpo respeita o tamanho base escolhido', () => {
    const tema = compileTheme(configWith({ typography: { ...FALLBACK_CONFIG.typography, baseSize: 17 } }));
    expect(rootVar(tema.cssVars, '--t-font-base-size')).toBe('17px');
  });
});

describe('compileTheme — impressão digital', () => {
  it('é estável para a mesma configuração', () => {
    expect(compileTheme(FALLBACK_CONFIG).hash).toBe(compileTheme(structuredClone(FALLBACK_CONFIG)).hash);
  });

  it('muda quando a marca muda — é o que invalida a capa gerada em cache', () => {
    const antes = compileTheme(configWith({ brand: { primary: '#2563EB' } })).hash;
    const depois = compileTheme(configWith({ brand: { primary: '#8B0000' } })).hash;
    expect(antes).not.toBe(depois);
  });

  it('muda quando só a aparência muda, ainda que o CSS seja idêntico', () => {
    const claro = compileTheme(configWith({ appearance: 'light' }));
    const escuro = compileTheme(configWith({ appearance: 'dark' }));
    expect(claro.cssVars).toBe(escuro.cssVars);
    expect(claro.hash).not.toBe(escuro.hash);
  });

  it('muda quando a forma muda', () => {
    const a = compileTheme(configWith({ form: { ...FALLBACK_CONFIG.form, radius: 'sharp' } })).hash;
    const b = compileTheme(configWith({ form: { ...FALLBACK_CONFIG.form, radius: 'round' } })).hash;
    expect(a).not.toBe(b);
  });

  it('é curta e segura para URL', () => {
    expect(compileTheme(FALLBACK_CONFIG).hash).toMatch(/^[0-9a-z]{1,8}$/);
  });
});

describe('compileTheme — escalas devolvidas', () => {
  it('devolve a escala de marca coerente com a cor informada', () => {
    const tema = compileTheme(configWith({ brand: { primary: '#8B0000' } }));
    expect(tema.brandScale).toEqual(generateScale('#8B0000'));
  });

  it('usa a primária como acento quando não há secundária', () => {
    const tema = compileTheme(configWith({ brand: { primary: '#2563EB' } }));
    for (const step of [50, 600, 950] as const) {
      expect(rootVar(tema.cssVars, `--t-accent-${step}`)).toBe(tema.brandScale[step]);
    }
  });

  it('separa acento de marca quando há secundária declarada', () => {
    const tema = compileTheme(configWith({ brand: { primary: '#2563EB', secondary: '#B45309' } }));
    expect(rootVar(tema.cssVars, '--t-accent-600')).not.toBe(tema.brandScale[600]);
  });
});

describe('compileTheme — todas as skins de prateleira', () => {
  it.each(Object.values(SKINS))('a skin $label compila sem falha de contraste', (skin) => {
    const tema = compileTheme(
      configWith({
        skin: skin.id,
        typography: { ...skin.typography },
        form: skin.form,
        motion: skin.motion,
      }),
    );
    expect(tema.issues).toEqual([]);
    expect(tema.cssVars.length).toBeGreaterThan(500);
  });
});
