import { describe, it, expect } from 'vitest';
import { parseHttpRange } from '../range-parser';

describe('parseHttpRange', () => {
  const fileSize = 1000;

  it('retorna none quando header for ausente ou inválido', () => {
    expect(parseHttpRange(null, fileSize)).toEqual({ type: 'none' });
    expect(parseHttpRange(undefined, fileSize)).toEqual({ type: 'none' });
    expect(parseHttpRange('', fileSize)).toEqual({ type: 'none' });
    expect(parseHttpRange('words=1-2', fileSize)).toEqual({ type: 'none' });
  });

  it('processa ranges explícitos (bytes=0-499)', () => {
    const res = parseHttpRange('bytes=0-499', fileSize);
    expect(res).toEqual({
      type: 'range',
      range: {
        start: 0,
        end: 499,
        chunkSize: 500,
      },
    });
  });

  it('processa ranges de sufixo usados pelo Chrome PDF Viewer (bytes=-500)', () => {
    const res = parseHttpRange('bytes=-500', fileSize);
    expect(res).toEqual({
      type: 'range',
      range: {
        start: 500,
        end: 999,
        chunkSize: 500,
      },
    });
  });

  it('processa ranges de prefixo (bytes=500-)', () => {
    const res = parseHttpRange('bytes=500-', fileSize);
    expect(res).toEqual({
      type: 'range',
      range: {
        start: 500,
        end: 999,
        chunkSize: 500,
      },
    });
  });

  it('limita end ao final do arquivo quando solicitado além do tamanho', () => {
    const res = parseHttpRange('bytes=900-2000', fileSize);
    expect(res).toEqual({
      type: 'range',
      range: {
        start: 900,
        end: 999,
        chunkSize: 100,
      },
    });
  });

  it('retorna unsatisfiable para ranges fora dos limites ou invertidos', () => {
    expect(parseHttpRange('bytes=1000-1100', fileSize)).toEqual({ type: 'unsatisfiable' });
    expect(parseHttpRange('bytes=500-400', fileSize)).toEqual({ type: 'unsatisfiable' });
    expect(parseHttpRange('bytes=abc-def', fileSize)).toEqual({ type: 'unsatisfiable' });
  });
});
