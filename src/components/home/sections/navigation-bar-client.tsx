"use client";

import { useState, useEffect, type ReactNode } from "react";
import Link from "next/link";
import { GlobalNavbar } from "@/components/global-navbar";
import type { NavItem } from "@/lib/brand/contract";

interface NavigationBarClientProps {
    id?: string;
    isSticky?: boolean;
    showLogo?: boolean;
    items: NavItem[];
    logo: ReactNode;
    compactLogo?: ReactNode;
    customLogoUrl?: string;
}

/**
 * Barra de navegação da home com logo e fixação inteligente.
 *
 * Desktop: Logo grande centralizada no topo + links de navegação horizontais abaixo.
 * Mobile:  Logo compacta à esquerda + botão hamburger à direita em linha única.
 */
export function NavigationBarClient({
    id,
    isSticky = true,
    showLogo = true,
    items,
    logo,
    compactLogo,
    customLogoUrl,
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
        window.addEventListener("resize", measure, { passive: true });
        return () => window.removeEventListener("resize", measure);
    }, []);

    return (
        <>
            {/* 1. Logo central — fluxo normal (apenas Desktop) quando showLogo ativado */}
            {showLogo && (
                <div
                    id={id}
                    className="hidden lg:flex w-full items-center justify-center bg-white py-4"
                >
                    <Link href="/" aria-label="Início" className="flex items-center justify-center transition-transform hover:scale-[1.01]">
                        {customLogoUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                                src={customLogoUrl}
                                alt="Logo"
                                className="h-[75px] max-h-[80px] max-w-[480px] w-auto object-contain transition-opacity duration-150 hover:opacity-95"
                            />
                        ) : (
                            logo
                        )}
                    </Link>
                </div>
            )}

            {/* 2. Barra de links — sticky abaixo do header */}
            <div
                style={isSticky ? { top: `${headerHeight}px` } : undefined}
                className={`w-full border-t border-b border-[#eaeaea] bg-[#f8f9fa] ${
                    isSticky ? "sticky z-30 shadow-xs" : "relative z-20"
                }`}
            >
                <div className="mx-auto flex w-full max-w-7xl items-center justify-between lg:justify-center px-4 py-2.5 lg:py-0 relative">
                    {/* Mobile: logo compacta à esquerda quando showLogo ativado */}
                    {showLogo && (
                        <div className="flex justify-center items-center lg:hidden shrink-0 min-w-0 pr-4">
                            <Link href="/" aria-label="Início" className="flex items-center min-w-0">
                                {customLogoUrl ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                        src={customLogoUrl}
                                        alt="Logo"
                                        className="h-9 md:h-10 max-h-10 max-w-[200px] w-auto object-contain transition-opacity duration-150 hover:opacity-95"
                                    />
                                ) : (
                                    compactLogo ?? logo
                                )}
                            </Link>
                        </div>
                    )}

                    {/* Links no Desktop / Botão Hamburger no Mobile */}
                    <GlobalNavbar navItems={items} variant="band" />
                </div>
            </div>
        </>
    );
}
