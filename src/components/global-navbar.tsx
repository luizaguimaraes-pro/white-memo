"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { HiChevronDown, HiBars3, HiXMark } from "react-icons/hi2";
import type { NavItem } from "@/lib/brand/contract";
import { cn } from "@/lib/utils";

/**
 * Normaliza o link, tratando links vazios como '#' e adicionando
 * '/#' para IDs soltos de âncora.
 */
function normalizeHref(href?: string): string {
    if (!href || href === "#") return "#";
    const trimmed = href.trim();
    if (!trimmed || trimmed === "#") return "#";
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
 * Avalia se uma URL de item ou sub-item corresponde à página ou âncora ativa.
 */
function isUrlActive(href: string | undefined, pathname: string, activeHash: string): boolean {
    if (!href) return false;
    const normalized = normalizeHref(href);
    if (!normalized || normalized === "#") return false;

    // Link com âncora (ex.: /#linha-do-tempo ou #linha-do-tempo)
    if (normalized.includes("#")) {
        const [pathPart, hashPart] = normalized.split("#");
        const expectedPath = pathPart || "/";
        const isPathMatching =
            pathname === expectedPath || (expectedPath === "/" && (pathname === "" || pathname === "/"));

        if (isPathMatching && activeHash && hashPart) {
            const cleanHash = activeHash.replace(/^#/, "");
            return cleanHash.toLowerCase() === hashPart.toLowerCase();
        }
        return false;
    }

    // Link raiz (Início)
    if (normalized === "/") {
        return (pathname === "/" || pathname === "") && !activeHash;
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
    activeHash: string,
    isRootActiveTaken: boolean
): boolean {
    const hasChildren = Boolean(item.children?.length);

    if (hasChildren) {
        // Se tem subitens, o menu dropdown só fica ativo se um dos subitens estiver ativo
        const anyChildActive = item.children!.some((child) => isUrlActive(child.href, pathname, activeHash));
        if (anyChildActive) return true;

        // Ou se o próprio dropdown tiver uma URL específica (que NÃO seja a raiz '/' ou '#')
        const rawHref = item.href?.trim();
        if (rawHref && rawHref !== "/" && rawHref !== "#") {
            return isUrlActive(rawHref, pathname, activeHash);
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
        return (pathname === "/" || pathname === "") && !activeHash;
    }

    return isUrlActive(rawHref, pathname, activeHash);
}

/**
 * Intercepta cliques em links com âncora (#) para scroll suave com offset
 * do header fixo. Remove o foco do botão para não manter estados de hover/focus presos.
 */
function handleAnchorClick(e: React.MouseEvent<HTMLElement>, rawUrl?: string) {
    if (e.currentTarget) {
        e.currentTarget.blur();
    }

    if (!rawUrl || rawUrl === "#" || rawUrl === "/") return;
    const url = normalizeHref(rawUrl);
    if (!url || url === "#") return;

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
    const rawPathname = usePathname();
    const pathname = rawPathname ?? "/";
    const [activeHash, setActiveHash] = useState<string>("");

    // Sincroniza e monitora o hash ativo via evento e IntersectionObserver
    useEffect(() => {
        if (typeof window !== "undefined") {
            setActiveHash(window.location.hash || "");
        }

        function handleHashChange() {
            setActiveHash(window.location.hash || "");
        }

        function handleScroll() {
            // Se rolou próximo do topo e não há hash explícito, limpa o hash ativo
            if (window.scrollY < 80 && !window.location.hash) {
                setActiveHash("");
            }
        }

        window.addEventListener("hashchange", handleHashChange);
        window.addEventListener("scroll", handleScroll, { passive: true });

        // Mapeia IDs de seções da home presentes nos links de navegação
        const anchorIds = navItems
            .flatMap((it) => [it.href, ...(it.children?.map((c) => c.href) ?? [])])
            .map((href) => {
                const match = href?.match(/#([a-zA-Z0-9_-]+)/);
                return match ? match[1] : null;
            })
            .filter((id): id is string => Boolean(id));

        const uniqueIds = Array.from(new Set(anchorIds));
        const elements = uniqueIds
            .map((id) => document.getElementById(id))
            .filter((el): el is HTMLElement => el !== null);

        if (elements.length === 0) {
            return () => {
                window.removeEventListener("hashchange", handleHashChange);
                window.removeEventListener("scroll", handleScroll);
            };
        }

        const observer = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (entry.isIntersecting && entry.target.id) {
                        setActiveHash(`#${entry.target.id}`);
                    }
                }
            },
            { rootMargin: "-20% 0px -70% 0px", threshold: 0 }
        );

        elements.forEach((el) => observer.observe(el));

        return () => {
            window.removeEventListener("hashchange", handleHashChange);
            window.removeEventListener("scroll", handleScroll);
            observer.disconnect();
        };
    }, [navItems, pathname]);

    return (
        <>
            {/* Desktop Layout */}
            <nav aria-label="Navegação principal" className="hidden lg:block">
                <ul
                    className={`flex flex-wrap items-center ${variant === "clean" ? "justify-start gap-1" : "justify-center"}`}
                >
                    {(() => {
                        let isRootActiveTaken = false;
                        return navItems.map((item, index) => {
                            const isActive = isItemOrChildrenActive(item, pathname, activeHash, isRootActiveTaken);
                            if (isActive && normalizeHref(item.href) === "/" && !item.children?.length) {
                                isRootActiveTaken = true;
                            }
                            return (
                                <DesktopNavItem
                                    key={item.href + item.label + index}
                                    item={item}
                                    variant={variant}
                                    isActive={isActive}
                                    pathname={pathname}
                                    activeHash={activeHash}
                                />
                            );
                        });
                    })()}
                </ul>
            </nav>

            {/* Mobile Menu Trigger & Logo */}
            <div className="flex w-full items-center justify-between py-2.5 lg:hidden">
                <Link href="/" aria-label="Centro de Memória — início" className="flex items-center">
                    <img
                        src="/centro-de-memoria-logo.png"
                        alt="Centro de Memória"
                        className="h-8 sm:h-9 w-auto object-contain"
                    />
                </Link>
                <button
                    onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                    className="rounded-md border border-line bg-surface p-2 text-ink shadow-2xs transition-colors hover:bg-surface-2-hover hover:text-action focus:outline-none cursor-pointer shrink-0"
                    aria-label="Abrir Menu Principal"
                >
                    {isMobileMenuOpen ? <HiXMark className="h-5 w-5" /> : <HiBars3 className="h-5 w-5" />}
                </button>
            </div>

            {/* Mobile Drawer */}
            {isMobileMenuOpen && (
                <div className="absolute top-full left-0 right-0 z-50 flex max-h-[75vh] w-full flex-col overflow-y-auto border-t border-line-subtle bg-raised shadow-overlay lg:hidden">
                    {navItems.length > 0 ? (
                        <div className="flex flex-col">
                            {(() => {
                                let isRootActiveTaken = false;
                                return navItems.map((item, index) => {
                                    const isActive = isItemOrChildrenActive(item, pathname, activeHash, isRootActiveTaken);
                                    if (isActive && normalizeHref(item.href) === "/" && !item.children?.length) {
                                        isRootActiveTaken = true;
                                    }
                                    return (
                                        <MobileNavItem
                                            key={item.href + item.label + index}
                                            item={item}
                                            isActive={isActive}
                                            pathname={pathname}
                                            activeHash={activeHash}
                                            onNavigate={() => setIsMobileMenuOpen(false)}
                                        />
                                    );
                                });
                            })()}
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
    activeHash,
}: {
    item: NavItem;
    variant: "clean" | "band";
    isActive: boolean;
    pathname: string;
    activeHash: string;
}) {
    const hasChildren = Boolean(item.children?.length);
    const isLinkDisabled = !item.href || item.href === "/" || item.href === "#";

    const isBand = variant === "band";

    const baseClasses = cn(
        "group relative flex items-center border-t-2 px-4 py-3.5 text-[11px] tracking-wider whitespace-nowrap uppercase transition-colors",
        isActive
            ? "border-action text-action font-semibold"
            : "border-transparent font-medium text-ink-2 group-hover:border-action group-hover:text-action hover:border-action hover:text-action",
        isBand && (isActive ? "bg-white" : "hover:bg-white group-hover:bg-white"),
        variant === "clean" && !isActive && "hover:bg-surface"
    );

    const wrapperClasses = "group relative cursor-pointer";

    if (!hasChildren) {
        return (
            <li className={wrapperClasses}>
                <Link
                    href={normalizeHref(item.href)}
                    target={item.external ? "_blank" : undefined}
                    rel={item.external ? "noreferrer" : undefined}
                    onClick={(e) => handleAnchorClick(e, item.href)}
                    className={baseClasses}
                    aria-current={isActive ? "page" : undefined}
                >
                    {item.label}
                </Link>
            </li>
        );
    }

    return (
        <li className={wrapperClasses}>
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
                        "ml-1 h-3 w-3 opacity-70 transition-opacity group-hover:opacity-100",
                        isBand
                            ? "group-hover:text-[#E20F19] " + (isActive ? "text-[#E20F19] opacity-100" : "")
                            : "group-hover:text-action " + (isActive ? "text-action opacity-100" : "")
                    )}
                />
            </Link>

            {/* Dropdown Popover */}
            <div className="invisible absolute top-full left-0 z-50 opacity-0 transition-all group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                <div
                    className={cn(
                        "flex min-w-[240px] flex-col border border-t-2 py-2",
                        isBand
                            ? "border-gray-100 border-t-[#E20F19] bg-white shadow-2xl"
                            : "border-line-subtle border-t-action bg-raised shadow-overlay"
                    )}
                >
                    {item.children!.map((sub, index) => {
                        const isSubActive = isUrlActive(sub.href, pathname, activeHash);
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
                                    e.currentTarget.blur();
                                }}
                                className={cn(
                                    "block border-b px-6 py-3 text-[11px] tracking-widest whitespace-nowrap uppercase transition-colors last:border-0",
                                    isBand
                                        ? isSubActive
                                            ? "border-gray-100 bg-gray-50 text-action font-semibold"
                                            : "border-gray-100 font-medium text-gray-700 hover:bg-gray-50 hover:text-action focus:bg-gray-50 focus:text-action"
                                        : isSubActive
                                            ? "border-line-subtle bg-surface-2-hover text-action font-semibold"
                                            : "border-line-subtle font-medium text-ink-2 hover:bg-surface-2-hover hover:text-action focus:bg-surface-2-hover focus:text-action"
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
    activeHash,
    onNavigate,
}: {
    item: NavItem;
    isActive: boolean;
    pathname: string;
    activeHash: string;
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
                        const isSubActive = isUrlActive(sub.href, pathname, activeHash);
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
