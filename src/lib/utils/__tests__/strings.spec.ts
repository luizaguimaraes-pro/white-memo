import { describe, it, expect } from 'vitest';
import { slugify } from '../strings';

describe('slugify', () => {
  it('converte acentuações e caracteres especiais em slugs limpos', () => {
    expect(slugify('História & Memória da Cidade')).toBe('historia-memoria-da-cidade');
    expect(slugify('Coleção Especial: Edição Nº 1')).toBe('colecao-especial-edicao-n-1');
  });

  it('respeita o limite máximo de caracteres', () => {
    const textoLongo = 'a'.repeat(120);
    expect(slugify(textoLongo, 50).length).toBe(50);
  });
});
