/**
 * Motor de cor do Memo.
 *
 * O cliente informa uma cor de marca; aqui derivamos a escala perceptual
 * completa em OKLCH e validamos contraste. É isso que impede um cliente de
 * produzir um estado de foco invisível ou texto com 2:1 de contraste — a
 * liberdade é real, mas limitada ao que não quebra.
 */
import { converter, formatHex, parse, wcagContrast, clampChroma } from 'culori';

const toOklch = converter('oklch');
const toRgb = converter('rgb');

export type ScaleStep = 50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 950;
export type ColorScale = Record<ScaleStep, string>;

/**
 * Curva de luminosidade da escala. Não é linear: o olho distingue muito mais
 * variação nos tons claros, então os passos abrem à medida que escurecem.
 */
const LIGHTNESS: Record<ScaleStep, number> = {
  50: 0.977,
  100: 0.947,
  200: 0.894,
  300: 0.822,
  400: 0.731,
  500: 0.646,
  600: 0.567,
  700: 0.487,
  800: 0.406,
  900: 0.324,
  950: 0.235,
};

const STEPS = Object.keys(LIGHTNESS).map(Number) as ScaleStep[];

/** Passo onde a cor tem chroma máximo — o "tom cheio" da marca. */
const CHROMA_PEAK: ScaleStep = 600;

/**
 * Croma por passo. Cai nas pontas porque cor saturada em luminosidade extrema
 * sai do gamut sRGB e vira uma mancha chapada.
 */
function chromaFor(step: ScaleStep, baseChroma: number): number {
  const peakIndex = STEPS.indexOf(CHROMA_PEAK);
  const index = STEPS.indexOf(step);
  const distance = Math.abs(index - peakIndex) / Math.max(peakIndex, STEPS.length - 1 - peakIndex);
  const falloff = 1 - Math.pow(distance, 1.45) * 0.72;
  return Math.max(baseChroma * falloff, 0.004);
}

export interface Oklch {
  l: number;
  c: number;
  h: number;
}

/** Converte qualquer cor CSS válida para OKLCH. Lança se a cor for inválida. */
export function readColor(input: string): Oklch {
  const parsed = parse(input);
  if (!parsed) throw new Error(`Cor de marca inválida: "${input}"`);
  const color = toOklch(parsed);
  return { l: color.l ?? 0, c: color.c ?? 0, h: color.h ?? 0 };
}

function hexFrom(l: number, c: number, h: number): string {
  // clampChroma reduz o croma até a cor caber no gamut sRGB, preservando
  // matiz e luminosidade — degradar croma é imperceptível, degradar
  // luminosidade quebra a hierarquia visual.
  return formatHex(clampChroma({ mode: 'oklch', l, c, h }, 'oklch')) ?? '#000000';
}

/**
 * Gera a escala 50–950 a partir de uma única cor de marca.
 * Matiz é preservado; luminosidade e croma seguem a curva perceptual.
 */
export function generateScale(input: string): ColorScale {
  const base = readColor(input);
  const scale = {} as ColorScale;
  for (const step of STEPS) {
    scale[step] = hexFrom(LIGHTNESS[step], chromaFor(step, base.c), base.h);
  }
  return scale;
}

/**
 * Escala de neutros. Recebe uma pitada do matiz da marca quando pedido:
 * cinza puro ao lado de uma marca saturada parece sujo.
 */
export function generateNeutralScale(
  input: string,
  tint: 'pure' | 'warm' | 'cool' | 'brand' = 'brand',
): ColorScale {
  const base = readColor(input);
  const hue = tint === 'warm' ? 70 : tint === 'cool' ? 250 : base.h;
  const chroma = tint === 'pure' ? 0 : tint === 'brand' ? 0.008 : 0.006;

  const scale = {} as ColorScale;
  for (const step of STEPS) {
    // Neutros vão além do branco puro no topo para servir de superfície base.
    const l = step === 50 ? 0.995 : LIGHTNESS[step];
    scale[step] = hexFrom(l, chroma, hue);
  }
  return scale;
}

/** Razão de contraste WCAG 2.1 entre duas cores (1 a 21). */
export function contrast(a: string, b: string): number {
  return wcagContrast(a, b);
}

/**
 * Escolhe a cor de texto legível sobre um fundo, testando as candidatas em
 * ordem e devolvendo a primeira que atinge o mínimo. Se nenhuma atingir,
 * devolve a de maior contraste — o validador acusa o problema depois.
 */
export function readableOn(background: string, candidates: string[], minimum = 4.5): string {
  const passingCandidate = candidates.find((candidate) => contrast(background, candidate) >= minimum);
  if (passingCandidate) {
    return passingCandidate;
  }

  return candidates.reduce<{ readonly best: string; readonly bestRatio: number }>(
    (acc, candidate) => {
      const ratio = contrast(background, candidate);
      return ratio > acc.bestRatio ? { best: candidate, bestRatio: ratio } : acc;
    },
    { best: candidates[0] || '#ffffff', bestRatio: 0 }
  ).best;
}

/**
 * Encontra o passo da escala com contraste suficiente contra um fundo.
 * Usado para escolher a cor de link e de ícone sem depender de chute.
 */
export function stepWithContrast(
  scale: ColorScale,
  background: string,
  minimum: number,
  direction: 'darker' | 'lighter' = 'darker',
): string {
  const ordered = direction === 'darker' ? [...STEPS] : [...STEPS].reverse();
  for (const step of ordered) {
    if (contrast(background, scale[step]) >= minimum) return scale[step];
  }
  return direction === 'darker' ? scale[950] : scale[50];
}

/**
 * Escolhe o par (fundo de ação, texto sobre a ação) que respeita a marca e
 * garante legibilidade.
 *
 * Fixar a cor do botão em `brand-600` só funciona para marcas de luminosidade
 * média. Uma marca escura (verde institucional) clareada até o 600 não sustenta
 * texto branco nem preto; uma marca clara (amarelo, dourado) escurecida até o
 * 600 deixa de parecer a marca. Aqui testamos os dois sentidos e ficamos com o
 * passo aprovado mais próximo da luminosidade original — a marca é preservada
 * ao máximo dentro do que é legível.
 */
export function pickActionPair(
  scale: ColorScale,
  baseColor: string,
  darkText: string,
  minimum = 4.5,
): { bg: string; fg: string; step: ScaleStep } {
  const base = readColor(baseColor);
  const white = '#ffffff';

  type Candidate = { step: ScaleStep; bg: string; fg: string; distance: number };
  const candidates: Candidate[] = [];

  for (const step of STEPS) {
    const bg = scale[step];
    const distance = Math.abs(LIGHTNESS[step] - base.l);
    if (contrast(bg, white) >= minimum) candidates.push({ step, bg, fg: white, distance });
    else if (contrast(bg, darkText) >= minimum) candidates.push({ step, bg, fg: darkText, distance });
  }

  if (candidates.length === 0) {
    // Só acontece com escala degenerada; o validador reporta em seguida.
    return { bg: scale[800], fg: white, step: 800 };
  }

  candidates.sort((a, b) => a.distance - b.distance);
  return candidates[0];
}

/** Verdadeiro quando a cor é clara o bastante para pedir texto escuro por cima. */
export function isLight(color: string): boolean {
  const rgb = toRgb(parse(color)!);
  const luminance = 0.2126 * (rgb.r ?? 0) + 0.7152 * (rgb.g ?? 0) + 0.0722 * (rgb.b ?? 0);
  return luminance > 0.55;
}

export { STEPS, LIGHTNESS };
