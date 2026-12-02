/**
 * Resolução do tenant — fonte de verdade da configuração White-Label.
 *
 * Substituiu `config/index.ts`: em vez de importar arquivos estáticos e
 * depender de `MEMORIA_CLIENT`, carrega a configuração do banco de dados
 * (`SystemSetting` → chave `tenant_config`). Se a chave não existir
 * (instalação recém-implantada), aplica o fallback embutido no código.
 *
 * Todas as funções são assíncronas (lêem do banco) e cacheadas por request
 * via `React.cache`, o que garante que um mesmo render tree não bata no
 * banco duas vezes pelo mesmo dado.
 *
 * Os Server Components que antes faziam:
 *
 *     import { config, theme } from '@config/index';
 *
 * Agora fazem:
 *
 *     import { getTenantConfig, getTenantTheme } from '@/lib/brand/tenant';
 *     const config = await getTenantConfig();
 *     const theme  = await getTenantTheme();
 */
import 'server-only';
import { cache } from 'react';
import { getSystemSetting } from '@/lib/system-settings';
import { compileTheme, type CompiledTheme } from './compile';
import { resolveVocabulary, type Vocabulary } from './vocabulary';
import { skinOf, type SkinPreset } from './skins';
import { FALLBACK_CONFIG } from './fallback';
import type { MemoriaConfig } from './contract';

/** Chave de persistência no `SystemSetting`. */
export const TENANT_CONFIG_KEY = 'tenant_config';

/**
 * Configuração do tenant resolvida.
 *
 * Primeira leitura do request vai ao banco; chamadas subsequentes no mesmo
 * render tree recebem o valor cacheado.
 */
export const getTenantConfig = cache(async (): Promise<MemoriaConfig> => {
  try {
    const saved = await getSystemSetting<MemoriaConfig>(TENANT_CONFIG_KEY);
    return saved ?? FALLBACK_CONFIG;
  } catch (err) {
    if (process.env.NEXT_PHASE === 'phase-production-build') {
      return FALLBACK_CONFIG;
    }
    throw err;
  }
});

/** Tema compilado (CSS custom properties, escalas de cor, hash). */
export const getTenantTheme = cache(async (): Promise<CompiledTheme> => {
  const config = await getTenantConfig();
  return compileTheme(config);
});

/** Vocabulário resolvido, com os padrões já aplicados. */
export const getTenantVocabulary = cache(async (): Promise<Vocabulary> => {
  const config = await getTenantConfig();
  return resolveVocabulary(config.vocabulary);
});

/** Skin do preset ativo. */
export const getTenantSkin = cache(async (): Promise<SkinPreset> => {
  const config = await getTenantConfig();
  return skinOf(config.skin);
});
