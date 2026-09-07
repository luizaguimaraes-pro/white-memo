"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { HiChevronDown, HiBars3, HiXMark } from "react-icons/hi2";
import type { NavItem } from "@/lib/brand/contract";

/**
 * Normaliza o link, assumindo que textos soltos sem barra ou protocolo
 * são IDs de seções (âncoras).
 */
function normalizeHref(href: string): string {
    if (!href) return "/";
    if (
        href.startsWith("/") ||
        href.startsWith("http://") ||
        href.startsWith("https://") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        href.startsWith("#")
    ) {
        return href;
    }
    return `/#${href}`;
}

/**
 * Intercepta cliques em links com âncora (#) para scroll suave com offset
 * do header fixo. Resolve dois problemas:
 * 1. Re-clique no mesmo hash (o browser ignora por padrão)
 * 2. Overshoot por não compensar headers sticky
 */
function handleAnchorClick(e: React.MouseEvent<HTMLAnchorElement>, rawUrl: string) {
    const url = normalizeHref(rawUrl);
    if (!url) return;

    // Extrai o hash da URL (pode ser absoluta ou relativa)
    let hash: string | null = null;
    try {
        const parsed = new URL(url, window.location.origin);
        // Só intercepta se estamos na mesma página
        if (parsed.pathname !== window.location.pathname && parsed.pathname !== "/") return;
        hash = parsed.hash;
    } catch {
        // URL relativa simples tipo "#videos"
        if (url.startsWith("#")) hash = url;
    }

    if (!hash || hash.length <= 1) return;

    const targetId = hash.substring(1);
    const targetElement = document.getElementById(targetId);
    if (!targetElement) return;

    e.preventDefault();

    // Calcula o offset total de headers sticky/fixed.
    let totalOffset = 0;
    const stickyEls = document.querySelectorAll(".sticky");
    stickyEls.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top >= -1 && rect.top < 150 && rect.height > 0) {
            const bottom = rect.top + rect.height;
            if (bottom > totalOffset) totalOffset = bottom;
        }
    });
    if (totalOffset === 0) totalOffset = 100;

    const offsetPosition =
        targetElement.getBoundingClientRect().top + window.scrollY - totalOffset - 16;

    window.scrollTo({
        top: Math.max(0, offsetPosition),
        behavior: "smooth",
    });

    if (window.location.hash === hash) {
        window.history.replaceState(null, "", hash);
    } else {
        window.history.pushState(null, "", hash);
    }
}

