'use client';

import { useState, useEffect, type ReactNode } from 'react';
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
 * Componente cliente da barra de navegação da home com colapso suave da logo no scroll
 * e fixação inteligente logo abaixo da barra superior do site.
 */
export function NavigationBarClient({
  id,
  isSticky = true,
  items,
  logo,
}: NavigationBarClientProps) {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    if (!isSticky) return;

    const handleScroll = () => {
      // Ao rolar mais de 40px, colapsa a logo central e ancora a barra abaixo do header
      if (window.scrollY > 40) {
        setIsScrolled(true);
      } else if (window.scrollY < 15) {
        setIsScrolled(false);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isSticky]);

  return (
    <div
      id={id}
      className={`w-full ${
        isSticky
          ? 'sticky top-[60px] md:top-[68px] z-30 transition-all duration-300'
          : 'relative z-20'
      }`}
    >
      {/* Faixa com a Logo Centralizada — Colapsa suavemente no scroll */}
      <div
        className={`flex w-full items-center justify-center border-b border-line-subtle bg-raised overflow-hidden transition-all duration-300 ease-in-out ${
          isScrolled
            ? 'max-h-0 py-0 opacity-0 pointer-events-none border-b-0'
            : 'max-h-[180px] py-6 opacity-100'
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

      {/* Faixa com os links de navegação — Fica grudada logo abaixo do header superior */}
      <div
        className={`w-full border-b border-line-subtle bg-raised/95 backdrop-blur-md supports-[backdrop-filter]:bg-raised/85 transition-all duration-300 ${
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
