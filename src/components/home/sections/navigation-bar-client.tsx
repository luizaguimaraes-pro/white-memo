'use client';

import { useState, useEffect, useCallback, type ReactNode } from 'react';
import Link from 'next/link';
import { GlobalNavbar } from '@/components/global-navbar';
import type { NavItem } from '@/lib/brand/contract';

interface NavigationBarClientProps {
  id?: string;
  isSticky?: boolean;
  items: NavItem[];
  logo: ReactNode;
}

/**
 * Barra de navegação da home com logo central e fixação inteligente.
 *
 * Arquitetura: dois elementos irmãos separados em vez de um container único.
 *
 * 1. **Logo central** — fluxo normal, rola com a página e sai de tela
 *    naturalmente. Sem animação de colapso = sem mudança de altura = sem
 *    feedback loop com o scroll.
 *
 * 2. **Barra de links** — `sticky` com `top` medido dinamicamente a
 *    partir da altura real do `<header>` do site. Quando o usuário rola
 *    além da logo, a barra gruda abaixo do header.
 *
 * Isso elimina o flickering que ocorria quando a logo colapsava *dentro*
 * do container sticky (mudança de altura → shift de conteúdo → scrollY
 * muda → threshold dispara de volta → loop infinito).
 */
export function NavigationBarClient({
  id,
  isSticky = true,
  items,
  logo,
}: NavigationBarClientProps) {
  const [headerHeight, setHeaderHeight] = useState(0);

  // ── Mede a altura real do header sticky do site ──────────────────────
  useEffect(() => {
    function measure() {
      const siteHeader = document.querySelector('header.sticky, header[class*="sticky"]');
      if (siteHeader) {
        setHeaderHeight(siteHeader.getBoundingClientRect().height);
      }
    }

    measure();
    window.addEventListener('resize', measure, { passive: true });
    return () => window.removeEventListener('resize', measure);
  }, []);

  return (
    <>
      {/* 1. Logo central — fluxo normal, rola com a página */}
      <div
        id={id}
        className="flex w-full items-center justify-center border-b border-line-subtle bg-raised py-6"
      >
        <Link href="/" aria-label="Início" className="flex items-center justify-center">
          {logo}
        </Link>
      </div>

      {/* 2. Barra de links — sticky abaixo do header */}
      <div
        style={isSticky ? { top: `${headerHeight}px` } : undefined}
        className={`w-full border-b border-line-subtle bg-raised/95 backdrop-blur-md supports-[backdrop-filter]:bg-raised/85 shadow-sm ${
          isSticky ? 'sticky z-30' : 'relative z-20'
        }`}
      >
        <div className="container-memo flex items-center justify-center">
          <GlobalNavbar navItems={items} variant="band" />
        </div>
      </div>
    </>
  );
}
