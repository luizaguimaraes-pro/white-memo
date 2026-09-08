import {
  type Term,
  type VocabularyConfig,
  GRAMMATICAL_GENDER,
} from '@/lib/brand/contract';

export interface Vocabulary {
  group: Term;
  collection: Term;
  item: Term;
  person: Term;
  archive: Term;
}

/** Vocabulário padrão do sistema para centros de memória e fundações. */
export const DEFAULT_VOCABULARY: Vocabulary = {
  group: { one: 'Grupo', many: 'Grupos', gender: GRAMMATICAL_GENDER.MASCULINE },
  collection: { one: 'Coleção', many: 'Coleções', gender: GRAMMATICAL_GENDER.FEMININE },
  item: { one: 'Item', many: 'Itens', gender: GRAMMATICAL_GENDER.MASCULINE },
  person: { one: 'Personalidade', many: 'Personalidades', gender: GRAMMATICAL_GENDER.FEMININE },
  archive: { one: 'Acervo', many: 'Acervos', gender: GRAMMATICAL_GENDER.MASCULINE },
};

/** Mescla o vocabulário configurado pelo cliente com o padrão do sistema. */
export function resolveVocabulary(configured?: VocabularyConfig): Vocabulary {
  return {
    group: configured?.group ?? DEFAULT_VOCABULARY.group,
    collection: configured?.collection ?? DEFAULT_VOCABULARY.collection,
    item: configured?.item ?? DEFAULT_VOCABULARY.item,
    person: configured?.person ?? DEFAULT_VOCABULARY.person,
    archive: configured?.archive ?? DEFAULT_VOCABULARY.archive,
  };
}

/** Concorda o particípio de acordo com o gênero gramatical do termo. */
export function agree(term: Term, participleStem: string): string {
  return `${term.one} ${participleStem}${term.gender === GRAMMATICAL_GENDER.FEMININE ? 'a' : 'o'}`;
}

/** Retorna o artigo definido singular ("a" ou "o") do termo. */
export function article(term: Term): 'a' | 'o' {
  return term.gender === GRAMMATICAL_GENDER.FEMININE ? 'a' : 'o';
}

/** Retorna a expressão com artigo ("a coleção" / "o fundo"), opcionalmente com o nome entre aspas. */
export function withArticle(term: Term, name?: string): string {
  const noun = `${article(term)} ${term.one.toLowerCase()}`;
  return name ? `${noun} "${name}"` : noun;
}

/** Rótulo para botões de criação ("Nova coleção" / "Novo grupo"). */
export function newLabel(term: Term): string {
  return `${term.gender === GRAMMATICAL_GENDER.FEMININE ? 'Nova' : 'Novo'} ${term.one.toLowerCase()}`;
}

/** Rótulo para estados vazios com concordância gramatical ("Nenhum item cadastrado"). */
export function noneLabel(term: Term, participleStem: string): string {
  const feminine = term.gender === GRAMMATICAL_GENDER.FEMININE;
  const suffix = feminine ? 'a' : 'o';
  return `Nenhum${feminine ? 'a' : ''} ${term.one.toLowerCase()} ${participleStem}${suffix}`;
}

/** Contração prepositiva de + artigo ("do acervo" / "da coleção"). */
export function of(term: Term): string {
  return `d${article(term)} ${term.one.toLowerCase()}`;
}

/** Rótulo composto de acervo ("Itens do acervo"). */
export function itemsOfArchive(vocabulary: Vocabulary): string {
  return `${vocabulary.item.many} ${of(vocabulary.archive)}`;
}
