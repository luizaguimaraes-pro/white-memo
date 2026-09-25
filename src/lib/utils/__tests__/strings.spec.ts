import { describe, it, expect } from 'vitest';
import { slugify, stripHtml } from '../strings';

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

describe('stripHtml', () => {
  it('remove tags HTML simples e aninhadas', () => {
    expect(stripHtml('<p>Carlos Roberto Siqueira de Barros, <strong>advogado</strong>.</p>')).toBe(
      'Carlos Roberto Siqueira de Barros, advogado.'
    );
  });

  it('decodifica entidades HTML e normaliza múltiplos espaços', () => {
    expect(stripHtml('<p>Texto&nbsp;com&nbsp;espaços&amp;outros &lt;caracteres&gt;.</p>')).toBe(
      'Texto com espaços&outros <caracteres>.'
    );
  });

  it('retorna string vazia para valores nulos ou indefinidos', () => {
    expect(stripHtml(null)).toBe('');
    expect(stripHtml(undefined)).toBe('');
    expect(stripHtml('')).toBe('');
  });
});

