import { describe, it, expect, vi, beforeEach } from 'vitest';

const settings = vi.hoisted(() => ({ getSystemSetting: vi.fn() }));
vi.mock('@/lib/system-settings', () => settings);

import {
  TENANT_CONFIG_KEY,
  getTenantConfig,
  getTenantTheme,
  getTenantVocabulary,
  getTenantSkin,
} from '@/lib/brand/tenant';
import { FALLBACK_CONFIG } from '@/lib/brand/fallback';
import { DEFAULT_VOCABULARY } from '@/lib/brand/vocabulary';
import { SKINS } from '@/lib/brand/skins';
import { compileTheme } from '@/lib/brand/compile';
import type { MemoriaConfig } from '@/lib/brand/contract';

const GRAVADA: MemoriaConfig = {
  ...structuredClone(FALLBACK_CONFIG),
  institution: { ...FALLBACK_CONFIG.institution, name: 'Arquivo Público Estadual' },
  skin: 'arquivo-publico',
  appearance: 'dark',
  brand: { primary: '#8B0000', neutralTint: 'warm' },
  vocabulary: {
    group: { one: 'Fundo', many: 'Fundos', gender: 'm' },
    collection: { one: 'Série', many: 'Séries', gender: 'f' },
  },
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('getTenantConfig', () => {
  it('lê a configuração da chave tenant_config', async () => {
    settings.getSystemSetting.mockResolvedValue(GRAVADA);
    await getTenantConfig();
    expect(settings.getSystemSetting).toHaveBeenCalledWith(TENANT_CONFIG_KEY);
    expect(TENANT_CONFIG_KEY).toBe('tenant_config');
  });

  it('devolve o que está gravado no banco quando existe', async () => {
    settings.getSystemSetting.mockResolvedValue(GRAVADA);
    expect((await getTenantConfig()).institution.name).toBe('Arquivo Público Estadual');
  });

  it('cai no fallback embutido numa instalação recém-implantada', async () => {
    settings.getSystemSetting.mockResolvedValue(null);
    expect(await getTenantConfig()).toEqual(FALLBACK_CONFIG);
  });
});

describe('getTenantTheme', () => {
  it('compila o tema da configuração gravada', async () => {
    settings.getSystemSetting.mockResolvedValue(GRAVADA);
    const tema = await getTenantTheme();
    expect(tema.cssVars).toBe(compileTheme(GRAVADA).cssVars);
    expect(tema.hash).toBe(compileTheme(GRAVADA).hash);
  });

  it('devolve escalas e lista de falhas junto do CSS', async () => {
    settings.getSystemSetting.mockResolvedValue(null);
    const tema = await getTenantTheme();
    expect(tema.brandScale[600]).toMatch(/^#[0-9a-f]{6}$/i);
    expect(tema.neutralScale[950]).toMatch(/^#[0-9a-f]{6}$/i);
    expect(tema.issues).toEqual([]);
  });

  it('a impressão digital acompanha a troca de marca no banco', async () => {
    settings.getSystemSetting.mockResolvedValue(null);
    const antes = (await getTenantTheme()).hash;
    settings.getSystemSetting.mockResolvedValue(GRAVADA);
    const depois = (await getTenantTheme()).hash;
    expect(antes).not.toBe(depois);
  });
});

describe('getTenantVocabulary', () => {
  it('resolve o parcial do cliente contra o padrão do produto', async () => {
    settings.getSystemSetting.mockResolvedValue(GRAVADA);
    const vocabulario = await getTenantVocabulary();
    expect(vocabulario.group.one).toBe('Fundo');
    expect(vocabulario.collection.one).toBe('Série');
    expect(vocabulario.item).toEqual(DEFAULT_VOCABULARY.item);
  });

  it('devolve o padrão quando o cliente não declarou nada', async () => {
    settings.getSystemSetting.mockResolvedValue(null);
    expect(await getTenantVocabulary()).toEqual(DEFAULT_VOCABULARY);
  });
});

describe('getTenantSkin', () => {
  it('devolve o preset da skin gravada', async () => {
    settings.getSystemSetting.mockResolvedValue(GRAVADA);
    expect(await getTenantSkin()).toBe(SKINS['arquivo-publico']);
  });

  it('devolve o preset da skin do fallback quando não há nada gravado', async () => {
    settings.getSystemSetting.mockResolvedValue(null);
    expect(await getTenantSkin()).toBe(SKINS[FALLBACK_CONFIG.skin]);
  });
});
