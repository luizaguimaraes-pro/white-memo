import type { HomeSection, HomeSectionBody } from '@/lib/brand/contract';
import type { HomeRepository } from '@/lib/home/repository';

/** Nome de cada tipo de seção declarável na configuração. */
export type SectionType = HomeSectionBody['type'];

/** A seção correspondente a um tipo, já com os campos comuns (id, tone, align). */
export type SectionOf<T extends SectionType> = Extract<HomeSection, { type: T }>;

/**
 * Contexto entregue a toda seção.
 *
 * É o mínimo — nenhuma seção recebe a configuração inteira. Uma faixa de vídeos
 * não deve conseguir ler a chave de e-mail do cliente para decidir o que
 * renderizar; quando consegue, é questão de tempo até alguém usar.
 */
export interface SectionContext {
  /** Primeira seção da página: muda o respiro superior e o foco automático. */
  first: boolean;
  /** Acesso ao acervo pela porta, nunca pelo Prisma. */
  repo: HomeRepository;
  /** Indica se a página está sendo exibida em modo de rascunho / pré-visualização. */
  isDraft?: boolean;
  /** Mapa pré-resolvido de links canônicos `/item/<slug>` para vídeos da seção. */
  videoHrefs?: Record<string, string>;
}

/**
 * Contrato único de renderização. Toda seção é substituível por outra sem que
 * o despachante saiba a diferença — inclusive as assíncronas, que consultam o
 * acervo antes de renderizar.
 */
export type SectionComponent<T extends SectionType> = (props: {
  section: SectionOf<T>;
  ctx: SectionContext;
}) => React.ReactNode | Promise<React.ReactNode>;

/**
 * Registro de seções: tipo declarado na configuração → componente.
 *
 * Parcial de propósito. Um tipo previsto no contrato mas ainda sem renderizador
 * (hoje, `timeline`) simplesmente não aparece na página, em vez de derrubá-la.
 * Acrescentar seção é acrescentar arquivo e uma linha aqui — nenhum `switch`
 * cresce, nenhuma página é editada.
 */
export type SectionRegistry = { [T in SectionType]?: SectionComponent<T> };
