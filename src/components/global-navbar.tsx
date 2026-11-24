"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { HiChevronDown, HiBars3, HiXMark } from "react-icons/hi2";
import type { NavItem } from "@/lib/brand/contract";
import { cn } from "@/lib/utils";

/**
 * Normaliza o link, tratando links vazios como '#', adicionando '/#' para IDs soltos de âncora
 * e convertendo rotas legadas (/group/, /congresses, /politicas-internacionais, /search, /timeline)
 * para as rotas canônicas.
 */
function normalizeHref(href?: string): string {
    if (!href || href === "#") return "#";
    const trimmed = href.trim();
    if (!trimmed || trimmed === "#") return "#";

    if (trimmed === "/congresses") return "/g/congressos";
    if (trimmed === "/politicas-internacionais") return "/g/politica";
    if (trimmed === "/search") return "/busca";
    if (trimmed === "/timeline") return "/linha-do-tempo";
    if (trimmed.startsWith("/group/")) {
        return `/g/${trimmed.slice("/group/".length)}`;
    }

    if (
        trimmed.startsWith("/") ||
        trimmed.startsWith("http://") ||
        trimmed.startsWith("https://") ||
        trimmed.startsWith("mailto:") ||
        trimmed.startsWith("tel:") ||
        trimmed.startsWith("#")
    ) {
        return trimmed;
    }
    return `/#${trimmed}`;
}

/**
 * Avalia se uma URL de item ou sub-item corresponde à página ativa.
 * Links de âncora (#) na página inicial não mantêm o item permanentemente marcado.
 */
function isUrlActive(href: string | undefined, pathname: string): boolean {
    if (!href) return false;
    const normalized = normalizeHref(href);
    if (!normalized || normalized === "#") return false;

    // Links com âncora (ex.: /#campanhas ou #homenagens) servem para rolagem na página
    // e não devem prender o estado ativo do item após tirar o cursor do mouse.
    if (normalized.includes("#")) {
        return false;
    }

    // Link raiz (Início)
    if (normalized === "/") {
        return pathname === "/" || pathname === "";
    }

    // Link para rota do sistema (ex.: /c/..., /g/..., /p, /busca)
    if (pathname === normalized) return true;
    if (normalized !== "/" && pathname.startsWith(`${normalized}/`)) return true;

    return false;
}

/**
 * Avalia se o item pai ou algum de seus filhos está atualmente ativo.
 * Garante que apenas um único item na raiz '/' receba o estado ativo.
 */
function isItemOrChildrenActive(
    item: NavItem,
    pathname: string,
    isRootActiveTaken: boolean
): boolean {
    const hasChildren = Boolean(item.children?.length);

    if (hasChildren) {
        // Se tem subitens, o menu dropdown só fica ativo se um dos subitens estiver ativo
        const anyChildActive = item.children!.some((child) => isUrlActive(child.href, pathname));
        if (anyChildActive) return true;

        // Ou se o próprio dropdown tiver uma URL específica (que NÃO seja a raiz '/' ou '#')
        const rawHref = item.href?.trim();
        if (rawHref && rawHref !== "/" && rawHref !== "#") {
            return isUrlActive(rawHref, pathname);
        }

        // Dropdown com link vazio ou '/' NUNCA deve ser considerado ativo na home
        return false;
    }

    // Item simples sem subitens
    const rawHref = item.href?.trim();
    if (!rawHref || rawHref === "#") return false;

    const normalized = normalizeHref(rawHref);
    if (normalized === "/") {
        if (isRootActiveTaken) return false;
        return pathname === "/" || pathname === "";
    }

    return isUrlActive(rawHref, pathname);
}

/**
 * Intercepta cliques em links com âncora (#) para scroll suave com offset
 * do header fixo. Remove o foco do botão para não manter estados de hover/focus presos.
 */
