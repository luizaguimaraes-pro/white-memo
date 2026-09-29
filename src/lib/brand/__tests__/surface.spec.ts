import { describe, it, expect } from 'vitest';
import {
  relativeLuminance,
  contrastRatio,
  isDarkBackground,
  effectiveBackgroundColor,
  resolveSurface,
  contrastWarning,
} from '../surface';
import type { SurfaceBackground, SurfaceText } from '../contract';

describe('surface — contraste e superfície', () => {
  describe('relativeLuminance e isDarkBackground', () => {
    it('calcula luminância do vinho (#8B1E24) como fundo escuro (< 0.5)', () => {
      const lum = relativeLuminance('#8B1E24');
      expect(lum).toBeLessThan(0.5);
      expect(isDarkBackground('#8B1E24')).toBe(true);
    });

    it('calcula luminância do creme (#F0E0B0) como fundo claro (>= 0.5)', () => {
      const lum = relativeLuminance('#F0E0B0');
      expect(lum).toBeGreaterThan(0.5);
      expect(isDarkBackground('#F0E0B0')).toBe(false);
    });

    it('trata hex inválido de forma segura sem lançar exceção', () => {
      expect(() => relativeLuminance('invalido')).not.toThrow();
      expect(relativeLuminance('invalido')).toBeGreaterThanOrEqual(0);
      expect(() => isDarkBackground('###')).not.toThrow();
    });
  });

  describe('contrastRatio', () => {
    it('devolve razão máxima de contraste para preto e branco (~21)', () => {
      const ratio = contrastRatio('#000000', '#ffffff');
      expect(ratio).toBeGreaterThan(20);
    });

    it('devolve 1 para cores idênticas', () => {
      const ratio = contrastRatio('#8B1E24', '#8B1E24');
      expect(ratio).toBeCloseTo(1, 1);
    });

    it('não lança com cores inválidas', () => {
      expect(() => contrastRatio('xyz', 'abc')).not.toThrow();
      expect(contrastRatio('xyz', 'abc')).toBeGreaterThanOrEqual(1);
    });
  });

  describe('effectiveBackgroundColor', () => {
    it('retorna null para estilo auto, ausente ou imagem', () => {
      expect(effectiveBackgroundColor(undefined, '#ffffff')).toBeNull();
      expect(effectiveBackgroundColor({ style: 'auto' }, '#ffffff')).toBeNull();
      expect(effectiveBackgroundColor({ style: 'image' }, '#ffffff')).toBeNull();
    });

    it('retorna a cor normalizada para estilo solid', () => {
      expect(effectiveBackgroundColor({ style: 'solid', color: '#8b1e24' }, '#ffffff')).toBe('#8B1E24');
    });

    it('calcula a cor média para degradê com paradas opostas', () => {
      const mid = effectiveBackgroundColor(
        { style: 'gradient', color: '#8B1E24', colorTo: '#F0E0B0' },
        '#ffffff',
      );
      expect(mid).toBeTruthy();
      expect(mid).toMatch(/^#[0-9A-Fa-f]{6}$/);
    });
  });

  describe('resolveSurface', () => {
    it('caso "nada configurado" devolve background: null e onDark: false', () => {
      const res = resolveSurface(undefined, undefined);
      expect(res.background).toBeNull();
      expect(res.onDark).toBe(false);
      expect(res.ink).toBe('#111827');
      expect(res.inkMuted).toContain('color-mix');
      expect(res.line).toContain('color-mix');
    });

    it('fundo vinho (#8B1E24) com textMode: auto resulta em onDark: true e tinta clara', () => {
      const bg: SurfaceBackground = { style: 'solid', color: '#8B1E24' };
      const text: SurfaceText = { textMode: 'auto' };
      const res = resolveSurface(bg, text);

      expect(res.background).toBe('#8B1E24');
      expect(res.onDark).toBe(true);
      expect(res.ink).toBe('#ffffff');
    });

    it('fundo creme (#F0E0B0) com textMode: auto resulta em onDark: false e tinta escura', () => {
      const bg: SurfaceBackground = { style: 'solid', color: '#F0E0B0' };
      const text: SurfaceText = { textMode: 'auto' };
      const res = resolveSurface(bg, text);

      expect(res.background).toBe('#F0E0B0');
      expect(res.onDark).toBe(false);
      expect(res.ink).toBe('#111827');
    });

    it('textMode: light força texto claro e onDark: true mesmo em fundo claro', () => {
      const bg: SurfaceBackground = { style: 'solid', color: '#F0E0B0' };
      const text: SurfaceText = { textMode: 'light' };
      const res = resolveSurface(bg, text);

      expect(res.onDark).toBe(true);
      expect(res.ink).toBe('#ffffff');
    });

    it('textMode: dark força texto escuro e onDark: false mesmo em fundo vinho', () => {
      const bg: SurfaceBackground = { style: 'solid', color: '#8B1E24' };
      const text: SurfaceText = { textMode: 'dark' };
      const res = resolveSurface(bg, text);

      expect(res.onDark).toBe(false);
      expect(res.ink).toBe('#111827');
    });

    it('textMode: custom aplica cor livre do curador', () => {
      const bg: SurfaceBackground = { style: 'solid', color: '#101010' };
      const text: SurfaceText = { textMode: 'custom', textColor: '#FFCC00' };
      const res = resolveSurface(bg, text);

      expect(res.ink).toBe('#FFCC00');
      // #FFCC00 é amarelo claro, portanto onDark = true
      expect(res.onDark).toBe(true);
    });

    it('com imagem (style: image ou opts.hasImage) background é null e onDark é true', () => {
      const resWithOpt = resolveSurface(
        { style: 'solid', color: '#ffffff' },
        undefined,
        { hasImage: true },
      );
      expect(resWithOpt.background).toBeNull();
      expect(resWithOpt.onDark).toBe(true);

      const resWithStyle = resolveSurface({ style: 'image' }, undefined);
      expect(resWithStyle.background).toBeNull();
      expect(resWithStyle.onDark).toBe(true);
    });

    it('gera degradê com direção correta', () => {
      const bg: SurfaceBackground = {
        style: 'gradient',
        color: '#101010',
        colorTo: '#202020',
        direction: 'to-r',
      };
      const res = resolveSurface(bg, undefined);
      expect(res.background).toBe('linear-gradient(to right, #101010, #202020)');
    });
  });

  describe('contrastWarning', () => {
    it('retorna null quando nada ou auto está configurado', () => {
      expect(contrastWarning(undefined, undefined)).toBeNull();
      expect(contrastWarning({ style: 'auto' }, undefined)).toBeNull();
    });

    it('retorna aviso quando curador força textMode: dark sobre fundo escuro', () => {
      const bg: SurfaceBackground = { style: 'solid', color: '#8B1E24' };
      const text: SurfaceText = { textMode: 'dark' };
      const warning = contrastWarning(bg, text);

      expect(warning).not.toBeNull();
      expect(warning?.ratio).toBeLessThan(4.5);
      expect(warning?.message).toContain('WCAG AA');
    });

    it('retorna null quando o contraste é aprovado', () => {
      const bg: SurfaceBackground = { style: 'solid', color: '#8B1E24' };
      const text: SurfaceText = { textMode: 'light' };
      const warning = contrastWarning(bg, text);

      expect(warning).toBeNull();
    });
  });
});
