"use client";

import type { ReactNode } from "react";
import { GlobalNavbar } from "@/components/global-navbar";
import { HomeLogoLink } from "@/components/home-logo-link";
import type { NavItem } from "@/lib/brand/contract";
import { useNavigationBarViewModel } from "./use-navigation-bar-view-model";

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
 * Mobile:  Logo única compacta à esquerda + botão hamburger à direita em linha única.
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
    const { headerHeight } = useNavigationBarViewModel(isSticky);

    const mobileLogoNode = showLogo ? (
        <HomeLogoLink ariaLabel="Início" className="flex min-w-0 items-center">
            {customLogoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    src={customLogoUrl}
                    alt="Centro de Memória"
                    className="h-8 sm:h-9 max-h-9 max-w-[200px] sm:max-w-[240px] w-auto object-contain transition-opacity duration-150 hover:opacity-95"
                />
            ) : (
                compactLogo ?? logo
            )}
        </HomeLogoLink>
    ) : undefined;

    return (
        <>
            {/* 1. Logo central — fluxo normal (apenas Desktop) quando showLogo ativado */}
            {showLogo && (
                <div
                    id={id}
                    className="hidden lg:flex w-full items-center justify-center bg-white py-4"
                >
                    <HomeLogoLink
                        ariaLabel="Início"
                        className="flex items-center justify-center transition-transform hover:scale-[1.01]"
                    >
                        {customLogoUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                                src={customLogoUrl}
                                alt="Centro de Memória"
                                className="h-[75px] max-h-[80px] max-w-[480px] w-auto object-contain transition-opacity duration-150 hover:opacity-95"
                            />
                        ) : (
                            logo
                        )}
                    </HomeLogoLink>
                </div>
            )}

            {/* 2. Barra de links — sticky abaixo do header */}
            <div
                style={isSticky ? { top: `${headerHeight}px` } : undefined}
                className={`w-full border-t border-b border-[#eaeaea] bg-[#f8f9fa] ${
                    isSticky ? "sticky z-30 shadow-xs" : "relative z-20"
                }`}
            >
                <div className="mx-auto flex w-full max-w-7xl items-center justify-between lg:justify-center px-4">
                    <GlobalNavbar navItems={items} variant="band" mobileLogo={mobileLogoNode} />
                </div>
            </div>
        </>
    );
}
