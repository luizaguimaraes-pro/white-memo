/**
 * Resolução do vocabulário da instituição.
 *
 * O contrato (`VocabularyConfig`) tem tudo opcional para que um cliente novo
 * não precise declarar cinco termos só para subir. Aqui o parcial vira
 * completo, e o resto do sistema só conhece o tipo resolvido — nenhuma tela
 * precisa escrever `?? 'Coleção'`.
 */
import type { Term, VocabularyConfig } from '@/lib/brand/contract';

export interface Vocabulary {
  group: Term;
  collection: Term;
  item: Term;
  person: Term;
  archive: Term;
}

/**
 * Padrão do produto.
 *
 * É o vocabulário de fundação e centro de memória, que é o comprador mais
 * comum. Arquivo público e museu sobrescrevem — ver `config/clients/`.
 */
export const DEFAULT_VOCABULARY: Vocabulary = {
  group: { one: 'Grupo', many: 'Grupos', gender: 'm' },
  collection: { one: 'Coleção', many: 'Coleções', gender: 'f' },
  item: { one: 'Item', many: 'Itens', gender: 'm' },
  person: { one: 'Personalidade', many: 'Personalidades', gender: 'f' },
  archive: { one: 'Acervo', many: 'Acervos', gender: 'm' },
};

export function resolveVocabulary(configured?: VocabularyConfig): Vocabulary {
  return {
    group: configured?.group ?? DEFAULT_VOCABULARY.group,
    collection: configured?.collection ?? DEFAULT_VOCABULARY.collection,
    item: configured?.item ?? DEFAULT_VOCABULARY.item,
    person: configured?.person ?? DEFAULT_VOCABULARY.person,
    archive: configured?.archive ?? DEFAULT_VOCABULARY.archive,
  };
}

/* ── Concordância ─────────────────────────────────────────────────────── */

/**
 * Fecha um particípio no gênero do termo.
 *
 *     agree(v.collection, 'salv')  → 'Coleção salva'
 *     agree(v.group, 'salv')       → 'Grupo salvo'
 *     agree(v.collection, 'excluíd') → 'Coleção excluída'
 *
 * Recebe o radical, e não a palavra pronta, porque o ponto é justamente não
 * existir uma forma fixa: a mesma mensagem tem de sair certa para "Fundo" e
 * para "Série".
 */
export function agree(term: Term, participleStem: string): string {
  return `${term.one} ${participleStem}${term.gender === 'f' ? 'a' : 'o'}`;
}

/** Artigo definido do termo: "a coleção", "o fundo". */
export function article(term: Term): 'a' | 'o' {
  return term.gender === 'f' ? 'a' : 'o';
}

/** "a coleção" / "o fundo" — para frases de confirmação. */
export function withArticle(term: Term, name?: string): string {
  const noun = `${article(term)} ${term.one.toLowerCase()}`;
  return name ? `${noun} "${name}"` : noun;
}

/** Rótulo de botão de criação: "Nova coleção", "Novo fundo". */
export function newLabel(term: Term): string {
  return `${term.gender === 'f' ? 'Nova' : 'Novo'} ${term.one.toLowerCase()}`;
}

/**
 * Estado vazio de listagem, concordado.
 *
 *     noneLabel(v.collection, 'cadastrad') → 'Nenhuma coleção cadastrada'
 *     noneLabel(v.group, 'cadastrad')      → 'Nenhum fundo cadastrado'
 */
export function noneLabel(term: Term, participleStem: string): string {
  const feminine = term.gender === 'f';
  const suffix = feminine ? 'a' : 'o';
  return `Nenhum${feminine ? 'a' : ''} ${term.one.toLowerCase()} ${participleStem}${suffix}`;
}

/** Contração de `de` + artigo: "do acervo", "da coleção digital". */
export function of(term: Term): string {
  return `d${article(term)} ${term.one.toLowerCase()}`;
}

/** "Itens do acervo", "Obras da coleção digital". */
export function itemsOfArchive(vocabulary: Vocabulary): string {
  return `${vocabulary.item.many} ${of(vocabulary.archive)}`;
}
