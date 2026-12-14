'use client';

import * as React from 'react';
import { useState, useEffect, useCallback, useMemo, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  HiOutlineSquares2X2,
  HiOutlineHome,
  HiOutlineDocumentText,
  HiOutlineBookmarkSquare,
  HiOutlineSquare3Stack3D,
  HiOutlineUser,
  HiOutlineUsers,
  HiOutlineChatBubbleLeftRight,
  HiOutlineEnvelope,
  HiOutlineClock,
  HiOutlinePaintBrush,
  HiOutlineChevronDoubleLeft,
  HiOutlineChevronDoubleRight,
  HiOutlineArrowTopRightOnSquare,
  HiOutlineArrowRightOnRectangle,
  HiOutlineCommandLine,
  HiOutlineDocumentDuplicate,
  HiOutlineBars3,
  HiOutlineXMark,
  HiOutlinePlusCircle,
} from 'react-icons/hi2';
import { ROLE_LABEL } from '@/lib/constants';
import type { Role } from '@/generated/prisma';
import { itemsOfArchive, newLabel, type Vocabulary } from '@/lib/brand/vocabulary';
import { cn } from '@/lib/utils';

export interface AdminSidebarProps {
  vocabulary: Vocabulary;
  user: {
    name: string;
    role: Role;
    email?: string;
  };
  pendingContributionsCount?: number;
  logo: React.ReactNode;
  brandMarkSrc?: string | null;
  brandMarkAlt?: string;
  institutionName?: string;
  logoutAction: () => Promise<void> | void;
}

/** Tags HTML de elementos editáveis que devem ignorar atalhos globais de teclado. */
export enum EditableTagName {
  Input = 'INPUT',
  Textarea = 'TEXTAREA',
  Select = 'SELECT',
}

/** Chaves de armazenamento persistido no cliente. */
export enum AdminSidebarStorageKey {
  Collapsed = 'white_memo_admin_sidebar_collapsed',
}

/** Identificadores de categorias da navegação. */
export enum AdminSectionId {
  Geral = 'geral',
  Acervo = 'acervo',
  Moderacao = 'moderacao',
  Sistema = 'sistema',
}

/** Rotas do painel administrativo. */
export enum AdminRoute {
  Overview = '/admin',
  Home = '/admin/home',
  Pages = '/admin/paginas',
  Items = '/admin/itens',
  NewItem = '/admin/itens/novo',
  Collections = '/admin/colecoes',
  Groups = '/admin/grupos',
  Persons = '/admin/personalidades',
  Contributions = '/admin/contribuicoes',
  Users = '/admin/users',
  Email = '/admin/email',
  Environment = '/admin/ambiente',
  History = '/admin/historico',
  Appearance = '/admin/aparencia',
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  exact?: boolean;
  exclude?: string[];
  accent?: boolean;
  badge?: number;
}

interface NavSection {
  id: AdminSectionId;
  title: string;
  items: NavItem[];
}

function getInitials(name?: string): string {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].substring(0, 2).toUpperCase();
  }
  return ((parts[0][0] || '') + (parts[parts.length - 1][0] || '')).toUpperCase();
}

const emptySidebarSubscribe = () => () => {};

