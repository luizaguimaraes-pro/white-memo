import { describe, it, expect } from 'vitest';
import {
  DEFAULT_VOCABULARY,
  resolveVocabulary,
  agree,
  article,
  withArticle,
  newLabel,
  noneLabel,
  of,
  itemsOfArchive,
  type Vocabulary,
} from '@/lib/brand/vocabulary';
import type { Term } from '@/lib/brand/contract';

const FUNDO: Term = { one: 'Fundo', many: 'Fundos', gender: 'm' };
const SERIE: Term = { one: 'Série', many: 'Séries', gender: 'f' };
const OBRA: Term = { one: 'Obra', many: 'Obras', gender: 'f' };

describe('DEFAULT_VOCABULARY', () => {
  it('cobre os cinco termos da taxonomia', () => {
    expect(Object.keys(DEFAULT_VOCABULARY).sort()).toEqual(
      ['archive', 'collection', 'group', 'item', 'person'].sort(),
    );
  });

  it('declara singular, plural e gênero em todos', () => {
    for (const [nome, term] of Object.entries(DEFAULT_VOCABULARY)) {
      expect(term.one, nome).toBeTruthy();
      expect(term.many, nome).toBeTruthy();
      expect(['f', 'm'], nome).toContain(term.gender);
    }
  });

  it('não deriva o plural mecanicamente — "Item" vira "Itens"', () => {
    expect(DEFAULT_VOCABULARY.item.many).toBe('Itens');
    expect(DEFAULT_VOCABULARY.collection.many).toBe('Coleções');
  });
});

describe('resolveVocabulary', () => {
  it('sem configuração, devolve o padrão do produto', () => {
    expect(resolveVocabulary()).toEqual(DEFAULT_VOCABULARY);
    expect(resolveVocabulary(undefined)).toEqual(DEFAULT_VOCABULARY);
    expect(resolveVocabulary({})).toEqual(DEFAULT_VOCABULARY);
  });

  it('sobrescreve só o que o cliente declarou', () => {
    const vocabulario = resolveVocabulary({ group: FUNDO, collection: SERIE });
    expect(vocabulario.group).toEqual(FUNDO);
    expect(vocabulario.collection).toEqual(SERIE);
    expect(vocabulario.item).toEqual(DEFAULT_VOCABULARY.item);
    expect(vocabulario.person).toEqual(DEFAULT_VOCABULARY.person);
    expect(vocabulario.archive).toEqual(DEFAULT_VOCABULARY.archive);
  });

  it('devolve todos os cinco termos preenchidos — nenhuma tela precisa de "?? padrão"', () => {
    const vocabulario = resolveVocabulary({ item: OBRA });
    for (const term of Object.values(vocabulario)) {
      expect(term.one).toBeTruthy();
      expect(term.many).toBeTruthy();
    }
  });

  it('não vaza referência do padrão para quem sobrescreve', () => {
    const vocabulario = resolveVocabulary({ group: { ...FUNDO } });
    expect(vocabulario.group).not.toBe(DEFAULT_VOCABULARY.group);
  });
});

describe('agree — concordância de particípio', () => {
  it('fecha no feminino e no masculino', () => {
    expect(agree(DEFAULT_VOCABULARY.collection, 'salv')).toBe('Coleção salva');
    expect(agree(DEFAULT_VOCABULARY.group, 'salv')).toBe('Grupo salvo');
  });

  it('é o que salva o cliente que renomeia Coleção para Fundo', () => {
    // Sem gênero no termo, a confirmação sairia "Fundo salva".
    expect(agree(FUNDO, 'salv')).toBe('Fundo salvo');
    expect(agree(SERIE, 'salv')).toBe('Série salva');
  });

  it('funciona com radical acentuado', () => {
    expect(agree(DEFAULT_VOCABULARY.collection, 'excluíd')).toBe('Coleção excluída');
    expect(agree(FUNDO, 'excluíd')).toBe('Fundo excluído');
  });
});

describe('article e withArticle', () => {
  it('escolhe o artigo pelo gênero', () => {
    expect(article(DEFAULT_VOCABULARY.collection)).toBe('a');
    expect(article(FUNDO)).toBe('o');
  });

  it('monta a frase em caixa baixa', () => {
    expect(withArticle(DEFAULT_VOCABULARY.collection)).toBe('a coleção');
    expect(withArticle(FUNDO)).toBe('o fundo');
  });

  it('acrescenta o nome entre aspas quando informado', () => {
    expect(withArticle(FUNDO, 'Gabinete Civil')).toBe('o fundo "Gabinete Civil"');
  });

  it('nome vazio é tratado como ausente', () => {
    expect(withArticle(FUNDO, '')).toBe('o fundo');
  });
});

describe('newLabel', () => {
  it('concorda o adjetivo com o gênero do termo', () => {
    expect(newLabel(DEFAULT_VOCABULARY.collection)).toBe('Nova coleção');
    expect(newLabel(DEFAULT_VOCABULARY.group)).toBe('Novo grupo');
    expect(newLabel(SERIE)).toBe('Nova série');
    expect(newLabel(FUNDO)).toBe('Novo fundo');
  });
});

describe('noneLabel', () => {
  it('concorda pronome e particípio', () => {
    expect(noneLabel(DEFAULT_VOCABULARY.collection, 'cadastrad')).toBe('Nenhuma coleção cadastrada');
    expect(noneLabel(FUNDO, 'cadastrad')).toBe('Nenhum fundo cadastrado');
  });

  it('serve a qualquer particípio do fluxo de curadoria', () => {
    expect(noneLabel(DEFAULT_VOCABULARY.item, 'publicad')).toBe('Nenhum item publicado');
    expect(noneLabel(OBRA, 'encontrad')).toBe('Nenhuma obra encontrada');
  });
});

describe('of e itemsOfArchive — contração de "de" com o artigo', () => {
  it('contrai conforme o gênero', () => {
    expect(of(DEFAULT_VOCABULARY.archive)).toBe('do acervo');
    expect(of(DEFAULT_VOCABULARY.collection)).toBe('da coleção');
  });

  it('é a razão de o acervo ser Term e não texto solto', () => {
    const digital: Term = { one: 'Coleção digital', many: 'Coleções digitais', gender: 'f' };
    expect(of(digital)).toBe('da coleção digital');
  });

  it('monta o título da listagem com o plural certo', () => {
    expect(itemsOfArchive(DEFAULT_VOCABULARY)).toBe('Itens do acervo');
  });

  it('acompanha um vocabulário inteiramente reescrito', () => {
    const museu: Vocabulary = resolveVocabulary({
      item: OBRA,
      archive: { one: 'Coleção digital', many: 'Coleções digitais', gender: 'f' },
    });
    expect(itemsOfArchive(museu)).toBe('Obras da coleção digital');
  });
});
