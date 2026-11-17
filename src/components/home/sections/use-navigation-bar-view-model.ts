'use client';

import { useEffect, useState } from 'react';

/**
 * ViewModel da barra de navegação da página inicial.
 *
 * Mede continuamente a altura real do cabeçalho sticky (`<header>`) via
 * `ResizeObserver` e `resize` para que, mesmo quando o cabeçalho superior
 * quebra para duas linhas em telas pequenas, a barra secundária permaneça
 * fixada exatamente abaixo dele sem sobreposição.
 */
export function useNavigationBarViewModel(isSticky: boolean) {
  const [measuredHeight, setMeasuredHeight] = useState(0);

  useEffect(() => {
    if (!isSticky) return;

    const siteHeader = document.querySelector('header.sticky, header[class*="sticky"]');
    const measure = () => {
      if (siteHeader) {
        setMeasuredHeight(Math.round(siteHeader.getBoundingClientRect().height));
      }
    };

    const rafId = window.requestAnimationFrame(measure);
    window.addEventListener('resize', measure, { passive: true });

    const observer =
      typeof ResizeObserver !== 'undefined' && siteHeader
        ? new ResizeObserver(measure)
        : null;
    if (observer && siteHeader) {
      observer.observe(siteHeader);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', measure);
      observer?.disconnect();
    };
  }, [isSticky]);

  return { headerHeight: isSticky ? measuredHeight : 0 };
}
