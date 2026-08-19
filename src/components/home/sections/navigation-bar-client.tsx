'use client';

import { useState, useEffect, useRef, useCallback, type ReactNode } from 'react';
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
 * Barra de navegação da home com colapso suave da logo no scroll
 * e fixação inteligente logo abaixo do header superior.
 *
 * Mede a altura real do header superior (<header>) para posicionar o
 * sticky exatamente no topo visível, sem valores hardcoded. Usa um
 * único threshold para evitar flickering na zona de transição.
 */
export function NavigationBarClient({
  id,
  isSticky = true,
  items,
  logo,
}: NavigationBarClientProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);

  // ── Mede a altura real do header sticky do site ──────────────────────
  useEffect(() => {
    function measure() {
      // O header superior é o <header> sticky mais próximo do topo
      const siteHeader = document.querySelector('header.sticky, header[class*="sticky"]');
      if (siteHeader) {
        setHeaderHeight(siteHeader.getBoundingClientRect().height);
      }
    }

    measure();

    // Recalcula em resize (breakpoints diferentes = alturas diferentes)
    window.addEventListener('resize', measure, { passive: true });
    return () => window.removeEventListener('resize', measure);
  }, []);

  // ── Scroll: colapsa a logo e fixa a barra de links ───────────────────
  const handleScroll = useCallback(() => {
    // Threshold único: sem zona morta = sem flickering
    setIsScrolled(window.scrollY > 60);
  }, []);

  useEffect(() => {
    if (!isSticky) return;

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll(); // Estado inicial
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isSticky, handleScroll]);

  return (
    <div
      ref={rootRef}
      id={id}
      style={isSticky ? { top: `${headerHeight}px` } : undefined}
      className={`w-full ${
        isSticky ? 'sticky z-30' : 'relative z-20'
      }`}
    >
      {/* Faixa com a Logo Centralizada — Colapsa suavemente no scroll */}
      <div
        className={`flex w-full items-center justify-center border-b border-line-subtle bg-raised overflow-hidden transition-all duration-300 ease-in-out ${
          isScrolled
            ? 'max-h-0 py-0 opacity-0 pointer-events-none border-b-0'
            : 'max-h-[200px] py-6 opacity-100'
        }`}
      >
        <div
          className={`transition-all duration-300 ease-in-out ${
            isScrolled ? '-translate-y-4 scale-95' : 'translate-y-0 scale-100'
          }`}
        >
          <Link href="/" aria-label="Início" className="flex items-center justify-center">
            {logo}
          </Link>
        </div>
      </div>

      {/* Faixa com os links de navegação — Fica grudada ao header */}
      <div
        className={`w-full border-b border-line-subtle bg-raised/95 backdrop-blur-md supports-[backdrop-filter]:bg-raised/85 transition-shadow duration-300 ${
          isScrolled ? 'shadow-md' : 'shadow-2xs'
        }`}
      >
        <div className="container-memo flex items-center justify-center">
          <GlobalNavbar navItems={items} variant="band" />
        </div>
      </div>
    </div>
  );
}
