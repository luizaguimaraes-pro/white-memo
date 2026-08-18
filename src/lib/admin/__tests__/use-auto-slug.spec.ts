// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useAutoSlug } from '../use-auto-slug';

describe('useAutoSlug', () => {
  it('inicializa vazio e gera slug automaticamente ao alterar o nome', () => {
    const { result } = renderHook(() => useAutoSlug());

    expect(result.current.name).toBe('');
    expect(result.current.slug).toBe('');
    expect(result.current.isCustomSlug).toBe(false);

    act(() => {
      result.current.setName('Arquivo Histórico');
    });

    expect(result.current.name).toBe('Arquivo Histórico');
    expect(result.current.slug).toBe('arquivo-historico');
  });

  it('lida com caracteres especiais e acentuação no nome', () => {
    const { result } = renderHook(() => useAutoSlug());

    act(() => {
      result.current.setName('Exposição: Memórias & Histórias Nº 1');
    });

    expect(result.current.slug).toBe('exposicao-memorias-historias-n-1');
  });

  it('preserva slug customizado digitado manualmente', () => {
    const { result } = renderHook(() => useAutoSlug());

    act(() => {
      result.current.setName('Primeiro Nome');
    });
    expect(result.current.slug).toBe('primeiro-nome');

    act(() => {
      result.current.setSlug('meu-slug-personalizado');
    });
    expect(result.current.isCustomSlug).toBe(true);

    act(() => {
      result.current.setName('Segundo Nome Modificado');
    });
    expect(result.current.name).toBe('Segundo Nome Modificado');
    expect(result.current.slug).toBe('meu-slug-personalizado');
  });

  it('retoma a sincronização automática se o slug for limpo', () => {
    const { result } = renderHook(() => useAutoSlug());

    act(() => {
      result.current.setName('Nome Original');
      result.current.setSlug('slug-manual');
    });
    expect(result.current.isCustomSlug).toBe(true);

    act(() => {
      result.current.setSlug('');
    });
    expect(result.current.isCustomSlug).toBe(false);

    act(() => {
      result.current.setName('Novo Nome');
    });
    expect(result.current.slug).toBe('novo-nome');
  });

  it('detecta slug inicial já customizado', () => {
    const { result } = renderHook(() => useAutoSlug('Grupo ABC', 'custom-slug'));

    expect(result.current.isCustomSlug).toBe(true);

    act(() => {
      result.current.setName('Grupo XYZ');
    });
    expect(result.current.slug).toBe('custom-slug');
  });

  it('detecta slug inicial sincronizado e continua sincronizando', () => {
    const { result } = renderHook(() => useAutoSlug('Grupo ABC', 'grupo-abc'));

    expect(result.current.isCustomSlug).toBe(false);

    act(() => {
      result.current.setName('Grupo ABC Atualizado');
    });
    expect(result.current.slug).toBe('grupo-abc-atualizado');
  });
});
