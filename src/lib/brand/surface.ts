/**
 * Resolução de contraste e superfície (White-Label).
 *
 * Garante uma regra unificada de contraste WCAG AA para qualquer bloco com fundo
 * customizável (hero, cartões temáticos, páginas personalizadas).
 */
import { wcagContrast, wcagLuminance, interpolate, formatHex, parse } from 'culori';
import type {
  SurfaceBackground,
  SurfaceText,
  GradientDirection,
} from './contract';
import { normalizeHexColor } from './color-utils';

const DEFAULT_DARK_INK = '#111827';
const DEFAULT_LIGHT_INK = '#ffffff';

const DIRECTION_MAP: Record<GradientDirection, string> = {
  'to-b': 'to bottom',
  'to-br': 'to bottom right',
  'to-r': 'to right',
  'to-tr': 'to top right',
};

/** Luminância relativa WCAG (0 a 1). */
export function relativeLuminance(hex: string): number {
  try {
    const normalized = normalizeHexColor(hex, DEFAULT_DARK_INK);
    const parsed = parse(normalized);
    if (!parsed) return 0;
    const lum = wcagLuminance(parsed);
    return typeof lum === 'number' && !Number.isNaN(lum) ? lum : 0;
  } catch {
    return 0;
  }
}

/** Razão de contraste WCAG entre duas cores (1 a 21). */
export function contrastRatio(a: string, b: string): number {
  try {
    const normA = normalizeHexColor(a, DEFAULT_DARK_INK);
    const normB = normalizeHexColor(b, DEFAULT_LIGHT_INK);
    const parsedA = parse(normA);
    const parsedB = parse(normB);
    if (!parsedA || !parsedB) return 1;
    const ratio = wcagContrast(parsedA, parsedB);
    return typeof ratio === 'number' && !Number.isNaN(ratio) ? ratio : 1;
  } catch {
    return 1;
  }
}

/** True quando o fundo pede texto claro. Limiar WCAG: luminância < 0.5. */
export function isDarkBackground(hex: string): boolean {
  return relativeLuminance(hex) < 0.5;
}

/**
 * Cor efetiva do fundo de uma superfície, para fins de contraste.
 *
 * Em degradê, avalia a média das duas paradas: um degradê vinho→creme não
 * tem resposta certa, e a média erra menos que escolher uma ponta.
 */
export function effectiveBackgroundColor(
  bg: SurfaceBackground | undefined,
  fallback = '#ffffff',
): string | null {
  if (!bg || !bg.style || bg.style === 'auto' || bg.style === 'image') {
    return null;
  }

  if (bg.style === 'solid') {
    return normalizeHexColor(bg.color, fallback);
  }

  if (bg.style === 'gradient') {
    const c1 = normalizeHexColor(bg.color, fallback);
    const c2 = normalizeHexColor(bg.colorTo, fallback);
    try {
      const interpolator = interpolate([c1, c2]);
      const mid = interpolator(0.5);
      return formatHex(mid) ?? c1;
    } catch {
      return c1;
    }
  }

  return null;
}

export interface ResolvedSurface {
  /** Valor pronto para `style.background`. Null = usar o padrão do bloco. */
  background: string | null;
  /** Cor do texto principal. */
  ink: string;
  /** Texto secundário — mesma cor com opacidade reduzida. */
  inkMuted: string;
  /** Borda/divisor sobre a superfície. */
  line: string;
  /** True quando o texto resolvido é claro. Decide variantes de botão. */
  onDark: boolean;
}

/** Resolve fundo + texto de uma vez. É a única porta que os blocos usam. */
export function resolveSurface(
  bg: SurfaceBackground | undefined,
  text: SurfaceText | undefined,
  opts?: { hasImage?: boolean },
): ResolvedSurface {
  const hasImage = Boolean(opts?.hasImage || bg?.style === 'image');
  const isAuto = !bg?.style || bg.style === 'auto';

  // 1. Resolver valor CSS do fundo
  let background: string | null = null;
  if (!hasImage && !isAuto) {
    if (bg?.style === 'solid') {
      background = normalizeHexColor(bg.color, '#ffffff');
    } else if (bg?.style === 'gradient') {
      const dir = bg.direction ? DIRECTION_MAP[bg.direction] ?? 'to bottom' : 'to bottom';
      const c1 = normalizeHexColor(bg.color, '#ffffff');
      const c2 = normalizeHexColor(bg.colorTo, '#000000');
      background = `linear-gradient(${dir}, ${c1}, ${c2})`;
    }
  }

  // 2. Cor efetiva para cálculo de luminância
  const effectiveBg = effectiveBackgroundColor(bg, '#ffffff');

  // 3. Resolver onDark
  let onDark = false;
  if (hasImage) {
    onDark = true;
  } else if (text?.textMode === 'light') {
    onDark = true;
  } else if (text?.textMode === 'dark') {
    onDark = false;
  } else if (text?.textMode === 'custom') {
    if (text.textColor) {
      // Se a cor do texto escolhida for clara, consideramos onDark (variantes claras)
      onDark = !isDarkBackground(normalizeHexColor(text.textColor, DEFAULT_DARK_INK));
    } else {
      onDark = false;
    }
  } else {
    // textMode 'auto' ou ausente
    if (isAuto) {
      onDark = false;
    } else if (effectiveBg) {
      onDark = isDarkBackground(effectiveBg);
    } else {
      onDark = false;
    }
  }

  // 4. Resolver ink
  let ink: string;
  if (text?.textMode === 'custom' && text.textColor) {
    ink = normalizeHexColor(text.textColor, onDark ? DEFAULT_LIGHT_INK : DEFAULT_DARK_INK);
  } else if (text?.textMode === 'dark') {
    ink = DEFAULT_DARK_INK;
  } else if (text?.textMode === 'light') {
    ink = DEFAULT_LIGHT_INK;
  } else {
    ink = onDark ? DEFAULT_LIGHT_INK : DEFAULT_DARK_INK;
  }

  const inkMuted = `color-mix(in srgb, ${ink} 75%, transparent)`;
  const line = `color-mix(in srgb, ${ink} 15%, transparent)`;

  return {
    background,
    ink,
    inkMuted,
    line,
    onDark,
  };
}

/** Para o aviso no editor. Retorna null quando o contraste está adequado (>= 4.5:1). */
export function contrastWarning(
  bg: SurfaceBackground | undefined,
  text: SurfaceText | undefined,
): { ratio: number; message: string } | null {
  const effectiveBg = effectiveBackgroundColor(bg, '#ffffff');
  if (!effectiveBg) return null;

  let textHex: string;
  if (text?.textMode === 'custom' && text.textColor) {
    textHex = normalizeHexColor(text.textColor, DEFAULT_DARK_INK);
  } else if (text?.textMode === 'light') {
    textHex = DEFAULT_LIGHT_INK;
  } else if (text?.textMode === 'dark') {
    textHex = DEFAULT_DARK_INK;
  } else {
    textHex = isDarkBackground(effectiveBg) ? DEFAULT_LIGHT_INK : DEFAULT_DARK_INK;
  }

  const ratio = contrastRatio(effectiveBg, textHex);
  const roundedRatio = Math.round(ratio * 10) / 10;

  if (roundedRatio < 4.5) {
    return {
      ratio: roundedRatio,
      message: `A razão de contraste (${roundedRatio}:1) está abaixo do recomendado pelas diretrizes WCAG AA (mínimo de 4.5:1).`,
    };
  }

  return null;
}