export function GlobalNavbar({
    navItems,
    variant = "clean",
}: {
    navItems: NavItem[];
    variant?: "clean" | "band";
}) {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    return (
        <>
            {/* Desktop Layout */}
            <nav aria-label="Navegação principal" className="hidden lg:block">
                <ul
                    className={`flex flex-wrap items-center ${variant === "clean" ? "justify-start gap-1" : "justify-center"}`}
                >
                    {navItems.map((item, index) => (
                        <DesktopNavItem
                            key={item.href + item.label + index}
                            item={item}
                            variant={variant}
                        />
                    ))}
                </ul>
            </nav>

            {/* Mobile Menu Trigger */}
            <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="rounded-sm border border-line bg-surface p-2 text-ink shadow-2xs transition-colors hover:bg-surface-2-hover hover:text-action focus:outline-none lg:hidden cursor-pointer shrink-0"
                aria-label="Abrir Menu Principal"
            >
                {isMobileMenuOpen ? <HiXMark className="h-5 w-5" /> : <HiBars3 className="h-5 w-5" />}
            </button>

            {/* Mobile Drawer */}
            {isMobileMenuOpen && (
                <div className="absolute top-full left-0 right-0 z-50 flex max-h-[75vh] w-full flex-col overflow-y-auto border-t border-line-subtle bg-raised shadow-overlay lg:hidden">
                    {navItems.length > 0 ? (
                        <div className="flex flex-col">
                            {navItems.map((item, index) => (
                                <MobileNavItem
                                    key={item.href + item.label + index}
                                    item={item}
                                    onNavigate={() => setIsMobileMenuOpen(false)}
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="px-6 py-4 text-xs text-ink-3 italic">
                            Nenhum menu configurado.
                        </div>
                    )}
                </div>
            )}
        </>
    );
}

function DesktopNavItem({ item, variant }: { item: NavItem; variant: "clean" | "band" }) {
    const hasChildren = Boolean(item.children?.length);

    // Estilização baseada na variante, mas respeitando o estilo do memo-fjm:
    // memo-fjm usava text-[11px] font-medium tracking-wider uppercase, border-t-2.
    // Vamos aplicar essa estilização visual, mas usando tokens semânticos (text-ink-2, hover:text-action, hover:border-action)

    const baseClasses =
        variant === "band"
            ? "group relative flex items-center border-t-2 border-transparent px-4 py-3.5 text-[11px] font-medium tracking-wider whitespace-nowrap text-ink-2 uppercase transition-colors hover:border-action hover:text-action"
            : "group relative flex items-center border-t-2 border-transparent px-4 py-3.5 text-[11px] font-medium tracking-wider whitespace-nowrap text-ink-2 uppercase transition-colors hover:border-action hover:bg-surface hover:text-action";

    const wrapperClasses =
        variant === "band" ? "group relative cursor-pointer" : "group relative cursor-pointer";

    if (!hasChildren) {
        return (
            <li className={wrapperClasses}>
                <Link
                    href={normalizeHref(item.href)}
                    target={item.external ? "_blank" : undefined}
                    rel={item.external ? "noreferrer" : undefined}
                    onClick={(e) => handleAnchorClick(e, item.href)}
                    className={baseClasses}
                >
                    {item.label}
                </Link>
            </li>
        );
    }

    return (
        <li className={wrapperClasses}>
            <Link
                href={normalizeHref(item.href)}
                target={item.external ? "_blank" : undefined}
                rel={item.external ? "noreferrer" : undefined}
                onClick={(e) => handleAnchorClick(e, item.href)}
                className={baseClasses}
            >
                {item.label}
                <HiChevronDown className="ml-1 h-3 w-3 opacity-70 transition-opacity group-hover:opacity-100" />
            </Link>

            {/* Dropdown Popover com as animações invisível/visível do memo-fjm */}
            <div className="invisible absolute top-full left-0 z-50 opacity-0 transition-all group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                {/* A barra superior vermelha foi substituída pela cor de 'action' no white-label */}
                <div className="flex min-w-[240px] flex-col border border-t-2 border-line-subtle border-t-action bg-raised py-2 shadow-overlay">
                    {item.children!.map((sub, index) => (
                        <Link
                            key={sub.href + sub.label + index}
                            href={normalizeHref(sub.href)}
                            target={sub.external ? "_blank" : undefined}
                            rel={sub.external ? "noreferrer" : undefined}
                            onClick={(e) => handleAnchorClick(e, sub.href)}
                            className="block border-b border-line-subtle px-6 py-3 text-[11px] font-medium tracking-widest whitespace-nowrap text-ink-2 uppercase transition-colors last:border-0 hover:bg-surface-2-hover hover:text-action focus:bg-surface-2-hover focus:text-action"
                        >
                            {sub.label}
                        </Link>
                    ))}
                </div>
            </div>
        </li>
    );
}

function MobileNavItem({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
    const [subOpen, setSubOpen] = useState(false);
    const hasChildren = Boolean(item.children?.length);

        if (!hasChildren) {
        return (
            <Link
                href={normalizeHref(item.href)}
                target={item.external ? "_blank" : undefined}
                rel={item.external ? "noreferrer" : undefined}
                onClick={(e) => {
                    handleAnchorClick(e, item.href);
                    onNavigate?.();
                }}
                className="block border-b border-line px-6 py-4 text-[11.5px] font-semibold tracking-wider text-ink uppercase transition-colors hover:bg-surface-2-hover hover:text-action"
            >
                {item.label}
            </Link>
        );
    }

    return (
        <div className="flex flex-col border-b border-line">
            <div className="flex w-full items-center justify-between px-6 py-4 text-ink transition-colors hover:bg-surface-2-hover">
                <Link
                    href={normalizeHref(item.href)}
                    target={item.external ? "_blank" : undefined}
                    rel={item.external ? "noreferrer" : undefined}
                    onClick={(e) => {
                        handleAnchorClick(e, item.href);
                        onNavigate?.();
                    }}
                    className="flex-1 text-[11.5px] font-semibold tracking-wider uppercase hover:text-action focus:text-action"
                >
                    {item.label}
                </Link>
                <button
                    onClick={() => setSubOpen(!subOpen)}
                    className="py-1 pl-4 hover:text-action focus:outline-none"
                >
                    <HiChevronDown
                        className={`h-4 w-4 transition-transform ${subOpen ? "rotate-180 text-action" : ""}`}
                    />
                </button>
            </div>

            {subOpen && (
                <div className="flex flex-col border-t border-line bg-surface py-2 shadow-inner">
                    {item.children!.map((sub, index) => (
                        <Link
                            key={sub.href + sub.label + index}
                            href={normalizeHref(sub.href)}
                            target={sub.external ? "_blank" : undefined}
                            rel={sub.external ? "noreferrer" : undefined}
                            onClick={(e) => {
                                handleAnchorClick(e, sub.href);
                                onNavigate?.();
                            }}
                            className="block border-b border-line-subtle px-8 py-3 text-[11px] font-semibold tracking-wider text-ink-2 uppercase transition-colors last:border-0 hover:text-action focus:text-action"
                        >
                            {sub.label}
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}