function handleAnchorClick(e: React.MouseEvent<HTMLElement>, rawUrl?: string) {
    if (e.currentTarget) {
        e.currentTarget.blur();
    }

    if (!rawUrl || rawUrl === "#") return;
    const url = normalizeHref(rawUrl);
    if (!url || url === "#") return;

    if (url === "/") {
        if (typeof window !== "undefined" && window.location.pathname === "/") {
            const hasHash = Boolean(window.location.hash);
            const isScrolled = window.scrollY > 0;
            if (hasHash || isScrolled) {
                e.preventDefault();
                if (hasHash) {
                    window.history.replaceState(null, "", "/");
                }
                window.scrollTo({ top: 0, behavior: "smooth" });
            }
        }
        return;
    }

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

function resolveNavActiveStates(navItems: NavItem[], pathname: string): boolean[] {
    let isRootActiveTaken = false;
    return navItems.map((item) => {
        const isActive = isItemOrChildrenActive(item, pathname, isRootActiveTaken);
        if (isActive && normalizeHref(item.href) === "/" && !item.children?.length) {
            isRootActiveTaken = true;
        }
        return isActive;
    });
}

export function GlobalNavbar({
    navItems,
    variant = "clean",
    mobileLogo,
}: {
    navItems: NavItem[];
    variant?: "clean" | "band";
    mobileLogo?: ReactNode;
}) {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const rawPathname = usePathname();
    const pathname = rawPathname ?? "/";
    const activeStates = resolveNavActiveStates(navItems, pathname);

    useEffect(() => {
        if (!isMobileMenuOpen) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setIsMobileMenuOpen(false);
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [isMobileMenuOpen]);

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
                            isActive={activeStates[index] ?? false}
                            pathname={pathname}
                        />
                    ))}
                </ul>
            </nav>

            {/* Mobile Menu Trigger & Optional Single Logo Slot */}
            <div
                className={`flex w-full items-center gap-3 py-2.5 lg:hidden ${
                    mobileLogo ? "justify-between" : "justify-end"
                }`}
            >
                {mobileLogo && (
                    <div className="flex min-w-0 flex-1 items-center overflow-hidden">
                        {mobileLogo}
                    </div>
                )}
                <button
                    type="button"
                    onClick={() => setIsMobileMenuOpen((prev) => !prev)}
                    className="rounded-md border border-line bg-surface p-2 text-ink shadow-2xs transition-colors hover:bg-surface-2-hover hover:text-action focus:outline-none cursor-pointer shrink-0"
                    aria-label="Abrir Menu Principal"
                    aria-expanded={isMobileMenuOpen}
                >
                    {isMobileMenuOpen ? <HiXMark className="h-5 w-5" /> : <HiBars3 className="h-5 w-5" />}
                </button>
            </div>

            {/* Mobile Drawer */}
            {isMobileMenuOpen && (
                <div className="absolute top-full left-0 right-0 z-50 flex max-h-[75vh] w-full flex-col overflow-y-auto border-t border-line-subtle bg-raised shadow-overlay lg:hidden">
                    {navItems.length > 0 ? (
                        <div className="flex flex-col">
                            {navItems.map((item, index) => (
                                <MobileNavItem
                                    key={item.href + item.label + index}
                                    item={item}
                                    isActive={activeStates[index] ?? false}
                                    pathname={pathname}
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

function DesktopNavItem({
    item,
    variant,
    isActive,
    pathname,
}: {
    item: NavItem;
    variant: "clean" | "band";
    isActive: boolean;
    pathname: string;
}) {
    const [isHovered, setIsHovered] = useState(false);
    const hasChildren = Boolean(item.children?.length);
    const isLinkDisabled = !item.href || item.href === "/" || item.href === "#";

    const isBand = variant === "band";
    const highlighted = isActive || isHovered;

    const baseClasses = cn(
        "relative flex items-center border-t-2 px-4 py-3.5 text-[11px] tracking-wider whitespace-nowrap uppercase transition-colors",
        highlighted
            ? isActive
                ? "border-action text-action font-semibold"
                : "border-action text-action font-medium"
            : "border-transparent font-medium text-ink-2",
        isBand && (highlighted ? "bg-white" : "bg-transparent"),
        variant === "clean" && !isActive && isHovered && "bg-surface"
    );

    const wrapperClasses = "relative cursor-pointer";

    const handleMouseLeave = (e: React.MouseEvent<HTMLLIElement>) => {
        setIsHovered(false);
        if (
            typeof document !== "undefined" &&
            document.activeElement instanceof HTMLElement &&
            e.currentTarget.contains(document.activeElement)
        ) {
            document.activeElement.blur();
        }
    };

    if (!hasChildren) {
        return (
            <li
                className={wrapperClasses}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={handleMouseLeave}
            >
                <Link
                    href={normalizeHref(item.href)}
                    target={item.external ? "_blank" : undefined}
                    rel={item.external ? "noreferrer" : undefined}
                    onClick={(e) => {
                        handleAnchorClick(e, item.href);
                        setIsHovered(false);
                    }}
                    className={baseClasses}
                    aria-current={isActive ? "page" : undefined}
                >
                    {item.label}
                </Link>
            </li>
        );
    }

    return (
        <li
            className={wrapperClasses}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={handleMouseLeave}
        >
            <Link
                href={isLinkDisabled ? "#" : normalizeHref(item.href)}
                target={item.external ? "_blank" : undefined}
                rel={item.external ? "noreferrer" : undefined}
                onClick={(e) => {
                    if (isLinkDisabled) {
                        e.preventDefault();
                    } else {
                        handleAnchorClick(e, item.href);
                    }
                    setIsHovered(false);
                    e.currentTarget.blur();
                }}
                className={baseClasses}
                aria-current={isActive ? "page" : undefined}
                role={isLinkDisabled ? "button" : undefined}
                aria-haspopup={hasChildren ? "menu" : undefined}
            >
                {item.label}
                <HiChevronDown
                    className={cn(
                        "ml-1 h-3 w-3 transition-opacity",
                        highlighted
                            ? isBand
                                ? "text-[#E20F19] opacity-100"
                                : "text-action opacity-100"
                            : "opacity-70"
                    )}
                />
            </Link>

            {/* Dropdown Popover */}
            <div
                className={cn(
                    "absolute top-full left-0 z-50 transition-all",
                    isHovered ? "visible opacity-100" : "invisible opacity-0 pointer-events-none"
                )}
            >
                <div
                    className={cn(
                        "flex min-w-[240px] flex-col border border-t-2 py-2",
                        isBand
                            ? "border-gray-100 border-t-[#E20F19] bg-white shadow-2xl"
                            : "border-line-subtle border-t-action bg-raised shadow-overlay"
                    )}
                >
                    {item.children!.map((sub, index) => {
                        const isSubActive = isUrlActive(sub.href, pathname);
                        const isSubDisabled = !sub.href || sub.href === "#";
                        return (
                            <Link
                                key={sub.href + sub.label + index}
                                href={isSubDisabled ? "#" : normalizeHref(sub.href)}
                                target={sub.external ? "_blank" : undefined}
                                rel={sub.external ? "noreferrer" : undefined}
                                onClick={(e) => {
                                    if (isSubDisabled) {
                                        e.preventDefault();
                                    } else {
                                        handleAnchorClick(e, sub.href);
                                    }
                                    setIsHovered(false);
                                    e.currentTarget.blur();
                                }}
                                className={cn(
                                    "block border-b px-6 py-3 text-[11px] tracking-widest whitespace-nowrap uppercase transition-colors last:border-0",
                                    isBand
                                        ? isSubActive
                                            ? "border-gray-100 bg-gray-50 text-action font-semibold"
                                            : "border-gray-100 font-medium text-gray-700 hover:bg-gray-50 hover:text-action"
                                        : isSubActive
                                            ? "border-line-subtle bg-surface-2-hover text-action font-semibold"
                                            : "border-line-subtle font-medium text-ink-2 hover:bg-surface-2-hover hover:text-action"
                                )}
                                aria-current={isSubActive ? "page" : undefined}
                            >
                                {sub.label}
                            </Link>
                        );
                    })}
                </div>
            </div>
        </li>
    );
}

function MobileNavItem({
    item,
    isActive,
    pathname,
    onNavigate,
}: {
    item: NavItem;
    isActive: boolean;
    pathname: string;
    onNavigate?: () => void;
}) {
    const [subOpen, setSubOpen] = useState(false);
    const hasChildren = Boolean(item.children?.length);
    const isLinkDisabled = !item.href || item.href === "/" || item.href === "#";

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
                className={cn(
                    "block border-b border-line px-6 py-4 text-[11.5px] tracking-wider uppercase transition-colors",
                    isActive
                        ? "border-l-4 border-l-action bg-surface-2/60 text-action font-bold"
                        : "border-l-4 border-l-transparent font-semibold text-ink hover:bg-surface-2-hover hover:text-action"
                )}
                aria-current={isActive ? "page" : undefined}
            >
                {item.label}
            </Link>
        );
    }

    return (
        <div className="flex flex-col border-b border-line">
            <div
                className={cn(
                    "flex w-full items-center justify-between px-6 py-4 transition-colors",
                    isActive
                        ? "border-l-4 border-l-action bg-surface-2/60 text-action font-bold"
                        : "border-l-4 border-l-transparent text-ink hover:bg-surface-2-hover"
                )}
            >
                {isLinkDisabled ? (
                    <button
                        type="button"
                        onClick={() => setSubOpen(!subOpen)}
                        className="flex-1 text-left text-[11.5px] font-semibold tracking-wider uppercase hover:text-action focus:text-action cursor-pointer"
                        aria-current={isActive ? "page" : undefined}
                    >
                        {item.label}
                    </button>
                ) : (
                    <Link
                        href={normalizeHref(item.href)}
                        target={item.external ? "_blank" : undefined}
                        rel={item.external ? "noreferrer" : undefined}
                        onClick={(e) => {
                            handleAnchorClick(e, item.href);
                            onNavigate?.();
                        }}
                        className="flex-1 text-[11.5px] font-semibold tracking-wider uppercase hover:text-action focus:text-action"
                        aria-current={isActive ? "page" : undefined}
                    >
                        {item.label}
                    </Link>
                )}
                <button
                    onClick={() => setSubOpen(!subOpen)}
                    className="py-1 pl-4 hover:text-action focus:outline-none cursor-pointer"
                    aria-label={`Expandir submenu de ${item.label}`}
                >
                    <HiChevronDown
                        className={`h-4 w-4 transition-transform ${subOpen ? "rotate-180 text-action" : ""}`}
                    />
                </button>
            </div>

            {subOpen && (
                <div className="flex flex-col border-t border-line bg-surface py-2 shadow-inner">
                    {item.children!.map((sub, index) => {
                        const isSubActive = isUrlActive(sub.href, pathname);
                        const isSubDisabled = !sub.href || sub.href === "#";
                        return (
                            <Link
                                key={sub.href + sub.label + index}
                                href={isSubDisabled ? "#" : normalizeHref(sub.href)}
                                target={sub.external ? "_blank" : undefined}
                                rel={sub.external ? "noreferrer" : undefined}
                                onClick={(e) => {
                                    if (isSubDisabled) {
                                        e.preventDefault();
                                    } else {
                                        handleAnchorClick(e, sub.href);
                                        onNavigate?.();
                                    }
                                }}
                                className={cn(
                                    "block border-b border-line-subtle px-8 py-3 text-[11px] tracking-wider uppercase transition-colors last:border-0",
                                    isSubActive
                                        ? "text-action font-bold bg-surface-2/40"
                                        : "font-semibold text-ink-2 hover:text-action focus:text-action"
                                )}
                                aria-current={isSubActive ? "page" : undefined}
                            >
                                {sub.label}
                            </Link>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
