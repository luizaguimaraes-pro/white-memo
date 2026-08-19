"use client";

import { useEffect, useState, ReactNode } from "react";

/**
 * Seção de marca editorial que colapsa suavemente quando o usuário rola a página,
 * permitindo que a barra de navegação suba e se fixe logo abaixo do cabeçalho superior.
 */
export function CollapsibleBrandSection({ children }: { children: ReactNode }) {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      // Quando rola a partir de 50px, inicia o colapso suave
      if (window.scrollY > 50) {
        setIsScrolled(true);
      } else if (window.scrollY < 15) {
        setIsScrolled(false);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div
      className={`border-b border-line-subtle bg-raised relative z-0 transition-all duration-300 ease-in-out overflow-hidden ${
        isScrolled
          ? "max-h-0 py-0 opacity-0 pointer-events-none border-b-0"
          : "max-h-[220px] py-0 opacity-100"
      }`}
    >
      <div
        className={`transition-all duration-300 ease-in-out ${
          isScrolled ? "-translate-y-4 scale-95" : "translate-y-0 scale-100"
        }`}
      >
        {children}
      </div>
    </div>
  );
}
