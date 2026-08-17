// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  readDraft,
  writeDraft,
  clearDraft,
  markDraftPending,
  revertDraftPending,
} from '@/lib/admin/draft-store';

const DIA = 24 * 60 * 60 * 1000;

const valores = (patch: Record<string, string[]> = {}) => ({ title: ['Ata da sessão'], ...patch });

/**
 * O relógio é adiantado por `Date.now`, e não por temporizador falso: o
 * fake-indexeddb agenda o próprio trabalho em temporizadores, e congelá-los
 * trava toda transação.
 */
function agora(instante: number) {
  return vi.spyOn(Date, 'now').mockReturnValue(instante);
}

beforeEach(async () => {
  vi.restoreAllMocks();
  await clearDraft('colecao:nova');
  await clearDraft('item:i1');
});

afterEach(() => vi.restoreAllMocks());

describe('writeDraft e readDraft', () => {
  it('grava e relê o rascunho da chave', async () => {
    await writeDraft({ key: 'colecao:nova', values: valores(), files: {} });

    const rascunho = await readDraft('colecao:nova');
    expect(rascunho).toMatchObject({ key: 'colecao:nova', values: valores(), pending: false });
    expect(typeof rascunho!.savedAt).toBe('number');
  });

  it('chave sem rascunho devolve null', async () => {
    await expect(readDraft('nada-aqui')).resolves.toBeNull();
  });

  it('grava vários valores no mesmo campo — seleção múltipla manda o nome repetido', async () => {
    await writeDraft({
      key: 'colecao:nova',
      values: { personIds: ['p1', 'p2', 'p3'] },
      files: {},
    });
    expect((await readDraft('colecao:nova'))!.values.personIds).toEqual(['p1', 'p2', 'p3']);
  });

  it('aceita o File da capa sem converter para texto', async () => {
    const capa = new File([new Uint8Array([1, 2, 3])], 'capa.png', { type: 'image/png' });
    await writeDraft({ key: 'colecao:nova', values: valores(), files: { capa } });

    const rascunho = await readDraft('colecao:nova');
    expect(rascunho).not.toBeNull();
    expect(rascunho!.files).toHaveProperty('capa');
    // O que foi entregue ao banco é o objeto original, não uma string base64.
    expect(typeof rascunho!.files.capa).not.toBe('string');
  });

  /*
   * A premissa do módulo — IndexedDB guarda `File` direto, sem base64 — pertence
   * ao algoritmo de clonagem estruturada do navegador. Nem o dublê
   * `fake-indexeddb` nem o `File` do jsdom reconstroem a classe, então o que se
   * verifica aqui é o contrato do wrapper (aceita e devolve o campo), não a
   * fidelidade da clonagem — que só um teste em navegador cobriria.
   */

  it('gravar de novo substitui o anterior, não acumula', async () => {
    await writeDraft({ key: 'colecao:nova', values: { title: ['primeiro'] }, files: {} });
    await writeDraft({ key: 'colecao:nova', values: { title: ['segundo'] }, files: {} });
    expect((await readDraft('colecao:nova'))!.values.title).toEqual(['segundo']);
  });

  it('chaves distintas não se misturam', async () => {
    await writeDraft({ key: 'colecao:nova', values: { title: ['coleção'] }, files: {} });
    await writeDraft({ key: 'item:i1', values: { title: ['item'] }, files: {} });
    expect((await readDraft('colecao:nova'))!.values.title).toEqual(['coleção']);
    expect((await readDraft('item:i1'))!.values.title).toEqual(['item']);
  });

  it('carimba o horário de gravação', async () => {
    const instante = Date.now();
    const relogio = agora(instante);
    await writeDraft({ key: 'colecao:nova', values: valores(), files: {} });
    relogio.mockRestore();
    expect((await readDraft('colecao:nova'))!.savedAt).toBe(instante);
  });
});

describe('validade', () => {
  it('rascunho de sete dias ainda vale', async () => {
    const inicio = Date.now();
    await writeDraft({ key: 'colecao:nova', values: valores(), files: {} });

    agora(inicio + 7 * DIA - 1000);
    await expect(readDraft('colecao:nova')).resolves.not.toBeNull();
  });

  it('rascunho vencido é descartado e apagado do banco', async () => {
    const inicio = Date.now();
    await writeDraft({ key: 'colecao:nova', values: valores(), files: {} });

    const relogio = agora(inicio + 8 * DIA);
    await expect(readDraft('colecao:nova')).resolves.toBeNull();

    // Não fica lixo de meses: a leitura seguinte, no tempo real, também não acha.
    relogio.mockRestore();
    await expect(readDraft('colecao:nova')).resolves.toBeNull();
  });
});

describe('marca de envio', () => {
  it('rascunho marcado como enviado não é oferecido de volta', async () => {
    await writeDraft({ key: 'colecao:nova', values: valores(), files: {} });
    await markDraftPending('colecao:nova');
    // Já virou registro no banco; oferecer restaurar seria voltar ao passado.
    await expect(readDraft('colecao:nova')).resolves.toBeNull();
  });

  it('a leitura que encontra a marca apaga o registro em silêncio', async () => {
    await writeDraft({ key: 'colecao:nova', values: valores(), files: {} });
    await markDraftPending('colecao:nova');
    await readDraft('colecao:nova');
    await revertDraftPending('colecao:nova');
    await expect(readDraft('colecao:nova')).resolves.toBeNull();
  });

  it('marcar chave inexistente não cria registro', async () => {
    await markDraftPending('não-existe');
    await expect(readDraft('não-existe')).resolves.toBeNull();
  });

  it('desfazer a marca devolve o rascunho quando a action recusou', async () => {
    await writeDraft({ key: 'colecao:nova', values: valores(), files: {} });
    await markDraftPending('colecao:nova');
    await revertDraftPending('colecao:nova');

    const rascunho = await readDraft('colecao:nova');
    expect(rascunho).not.toBeNull();
    expect(rascunho!.values).toEqual(valores());
  });

  it('desfazer marca em rascunho que não estava marcado não muda nada', async () => {
    await writeDraft({ key: 'colecao:nova', values: valores(), files: {} });
    await revertDraftPending('colecao:nova');
    await expect(readDraft('colecao:nova')).resolves.not.toBeNull();
  });

  it('pode ser gravado já marcado', async () => {
    await writeDraft({ key: 'colecao:nova', values: valores(), files: {}, pending: true });
    await expect(readDraft('colecao:nova')).resolves.toBeNull();
  });
});

describe('clearDraft', () => {
  it('apaga o rascunho da chave', async () => {
    await writeDraft({ key: 'colecao:nova', values: valores(), files: {} });
    await clearDraft('colecao:nova');
    await expect(readDraft('colecao:nova')).resolves.toBeNull();
  });

  it('apagar chave inexistente não é erro', async () => {
    await expect(clearDraft('nunca-existiu')).resolves.toBeUndefined();
  });
});

describe('sem IndexedDB disponível', () => {
  it('trata navegação privada como "não há rascunho", em vez de derrubar o formulário', async () => {
    vi.resetModules();
    const original = globalThis.indexedDB;
    // @ts-expect-error — simula ambiente sem a API.
    delete globalThis.indexedDB;

    const modulo = await import('@/lib/admin/draft-store');
    await expect(modulo.readDraft('colecao:nova')).resolves.toBeNull();
    await expect(modulo.writeDraft({ key: 'colecao:nova', values: {}, files: {} })).resolves.toBeUndefined();
    await expect(modulo.clearDraft('colecao:nova')).resolves.toBeUndefined();

    globalThis.indexedDB = original;
    vi.resetModules();
  });
});
