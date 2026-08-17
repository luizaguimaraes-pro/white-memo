import { describe, it, expect } from 'vitest';
import { FALLBACK_CONFIG } from '@/lib/brand/fallback';
import { compileTheme } from '@/lib/brand/compile';
import { resolveVocabulary, DEFAULT_VOCABULARY } from '@/lib/brand/vocabulary';
import { SKINS } from '@/lib/brand/skins';
import { SECTIONS } from '@/components/home/registry';

describe('FALLBACK_CONFIG — o que roda numa instalação nova', () => {
  it('não carrega nome de cliente nenhum', () => {
    const serializado = JSON.stringify(FALLBACK_CONFIG).toLowerCase();
    for (const marca of ['fjm', 'mangabeira', 'unger', 'joão', 'joao mangabeira']) {
      expect(serializado).not.toContain(marca);
    }
  });

  it('declara instituição completa, com URL e locale', () => {
    const { institution } = FALLBACK_CONFIG;
    expect(institution.name).toBeTruthy();
    expect(institution.shortName).toBeTruthy();
    expect(institution.organization).toBeTruthy();
    expect(institution.tagline).toBeTruthy();
    expect(institution.description.length).toBeGreaterThan(30);
    expect(() => new URL(institution.url)).not.toThrow();
    expect(institution.locale).toBe('pt-BR');
  });

  it('aponta para uma skin que existe no catálogo', () => {
    expect(SKINS[FALLBACK_CONFIG.skin]).toBeDefined();
  });

  it('abre no claro — uma identidade aprovada no claro deve aparecer no claro', () => {
    expect(FALLBACK_CONFIG.appearance).toBe('light');
  });

  it('herda tipografia, forma e movimento da skin escolhida', () => {
    const skin = SKINS[FALLBACK_CONFIG.skin];
    expect(FALLBACK_CONFIG.form).toEqual(skin.form);
    expect(FALLBACK_CONFIG.motion).toBe(skin.motion);
    expect(FALLBACK_CONFIG.typography.display).toBe(skin.typography.display);
  });

  it('compila um tema aprovado — instalação nova não sobe com falha de contraste', () => {
    expect(compileTheme(FALLBACK_CONFIG).issues).toEqual([]);
  });

  it('não declara vocabulário: cai no padrão do produto', () => {
    expect(FALLBACK_CONFIG.vocabulary).toBeUndefined();
    expect(resolveVocabulary(FALLBACK_CONFIG.vocabulary)).toEqual(DEFAULT_VOCABULARY);
  });

  it('só declara seções de home que têm renderizador registrado', () => {
    for (const section of FALLBACK_CONFIG.home) {
      expect(SECTIONS[section.type], `seção ${section.type}`).toBeDefined();
    }
  });

  it('abre a home com hero, busca e destaque — nunca uma página vazia', () => {
    const tipos = FALLBACK_CONFIG.home.map((s) => s.type);
    expect(tipos[0]).toBe('hero');
    expect(tipos).toContain('search');
    expect(tipos).toContain('featured-collections');
    expect(tipos).toContain('recent-items');
  });

  it('navegação aponta para rota interna válida', () => {
    for (const item of FALLBACK_CONFIG.navigation) {
      expect(item.label).toBeTruthy();
      expect(item.href.startsWith('/')).toBe(true);
    }
  });

  it('desliga por padrão o que depende de contrato: cadastro público, IA e busca semântica', () => {
    expect(FALLBACK_CONFIG.features.publicRegistration).toBe(false);
    expect(FALLBACK_CONFIG.features.semanticSearch).toBe(false);
    expect(FALLBACK_CONFIG.ai.enabled).toBe(false);
  });

  it('mantém o assistente nomeado mesmo desligado — o nome é superfície de marca', () => {
    expect(FALLBACK_CONFIG.ai.assistantName).toBeTruthy();
    expect(FALLBACK_CONFIG.ai.greeting).toBeTruthy();
    expect(FALLBACK_CONFIG.ai.scope).toBeTruthy();
  });
});
