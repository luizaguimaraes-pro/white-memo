import { describe, it, expect } from 'vitest';
import { cn } from '@/lib/utils';

describe('cn', () => {
  it('junta classes simples', () => {
    expect(cn('a', 'b')).toBe('a b');
  });

  it('descarta valores falsos', () => {
    expect(cn('a', false, null, undefined, '', 'b')).toBe('a b');
  });

  it('aceita objeto e lista, como o clsx', () => {
    expect(cn(['a', 'b'], { c: true, d: false })).toBe('a b c');
  });

  it('resolve conflito do Tailwind pelo último valor', () => {
    expect(cn('p-2', 'p-4')).toBe('p-4');
    expect(cn('text-sm text-ink', 'text-lg')).toBe('text-ink text-lg');
  });

  it('não confunde utilitários de eixos diferentes', () => {
    expect(cn('px-2', 'py-4')).toBe('px-2 py-4');
  });

  it('devolve string vazia sem entrada', () => {
    expect(cn()).toBe('');
  });
});
