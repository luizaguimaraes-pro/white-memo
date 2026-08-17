import { describe, it, expect } from 'vitest';
import {
  readColor,
  generateScale,
  generateNeutralScale,
  contrast,
  readableOn,
  stepWithContrast,
  pickActionPair,
  isLight,
  STEPS,
  LIGHTNESS,
  type ColorScale,
} from '@/lib/brand/oklch';

const HEX = /^#[0-9a-f]{6}$/i;

/** Marcas reais de instituição — o intervalo que o produto precisa sustentar. */
const MARCAS = {
  azul: '#2563EB',
  vermelhoInstitucional: '#8B0000',
  verdeEscuro: '#0B3D2E',
  amareloClaro: '#FFD400',
  cinzaQuaseNeutro: '#6B7280',
  pretoTotal: '#000000',
  brancoTotal: '#FFFFFF',
};

describe('readColor', () => {
  it('lê hexadecimal, rgb e nome CSS', () => {
    expect(readColor('#2563EB').h).toBeGreaterThan(0);
    expect(readColor('rgb(37, 99, 235)').l).toBeCloseTo(readColor('#2563EB').l, 5);
    expect(readColor('red').l).toBeGreaterThan(0);
  });

  it('devolve luminosidade normalizada entre 0 e 1', () => {
    expect(readColor('#000000').l).toBeCloseTo(0, 3);
    expect(readColor('#FFFFFF').l).toBeCloseTo(1, 3);
  });

  it('lança com mensagem útil quando a cor de marca é inválida', () => {
    expect(() => readColor('não-é-cor')).toThrow(/Cor de marca inválida/);
    expect(() => readColor('')).toThrow(/Cor de marca inválida/);
  });

  it('trata acromático sem matiz como matiz 0, em vez de NaN', () => {
    const cinza = readColor('#808080');
    expect(Number.isNaN(cinza.h)).toBe(false);
    expect(Number.isNaN(cinza.c)).toBe(false);
  });
});

describe('generateScale', () => {
  it('produz os onze passos em hexadecimal válido', () => {
    const scale = generateScale(MARCAS.azul);
    expect(Object.keys(scale).map(Number).sort((a, b) => a - b)).toEqual([...STEPS].sort((a, b) => a - b));
    for (const step of STEPS) expect(scale[step]).toMatch(HEX);
  });

  it('escurece monotonicamente do 50 ao 950', () => {
    for (const marca of Object.values(MARCAS)) {
      const scale = generateScale(marca);
      const luminosidades = STEPS.map((step) => readColor(scale[step]).l);
      for (let index = 1; index < luminosidades.length; index++) {
        expect(luminosidades[index]).toBeLessThan(luminosidades[index - 1]);
      }
    }
  });

  it('preserva o matiz da marca ao longo da escala', () => {
    const base = readColor(MARCAS.azul);
    const scale = generateScale(MARCAS.azul);
    // As pontas quase acromáticas podem derivar; o miolo tem de manter a marca.
    for (const step of [300, 500, 600, 700] as const) {
      expect(Math.abs(readColor(scale[step]).h - base.h)).toBeLessThan(6);
    }
  });

  it('concentra o croma no passo 600 e reduz nas pontas', () => {
    const scale = generateScale(MARCAS.azul);
    const c600 = readColor(scale[600]).c;
    expect(c600).toBeGreaterThan(readColor(scale[50]).c);
    expect(c600).toBeGreaterThan(readColor(scale[950]).c);
  });

  it('é determinística — a mesma marca gera exatamente a mesma escala', () => {
    expect(generateScale(MARCAS.verdeEscuro)).toEqual(generateScale(MARCAS.verdeEscuro));
  });

  it('não depende da notação de entrada', () => {
    expect(generateScale('#2563EB')).toEqual(generateScale('rgb(37, 99, 235)'));
  });

  it('sobrevive a preto e branco puros (croma zero)', () => {
    for (const marca of [MARCAS.pretoTotal, MARCAS.brancoTotal]) {
      const scale = generateScale(marca);
      for (const step of STEPS) expect(scale[step]).toMatch(HEX);
    }
  });
});

describe('generateNeutralScale', () => {
  it('abre acima do branco da escala de marca para servir de superfície base', () => {
    const neutro = generateNeutralScale(MARCAS.azul, 'brand');
    expect(readColor(neutro[50]).l).toBeGreaterThan(LIGHTNESS[50]);
  });

  it('em "pure" produz cinza sem croma', () => {
    const neutro = generateNeutralScale(MARCAS.azul, 'pure');
    for (const step of STEPS) expect(readColor(neutro[step]).c).toBeLessThan(0.005);
  });

  it('em "brand" carrega uma pitada do matiz da marca', () => {
    const base = readColor(MARCAS.azul);
    const neutro = generateNeutralScale(MARCAS.azul, 'brand');
    expect(Math.abs(readColor(neutro[700]).h - base.h)).toBeLessThan(15);
  });

  it('separa quente de frio pelo matiz, não pela luminosidade', () => {
    const quente = generateNeutralScale(MARCAS.azul, 'warm');
    const frio = generateNeutralScale(MARCAS.azul, 'cool');
    expect(readColor(quente[700]).h).not.toBeCloseTo(readColor(frio[700]).h, 0);
    expect(readColor(quente[700]).l).toBeCloseTo(readColor(frio[700]).l, 2);
  });

  it('usa "brand" como padrão', () => {
    expect(generateNeutralScale(MARCAS.azul)).toEqual(generateNeutralScale(MARCAS.azul, 'brand'));
  });

  it('mantém a monotonia de luminosidade', () => {
    for (const tint of ['pure', 'warm', 'cool', 'brand'] as const) {
      const scale = generateNeutralScale(MARCAS.vermelhoInstitucional, tint);
      const luminosidades = STEPS.map((step) => readColor(scale[step]).l);
      for (let index = 1; index < luminosidades.length; index++) {
        expect(luminosidades[index]).toBeLessThan(luminosidades[index - 1]);
      }
    }
  });
});

