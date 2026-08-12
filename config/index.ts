/**
 * Registro de clientes e resolução da configuração ativa.
 *
 * Cada instalação atende um cliente. Trocar de cliente é trocar a variável
 * MEMORIA_CLIENT — não é fork, não é branch, não é rebuild do design system.
 *
 *   MEMORIA_CLIENT=fundacao-demo  npm run dev
 *   MEMORIA_CLIENT=arquivo-demo   npm run dev
 *
 * Os dois clientes registrados aqui são fictícios e servem de demonstração.
 * Para implantar de verdade, adicione o arquivo do cliente e registre-o abaixo.
 */
import type { MemoriaConfig } from '@/lib/brand/contract';
import { compileTheme, type CompiledTheme } from '@/lib/brand/compile';
import { skinOf, type SkinPreset } from '@/lib/brand/skins';
import { resolveVocabulary, type Vocabulary } from '@/lib/brand/vocabulary';
import { fundacaoDemo } from './clients/fundacao-demo';
import { arquivoDemo } from './clients/arquivo-demo';
import { template } from './clients/template';

export const CLIENTS: Record<string, MemoriaConfig> = {
  'fundacao-demo': fundacaoDemo,
  'arquivo-demo': arquivoDemo,
  /**
   * Ponto de partida de uma implantação nova: `config/clients/template.ts`.
   * Fica registrado para poder rodar (`MEMORIA_CLIENT=template npm run dev`) e
   * ser conferido antes de virar cliente. Copie o arquivo — não edite o
   * original, ele é a referência.
   */
  template,
};

export const DEFAULT_CLIENT = 'fundacao-demo';

function resolveClient(): { key: string; config: MemoriaConfig } {
  const key = process.env.MEMORIA_CLIENT?.trim() || DEFAULT_CLIENT;
  const config = CLIENTS[key];
  if (!config) {
    const known = Object.keys(CLIENTS).join(', ');
    throw new Error(
      `MEMORIA_CLIENT="${key}" não corresponde a nenhum cliente registrado. Disponíveis: ${known}.`,
    );
  }
  return { key, config };
}

const resolved = resolveClient();

export const CLIENT_KEY = resolved.key;
export const config: MemoriaConfig = resolved.config;
export const skin: SkinPreset = skinOf(config.skin);

/**
 * Vocabulário resolvido, com os padrões já aplicados.
 *
 * Resolve-se aqui e não em cada tela para que nenhum componente precise
 * conhecer `VocabularyConfig`, que é parcial. Quem consome vê tudo preenchido.
 *
 * Isto é módulo de servidor: lê `MEMORIA_CLIENT` do ambiente. Componente
 * cliente recebe o vocabulário por prop — importar daqui pegaria o cliente
 * padrão em toda instalação, e o erro seria silencioso.
 */
export const vocabulary: Vocabulary = resolveVocabulary(config.vocabulary);

/**
 * Tema compilado uma única vez por processo. Em produção o valor é constante;
 * em desenvolvimento o hot reload recompila junto com o arquivo do cliente.
 */
export const theme: CompiledTheme = compileTheme(config);

// Falha ruidosa em desenvolvimento: um tema que reprova em WCAG AA não deve
// chegar ao cliente sem alguém ter visto o problema.
if (theme.issues.length > 0 && process.env.NODE_ENV !== 'production') {
  const report = theme.issues
    .map((i) => `  • ${i.pair}: ${i.ratio}:1 (mínimo ${i.required}:1) — ${i.hint}`)
    .join('\n');
  console.warn(`\n⚠️  Tema "${CLIENT_KEY}" reprovou em contraste WCAG AA:\n${report}\n`);
}
