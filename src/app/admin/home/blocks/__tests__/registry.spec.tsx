// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { HOME_BLOCKS, PALETTE_ORDER } from '@/app/admin/home/blocks/registry';
import { SECTIONS } from '@/components/home/registry';
import type { HomeSection } from '@/lib/brand/contract';

const REGISTRADOS = Object.keys(HOME_BLOCKS) as Array<keyof typeof HOME_BLOCKS>;

describe('catálogo de blocos do editor', () => {
  it('registra pelo menos um bloco', () => {
    expect(REGISTRADOS.length).toBeGreaterThan(0);
  });

  it('cada bloco declara rótulo, ícone, criador, editor e prévia', () => {
    for (const tipo of REGISTRADOS) {
      const bloco = HOME_BLOCKS[tipo]!;
      expect(bloco.label, tipo).toBeTruthy();
      expect(bloco.icon, tipo).toBeTruthy();
      expect(typeof bloco.create, tipo).toBe('function');
      expect(bloco.Editor, tipo).toBeTruthy();
      expect(bloco.Preview, tipo).toBeTruthy();
    }
  });

  it('o criador devolve uma seção do próprio tipo — a chave não desalinha do conteúdo', () => {
    for (const tipo of REGISTRADOS) {
      const criada = HOME_BLOCKS[tipo]!.create() as HomeSection;
      expect(criada.type, tipo).toBe(tipo);
    }
  });

  it('o bloco novo já nasce utilizável — um bloco vazio some na prévia', () => {
    for (const tipo of REGISTRADOS) {
      const criada = HOME_BLOCKS[tipo]!.create() as unknown as Record<string, unknown>;
      const preenchidos = Object.entries(criada).filter(
        ([chave, valor]) => chave !== 'type' && valor !== undefined && valor !== '',
      );
      expect(preenchidos.length, `bloco ${tipo} nasceu vazio`).toBeGreaterThan(0);
    }
  });

  it('dois blocos criados são independentes — o criador não devolve o mesmo objeto', () => {
    for (const tipo of REGISTRADOS) {
      const primeiro = HOME_BLOCKS[tipo]!.create();
      const segundo = HOME_BLOCKS[tipo]!.create();
      expect(primeiro, tipo).not.toBe(segundo);
      expect(primeiro, tipo).toEqual(segundo);
    }
  });

  it('rótulos são distintos — dois itens iguais na paleta não se distinguem', () => {
    const rotulos = REGISTRADOS.map((tipo) => HOME_BLOCKS[tipo]!.label);
    expect(new Set(rotulos).size).toBe(rotulos.length);
  });
});

describe('paleta', () => {
  it('lista exatamente os blocos registrados, sem sobra nem falta', () => {
    expect([...PALETTE_ORDER].sort()).toEqual([...REGISTRADOS].sort());
  });

  it('não repete entrada', () => {
    expect(new Set(PALETTE_ORDER).size).toBe(PALETTE_ORDER.length);
  });

  it('abre pelo estrutural, que é a ordem de montagem de uma home', () => {
    expect(PALETTE_ORDER[0]).toBe('hero');
    expect(PALETTE_ORDER.indexOf('search')).toBeLessThan(PALETTE_ORDER.indexOf('rich-text'));
  });
});

describe('editor e home pública em sincronia', () => {
  it('todo bloco oferecido tem renderizador público — nada que o curador monte some', () => {
    for (const tipo of REGISTRADOS) {
      expect(SECTIONS[tipo], `bloco ${tipo} não aparece na home`).toBeDefined();
    }
  });

  it('todo renderizador público é criável pela interface — nenhum tipo fica inacessível', () => {
    for (const tipo of Object.keys(SECTIONS) as Array<keyof typeof HOME_BLOCKS>) {
      expect(HOME_BLOCKS[tipo], `seção ${tipo} não pode ser criada pelo editor`).toBeDefined();
    }
  });

  it('"timeline" fica fora dos dois lados, deliberadamente', () => {
    expect(HOME_BLOCKS).not.toHaveProperty('timeline');
    expect(SECTIONS).not.toHaveProperty('timeline');
  });
});
