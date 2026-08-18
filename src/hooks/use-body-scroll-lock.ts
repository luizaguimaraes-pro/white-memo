'use client';

import { useEffect, useLayoutEffect } from 'react';

// SSR-safe useLayoutEffect
const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

let lockCount = 0;
let originalOverflow = '';
let originalPaddingRight = '';

/**
 * Trava ou destrava o scroll do elemento body da página.
 * Suporta múltiplos modais aninhados via contagem de referências
 * e previne salto de layout (layout shift) compensando a largura da barra de rolagem.
 */
export function lockBodyScroll(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !document.body) return;

  lockCount++;

  if (lockCount === 1) {
    const documentElement = document.documentElement;
    const body = document.body;

    // Calcula a largura da barra de rolagem para evitar layout shift
    const scrollbarWidth = (window.innerWidth || 0) - (documentElement?.clientWidth || 0);

    originalOverflow = body.style.overflow;
    originalPaddingRight = body.style.paddingRight;

    body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      body.style.paddingRight = `${scrollbarWidth}px`;
    }
    body.setAttribute('data-scroll-locked', 'true');
  }
}

/**
 * Libera o scroll do elemento body da página quando todos os modais forem fechados.
 */
export function unlockBodyScroll(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !document.body) return;

  lockCount = Math.max(0, lockCount - 1);

  if (lockCount === 0) {
    const body = document.body;
    body.style.overflow = originalOverflow;
    body.style.paddingRight = originalPaddingRight;
    body.removeAttribute('data-scroll-locked');
  }
}

/**
 * Hook do React para controlar o bloqueio de scroll de fundo em modais e diálogos.
 * @param isLocked Booleano indicando se o modal está aberto e o scroll deve ser bloqueado.
 */
export function useBodyScrollLock(isLocked: boolean = true): void {
  useIsomorphicLayoutEffect(() => {
    if (!isLocked) return;

    lockBodyScroll();

    return () => {
      unlockBodyScroll();
    };
  }, [isLocked]);
}
