// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useBodyScrollLock, unlockBodyScroll } from '../use-body-scroll-lock';

describe('useBodyScrollLock', () => {
  beforeEach(() => {
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
    document.body.style.paddingRight = '';
    document.body.removeAttribute('data-scroll-locked');
  });

  afterEach(() => {
    // Garante que o estado seja limpo após cada teste
    while (document.body.hasAttribute('data-scroll-locked')) {
      unlockBodyScroll();
    }
  });

  it('bloqueia o scroll do html e do body quando isLocked for true', () => {
    const { unmount } = renderHook(() => useBodyScrollLock(true));

    expect(document.documentElement.style.overflow).toBe('hidden');
    expect(document.body.style.overflow).toBe('hidden');
    expect(document.body.getAttribute('data-scroll-locked')).toBe('true');

    unmount();

    expect(document.documentElement.style.overflow).toBe('');
    expect(document.body.style.overflow).toBe('');
    expect(document.body.hasAttribute('data-scroll-locked')).toBe(false);
  });

  it('não bloqueia o scroll do body quando isLocked for false', () => {
    renderHook(() => useBodyScrollLock(false));

    expect(document.body.style.overflow).toBe('');
    expect(document.body.hasAttribute('data-scroll-locked')).toBe(false);
  });

  it('suporta múltiplos modais aninhados via contagem de referências', () => {
    const hook1 = renderHook(() => useBodyScrollLock(true));
    expect(document.body.style.overflow).toBe('hidden');

    const hook2 = renderHook(() => useBodyScrollLock(true));
    expect(document.body.style.overflow).toBe('hidden');

    // Desmonta o primeiro modal: scroll continua bloqueado pelo segundo
    hook1.unmount();
    expect(document.body.style.overflow).toBe('hidden');
    expect(document.body.getAttribute('data-scroll-locked')).toBe('true');

    // Desmonta o segundo modal: scroll é liberado
    hook2.unmount();
    expect(document.body.style.overflow).toBe('');
    expect(document.body.hasAttribute('data-scroll-locked')).toBe(false);
  });

  it('restaura o overflow original pré-existente', () => {
    document.body.style.overflow = 'auto';

    const { unmount } = renderHook(() => useBodyScrollLock(true));
    expect(document.body.style.overflow).toBe('hidden');

    unmount();
    expect(document.body.style.overflow).toBe('auto');
  });
});
