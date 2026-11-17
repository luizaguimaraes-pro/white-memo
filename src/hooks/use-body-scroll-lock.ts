'use client';

import { useEffect, useLayoutEffect } from 'react';

// SSR-safe useLayoutEffect
const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

interface ScrollLockState {
  count: number;
  originalOverflow: string;
  originalHtmlOverflow: string;
  originalPaddingRight: string;
}

const SCROLL_LOCK_STATE: ScrollLockState = {
  count: 0,
  originalOverflow: '',
  originalHtmlOverflow: '',
  originalPaddingRight: '',
};

/**
 * Trava ou destrava o scroll da viewport (html + body).
 * Suporta múltiplos modais aninhados via contagem de referências
 * e previne salto de layout (layout shift) compensando a largura da barra de rolagem.
 */
export function lockBodyScroll(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !document.body) return;

  SCROLL_LOCK_STATE.count += 1;

  if (SCROLL_LOCK_STATE.count === 1) {
    const documentElement = document.documentElement;
    const body = document.body;

    // Calcula a largura da barra de rolagem para evitar layout shift
    const scrollbarWidth = (window.innerWidth || 0) - (documentElement?.clientWidth || 0);

    SCROLL_LOCK_STATE.originalOverflow = body.style.overflow;
    SCROLL_LOCK_STATE.originalHtmlOverflow = documentElement ? documentElement.style.overflow : '';
    SCROLL_LOCK_STATE.originalPaddingRight = body.style.paddingRight;

    if (documentElement) {
      documentElement.style.overflow = 'hidden';
    }
    body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      body.style.paddingRight = `${scrollbarWidth}px`;
    }
    body.setAttribute('data-scroll-locked', 'true');
  }
}

/**
 * Libera o scroll da viewport (html + body) quando todos os modais forem fechados.
 */
export function unlockBodyScroll(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !document.body) return;

  SCROLL_LOCK_STATE.count = Math.max(0, SCROLL_LOCK_STATE.count - 1);

  if (SCROLL_LOCK_STATE.count === 0) {
    const documentElement = document.documentElement;
    const body = document.body;
    if (documentElement) {
      documentElement.style.overflow = SCROLL_LOCK_STATE.originalHtmlOverflow;
    }
    body.style.overflow = SCROLL_LOCK_STATE.originalOverflow;
    body.style.paddingRight = SCROLL_LOCK_STATE.originalPaddingRight;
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
