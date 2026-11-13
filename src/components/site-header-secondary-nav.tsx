'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

interface SiteHeaderSecondaryNavProps {
  children: ReactNode;
}

/**
 * Controla a renderização da faixa secundária branca do cabeçalho (logotipo do Centro de Memória + menu estendido).
 * A faixa secundária só é exibida na Home ('/').
 * Em páginas internas (coleções, agrupamentos, itens de acervo, busca, personalidades, etc.),
 * a faixa secundária é ocultada, permanecendo apenas a faixa vermelha oficial superior com a barra de pesquisa,
 * garantindo paridade com o design original do Centro de Memória e liberando espaço vertical da tela útil.
 */
export function SiteHeaderSecondaryNav({ children }: SiteHeaderSecondaryNavProps) {
  const pathname = usePathname();

  // Exibe a faixa secundária exclusivamente na página inicial
  if (pathname !== '/') {
    return null;
  }

  return <>{children}</>;
}