describe('contrast', () => {
  it('devolve 21 para preto sobre branco e 1 para a cor contra ela mesma', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 1);
    expect(contrast('#2563EB', '#2563EB')).toBeCloseTo(1, 5);
  });

  it('é simétrica', () => {
    expect(contrast('#123456', '#fedcba')).toBeCloseTo(contrast('#fedcba', '#123456'), 6);
  });
});

describe('readableOn', () => {
  it('devolve a primeira candidata que atinge o mínimo, na ordem informada', () => {
    expect(readableOn('#ffffff', ['#666666', '#000000'], 4.5)).toBe('#666666');
    expect(readableOn('#ffffff', ['#eeeeee', '#000000'], 4.5)).toBe('#000000');
  });

  it('quando nenhuma atinge, devolve a de maior contraste em vez de falhar', () => {
    const escolhida = readableOn('#ffffff', ['#fefefe', '#dddddd', '#eeeeee'], 4.5);
    expect(escolhida).toBe('#dddddd');
  });
});

describe('stepWithContrast', () => {
  const brand = generateScale(MARCAS.azul);

  it('escolhendo do claro para o escuro, devolve o primeiro passo aprovado', () => {
    const escolhido = stepWithContrast(brand, '#ffffff', 4.5, 'darker');
    expect(contrast('#ffffff', escolhido)).toBeGreaterThanOrEqual(4.5);
  });

  it('escolhendo do escuro para o claro, devolve o primeiro passo aprovado', () => {
    const escolhido = stepWithContrast(brand, '#000000', 4.5, 'lighter');
    expect(contrast('#000000', escolhido)).toBeGreaterThanOrEqual(4.5);
  });

  it('usa "darker" como padrão', () => {
    expect(stepWithContrast(brand, '#ffffff', 4.5)).toBe(stepWithContrast(brand, '#ffffff', 4.5, 'darker'));
  });

  it('devolve a ponta da escala quando nenhum passo atende ao mínimo', () => {
    expect(stepWithContrast(brand, '#ffffff', 99, 'darker')).toBe(brand[950]);
    expect(stepWithContrast(brand, '#000000', 99, 'lighter')).toBe(brand[50]);
  });

  it('exigência maior devolve passo igual ou mais escuro', () => {
    const aa = readColor(stepWithContrast(brand, '#ffffff', 4.5, 'darker')).l;
    const aaa = readColor(stepWithContrast(brand, '#ffffff', 7, 'darker')).l;
    expect(aaa).toBeLessThanOrEqual(aa);
  });
});

describe('pickActionPair', () => {
  const escuro = generateNeutralScale(MARCAS.azul, 'brand')[950];

  it('devolve par legível para toda marca do repertório institucional', () => {
    for (const [nome, marca] of Object.entries(MARCAS)) {
      const scale = generateScale(marca);
      const par = pickActionPair(scale, marca, escuro, 4.5);
      expect(contrast(par.bg, par.fg), `marca ${nome}`).toBeGreaterThanOrEqual(4.5);
      expect(STEPS).toContain(par.step);
      expect(par.bg).toBe(scale[par.step]);
    }
  });

  it('prefere o passo mais próximo da luminosidade original — a marca é preservada', () => {
    const scale = generateScale(MARCAS.amareloClaro);
    const base = readColor(MARCAS.amareloClaro);
    const par = pickActionPair(scale, MARCAS.amareloClaro, escuro, 4.5);

    const aprovados = STEPS.filter(
      (step) => contrast(scale[step], '#ffffff') >= 4.5 || contrast(scale[step], escuro) >= 4.5,
    );
    const menorDistancia = Math.min(...aprovados.map((step) => Math.abs(LIGHTNESS[step] - base.l)));
    expect(Math.abs(LIGHTNESS[par.step] - base.l)).toBeCloseTo(menorDistancia, 6);
  });

  it('uma marca clara recebe texto escuro; uma marca escura, texto branco', () => {
    const claro = pickActionPair(generateScale(MARCAS.amareloClaro), MARCAS.amareloClaro, escuro, 4.5);
    const profundo = pickActionPair(generateScale(MARCAS.verdeEscuro), MARCAS.verdeEscuro, escuro, 4.5);
    expect(claro.fg).toBe(escuro);
    expect(profundo.fg).toBe('#ffffff');
  });

  it('em escala degenerada cai no 800 com texto branco, sem lançar', () => {
    const degenerada = Object.fromEntries(STEPS.map((step) => [step, '#808080'])) as ColorScale;
    const par = pickActionPair(degenerada, '#808080', escuro, 21);
    expect(par).toEqual({ bg: '#808080', fg: '#ffffff', step: 800 });
  });

  it('usa 4.5 como mínimo padrão', () => {
    const scale = generateScale(MARCAS.azul);
    expect(pickActionPair(scale, MARCAS.azul, escuro)).toEqual(
      pickActionPair(scale, MARCAS.azul, escuro, 4.5),
    );
  });
});

describe('isLight', () => {
  it('separa claro de escuro pelo limiar de luminância', () => {
    expect(isLight('#ffffff')).toBe(true);
    expect(isLight('#FFD400')).toBe(true);
    expect(isLight('#000000')).toBe(false);
    expect(isLight('#0B3D2E')).toBe(false);
  });
});