export function AdminSidebar({
  vocabulary,
  user,
  pendingContributionsCount = 0,
  logo,
  brandMarkSrc,
  brandMarkAlt,
  institutionName,
  logoutAction,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const isReady = useSyncExternalStore(emptySidebarSubscribe, () => true, () => false);

  // Inicializa estado persistido no cliente evitando mismatch de hidratação
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem(AdminSidebarStorageKey.Collapsed);
        if (saved !== null) {
          setCollapsed(saved === 'true');
        }
      } catch {
        // Ignora erro em ambientes restritos de armazenamento
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [prevPathname, setPrevPathname] = useState(pathname);

  // Fecha o menu móvel ao navegar
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    if (mobileOpen) {
      setMobileOpen(false);
    }
  }

  const toggleCollapse = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(AdminSidebarStorageKey.Collapsed, String(next));
      } catch {
        // Ignora erro
      }
      return next;
    });
  }, []);

  // Atalho de teclado Ctrl+B / Cmd+B para recolher/expandir
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        const target = e.target as HTMLElement | null;
        if (
          target &&
          (target.isContentEditable ||
            target.tagName === EditableTagName.Input ||
            target.tagName === EditableTagName.Textarea ||
            target.tagName === EditableTagName.Select)
        ) {
          return;
        }
        e.preventDefault();
        toggleCollapse();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleCollapse]);

  const sections: NavSection[] = useMemo(
    () => [
      {
        id: AdminSectionId.Geral,
        title: 'Geral',
        items: [
          { href: AdminRoute.Overview, label: 'Visão geral', icon: HiOutlineSquares2X2, exact: true },
          { href: AdminRoute.Home, label: 'Construtor de Página Inicial', icon: HiOutlineHome },
          { href: AdminRoute.Pages, label: 'Páginas', icon: HiOutlineDocumentDuplicate },
        ],
      },
      {
        id: AdminSectionId.Acervo,
        title: 'Acervo Digital',
        items: [
          {
            href: AdminRoute.Items,
            label: itemsOfArchive(vocabulary),
            icon: HiOutlineDocumentText,
            exclude: [AdminRoute.NewItem],
          },
          {
            href: AdminRoute.NewItem,
            label: newLabel(vocabulary.item),
            icon: HiOutlinePlusCircle,
            exact: true,
            accent: true,
          },
          { href: AdminRoute.Collections, label: vocabulary.collection.many, icon: HiOutlineBookmarkSquare },
          { href: AdminRoute.Groups, label: vocabulary.group.many, icon: HiOutlineSquare3Stack3D },
          { href: AdminRoute.Persons, label: vocabulary.person.many, icon: HiOutlineUser },
        ],
      },
      {
        id: AdminSectionId.Moderacao,
        title: 'Moderação',
        items: [
          {
            href: AdminRoute.Contributions,
            label: 'Contribuições',
            icon: HiOutlineChatBubbleLeftRight,
            badge: pendingContributionsCount,
          },
        ],
      },
      {
        id: AdminSectionId.Sistema,
        title: 'Administração',
        items: [
          { href: AdminRoute.Users, label: 'Usuários', icon: HiOutlineUsers },
          { href: AdminRoute.Email, label: 'Servidor de E-mail', icon: HiOutlineEnvelope },
          { href: AdminRoute.Environment, label: 'Ambiente do Sistema', icon: HiOutlineCommandLine },
          { href: AdminRoute.History, label: 'Histórico', icon: HiOutlineClock },
          { href: AdminRoute.Appearance, label: 'Aparência', icon: HiOutlinePaintBrush },
        ],
      },
    ],
    [vocabulary, pendingContributionsCount]
  );

  const userInitials = getInitials(user.name);

  return (
    <>
      {/* Top bar móvel (< md) */}
      <div className="flex md:hidden h-14 w-full items-center justify-between px-4 border-b border-line-subtle bg-raised sticky top-0 z-40 shrink-0">
        <Link href="/admin" className="flex items-center gap-2">
          {brandMarkSrc ? (
            <img src={brandMarkSrc} alt="Marca" className="size-6 object-contain" />
          ) : null}
          <span className="font-bold text-sm text-ink">{institutionName || 'Curadoria'}</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="flex size-9 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-2 hover:text-ink cursor-pointer"
          aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
        >
          {mobileOpen ? <HiOutlineXMark size={22} /> : <HiOutlineBars3 size={22} />}
        </button>
      </div>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        data-testid="admin-sidebar"
        data-collapsed={collapsed}
        aria-label="Navegação da curadoria"
        className={cn(
          'sticky top-0 z-40 flex h-screen flex-col border-r border-line-subtle bg-raised select-none',
          'transition-[width,transform] duration-300 ease-in-out shrink-0',
          'max-md:fixed max-md:inset-y-0 max-md:left-0 max-md:z-50 max-md:w-64 max-md:shadow-2xl',
          !mobileOpen && 'max-md:-translate-x-full',
          collapsed ? 'md:w-[72px]' : 'md:w-64',
          !isReady && 'transition-none'
        )}
      >
      {/* Topo / Header da Marca e Botão de Alternância */}
      <div
        className={cn(
          'flex h-16 shrink-0 items-center border-b border-line-subtle transition-all duration-300',
          collapsed ? 'justify-center px-2' : 'justify-between px-4'
        )}
      >
        {collapsed ? (
          <button
            type="button"
            onClick={toggleCollapse}
            aria-label="Expandir menu lateral (Ctrl+B)"
            title="Expandir menu lateral (Ctrl+B)"
            className="group relative flex size-10 items-center justify-center rounded-xl border border-line-subtle bg-page text-ink transition-all hover:border-action hover:text-action focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action"
          >
            {brandMarkSrc ? (
              <>
                {/* Imagem do emblema quando estático */}
                <img
                  src={brandMarkSrc}
                  alt={brandMarkAlt || institutionName || 'Marca'}
                  className="size-6 object-contain transition-opacity duration-200 group-hover:opacity-0"
                />
                {/* Ícone de expansão no hover */}
                <HiOutlineChevronDoubleRight
                  size={20}
                  className="absolute inset-auto opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                />
              </>
            ) : (
              <HiOutlineChevronDoubleRight size={20} />
            )}
            <div
              role="tooltip"
              className="pointer-events-none absolute left-full ml-3 z-50 hidden items-center rounded-lg border border-line-subtle bg-ink px-2.5 py-1 text-xs font-medium text-page shadow-xl whitespace-nowrap group-hover:flex animate-in fade-in-0 zoom-in-95 duration-150"
            >
              Expandir menu (Ctrl+B)
            </div>
          </button>
        ) : (
          <>
            <Link
              href="/admin"
              aria-label="Curadoria — visão geral"
              className="flex items-center min-w-0 flex-1 overflow-hidden pr-2 transition-opacity hover:opacity-90"
            >
              <div className="truncate">{logo}</div>
            </Link>
            <button
              type="button"
              onClick={toggleCollapse}
              aria-label="Recolher menu lateral (Ctrl+B)"
              title="Recolher menu lateral (Ctrl+B)"
              className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-transparent text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action cursor-pointer"
            >
              <HiOutlineChevronDoubleLeft size={20} />
            </button>
          </>
        )}
      </div>

      {/* Navegação Semântica com Scroll Interno */}
      <nav
        aria-label="Seções do painel administrativo"
        className="flex-1 overflow-y-auto overflow-x-hidden py-3 px-3 scrollbar-thin"
      >
        <div className="space-y-4">
          {sections.map((section, idx) => (
            <div key={section.id} className="space-y-1">
              {/* Rótulo de Categoria (Expandido) ou Divisor (Recolhido) */}
              {collapsed ? (
                idx > 0 && (
                  <div className="my-2 flex justify-center">
                    <div className="h-px w-6 bg-line-subtle" />
                  </div>
                )
              ) : (
                <div className="px-2 pt-2 pb-1">
                  <p className="text-[10px] font-bold tracking-wider text-ink-muted/80 uppercase">
                    {section.title}
                  </p>
                </div>
              )}

              {/* Lista de Itens */}
              <ul className="space-y-1">
                {section.items.map((item) => {
                  const isExcluded = item.exclude?.some(
                    (excluded) => pathname === excluded || pathname.startsWith(`${excluded}/`)
                  );
                  const isActive =
                    !isExcluded &&
                    (item.exact ? pathname === item.href : pathname.startsWith(item.href));
                  const Icon = item.icon;
                  const hasBadge = typeof item.badge === 'number' && item.badge > 0;

                  return (
                    <li key={item.href} className="relative">
                      <Link
                        href={item.href}
                        aria-current={isActive ? 'page' : undefined}
                        className={cn(
                          'group relative flex items-center transition-all duration-150',
                          collapsed
                            ? 'size-10 justify-center mx-auto rounded-xl'
                            : 'w-full gap-3 rounded-lg px-3 py-2 text-sm font-medium',
                          isActive
                            ? 'bg-action text-on-action shadow-xs font-semibold'
                            : item.accent
                              ? 'border border-action/20 bg-action/5 text-action font-semibold hover:bg-action/10 hover:border-action/40'
                              : 'text-ink-muted hover:bg-surface-2 hover:text-ink'
                        )}
                      >
                        <span className="relative flex items-center justify-center">
                          <Icon
                            size={20}
                            className={cn(
                              'shrink-0 transition-transform duration-150',
                              isActive ? 'text-on-action' : 'group-hover:scale-105'
                            )}
                          />
                          {/* Dot indicador no modo recolhido quando há badge */}
                          {collapsed && hasBadge && (
                            <span
                              data-testid="badge-dot"
                              className="absolute -top-1 -right-1 size-2.5 rounded-full bg-action ring-2 ring-raised animate-pulse"
                            />
                          )}
                        </span>

                        {!collapsed && (
                          <>
                            <span className="truncate flex-1 text-left">{item.label}</span>
                            {hasBadge && (
                              <span
                                data-testid="badge-count"
                                className={cn(
                                  'ml-auto rounded-pill px-2 py-0.5 text-[11px] font-bold tracking-wide transition-colors',
                                  isActive
                                    ? 'bg-on-action text-action'
                                    : 'bg-action text-on-action'
                                )}
                              >
                                {item.badge}
                              </span>
                            )}
                          </>
                        )}

                        {/* Tooltip Popover Flutuante no modo recolhido */}
                        {collapsed && (
                          <div
                            role="tooltip"
                            className="pointer-events-none absolute left-full ml-3 z-50 hidden items-center gap-2 rounded-lg border border-line-subtle bg-ink px-3 py-1.5 text-xs font-medium text-page shadow-xl whitespace-nowrap group-hover:flex animate-in fade-in-0 zoom-in-95 duration-150"
                          >
                            <span>{item.label}</span>
                            {hasBadge && (
                              <span className="rounded-pill bg-action px-1.5 py-0.2 text-[10px] font-bold text-on-action">
                                {item.badge}
                              </span>
                            )}
                          </div>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </nav>

      {/* Rodapé da Sidebar: Usuário e Ações Rápidas */}
      <div
        className={cn(
          'shrink-0 border-t border-line-subtle transition-all duration-300',
          collapsed ? 'p-2 pb-6 space-y-3' : 'p-4 pb-8 space-y-4'
        )}
      >
        {/* Identificação do Usuário */}
        {collapsed ? (
          <div className="group relative flex justify-center py-1">
            <div
              className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-2 text-action font-bold text-xs border border-line shadow-2xs cursor-default"
              aria-label={user.name}
            >
              {userInitials}
              <span
                className="absolute bottom-0 right-0 size-2.5 rounded-full bg-emerald-500 ring-2 ring-raised"
                title="Sessão ativa"
              />
            </div>
            <div
              role="tooltip"
              className="pointer-events-none absolute left-full ml-3 z-50 hidden flex-col rounded-lg border border-line-subtle bg-ink px-3 py-2 text-xs text-page shadow-xl whitespace-nowrap group-hover:flex animate-in fade-in-0 zoom-in-95 duration-150"
            >
              <span className="font-bold">{user.name}</span>
              <span className="text-[10px] text-page/70">{ROLE_LABEL[user.role]}</span>
              {user.email && <span className="text-[10px] text-page/60">{user.email}</span>}
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 rounded-lg bg-surface-2/40 p-2.5 border border-line-subtle/70">
            <div className="relative flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-2 text-action font-bold text-xs border border-line">
              {userInitials}
              <span
                className="absolute bottom-0 right-0 size-2.5 rounded-full bg-emerald-500 ring-2 ring-raised"
                title="Sessão ativa"
              />
            </div>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-sm font-semibold text-ink" title={user.name}>
                {user.name}
              </p>
              <p className="text-[11px] font-medium text-ink-muted mt-0.5">
                {ROLE_LABEL[user.role]}
              </p>
            </div>
          </div>
        )}

        {/* Ações: Ver Acervo e Logout */}
        {collapsed ? (
          <div className="flex flex-col items-center gap-2">
            <Link
              href="/"
              target="_blank"
              rel="noreferrer"
              aria-label="Ver acervo público"
              className="group relative flex size-10 items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action"
            >
              <HiOutlineArrowTopRightOnSquare size={20} />
              <div
                role="tooltip"
                className="pointer-events-none absolute left-full ml-3 z-50 hidden items-center rounded-lg border border-line-subtle bg-ink px-3 py-1.5 text-xs font-medium text-page shadow-xl whitespace-nowrap group-hover:flex animate-in fade-in-0 zoom-in-95 duration-150"
              >
                Ver acervo público
              </div>
            </Link>

            <form action={logoutAction} className="flex justify-center">
              <button
                type="submit"
                aria-label="Sair da conta"
                className="group relative flex size-10 items-center justify-center rounded-xl border border-line-subtle text-ink-muted transition-colors hover:bg-danger/15 hover:border-danger-ink/30 hover:text-danger-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action cursor-pointer"
              >
                <HiOutlineArrowRightOnRectangle size={20} />
                <div
                  role="tooltip"
                  className="pointer-events-none absolute left-full ml-3 z-50 hidden items-center rounded-lg border border-line-subtle bg-ink px-3 py-1.5 text-xs font-medium text-page shadow-xl whitespace-nowrap group-hover:flex animate-in fade-in-0 zoom-in-95 duration-150"
                >
                  Sair da conta
                </div>
              </button>
            </form>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            <Link
              href="/"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs font-medium text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink"
            >
              <span className="flex items-center gap-2">
                <HiOutlineArrowTopRightOnSquare size={17} className="shrink-0" />
                <span>Ver acervo público</span>
              </span>
              <span className="text-[10px] text-ink-muted">↗</span>
            </Link>

            <form action={logoutAction}>
              <button
                type="submit"
                className="flex w-full items-center justify-between gap-2 rounded-lg border border-line px-3 py-2 text-xs font-semibold text-ink-muted transition-colors hover:bg-danger/10 hover:border-danger-ink/30 hover:text-danger-ink cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <HiOutlineArrowRightOnRectangle size={17} className="shrink-0" />
                  <span>Sair</span>
                </span>
              </button>
            </form>
          </div>
        )}
      </div>
    </aside>
    </>
  );
}
