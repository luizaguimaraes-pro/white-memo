import Link from 'next/link';
import { Suspense } from 'react';
import { getTenantConfig, getTenantSkin } from '@/lib/brand/tenant';
import { getDynamicNavigation } from '@/lib/queries';
import { Logo } from '@/components/logo';
import { SearchBar } from '@/components/search-bar';
import type { NavItem } from '@/lib/brand/contract';
import { getCurrentUser, CAN_EDIT } from '@/lib/auth';
import { logout } from '@/app/entrar/actions';
import { LogOut } from 'lucide-react';
import type { User } from '@/generated/prisma';

/**
 * Cabeçalho. A estrutura vem da skin, não da marca.
 *
 * Um arquivo público quer a faixa institucional na cor do órgão — é a convenção
 * do setor e o comprador espera vê-la. Um instituto contemporâneo quer uma linha
 * só, clara, com a navegação respirando. Trocar apenas a cor não faria os dois
 * parecerem produtos diferentes, que é o risco central de um white label.
 */
export async function SiteHeader() {
  const config = await getTenantConfig();
  const skin = await getTenantSkin();
  const user = await getCurrentUser();
  const dynamicNav = await getDynamicNavigation();
  const navigation = dynamicNav.length > 0 ? dynamicNav : config.navigation;
  const headerStyle = (config.brand as { headerStyle?: 'band' | 'clean' })?.headerStyle ?? skin.layout.header;
  return headerStyle === 'clean'
    ? <CleanHeader config={config} skin={skin} user={user} navigation={navigation} />
    : <BandHeader config={config} skin={skin} user={user} navigation={navigation} />;
}

/* ── Variante clara — uma linha, marca à esquerda, navegação à direita ── */

function CleanHeader({
  config,
  skin,
  user,
  navigation,
}: {
  config: import('@/lib/brand/contract').MemoriaConfig;
  skin: import('@/lib/brand/skins').SkinPreset;
  user: User | null;
  navigation: NavItem[];
}) {
  const sticky = skin.layout.headerBehavior === 'sticky';

  return (
    <header className={sticky ? 'sticky top-0 z-40' : 'relative z-40'}>
      {/*
        Fio de marca institucional no topo com gradiente sutil.
      */}
      <div
        aria-hidden
        className="h-[4px] w-full"
        style={{
          background:
            'linear-gradient(90deg, var(--t-action-primary-bg) 0%, var(--t-accent-500, var(--t-action-primary-bg)) 50%, var(--t-action-primary-bg) 100%)',
        }}
      />

      <div className="border-b border-line-subtle bg-raised/95 backdrop-blur-xl supports-[backdrop-filter]:bg-raised/85 shadow-xs">
        <div className="container-memo flex h-20 items-center gap-4 md:h-24 md:gap-6">
          {/* Logo do Centro de Memória */}
          <Link href="/" className="min-w-0" aria-label={`${config.institution.name} — início`}>
            <Logo />
          </Link>

          <nav aria-label="Navegação principal" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {navigation.map((entry) => (
                <CleanNavEntry key={entry.href + entry.label} item={entry} />
              ))}
            </ul>
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-3">
            <div className="hidden w-56 xl:block">
              <Suspense fallback={null}>
                <SearchBar size="sm" placeholder="Pesquisar…" />
              </Suspense>
            </div>
            {user ? (
              <div className="flex items-center gap-3">
                <span className="hidden text-sm font-semibold text-ink-2 md:inline-block">
                  {user.name}
                </span>
                {CAN_EDIT.includes(user.role) && (
                  <Link
                    href="/admin"
                    className="rounded-pill border border-line px-4 py-2 text-sm font-semibold text-ink-2 transition-colors hover:bg-surface-2-hover hover:text-ink"
                  >
                    Painel
                  </Link>
                )}
                <form action={logout}>
                  <button
                    type="submit"
                    className="flex items-center gap-1.5 rounded-pill bg-action px-4 py-2 text-sm font-semibold text-on-action transition-all hover:bg-action-hover shadow-xs hover:shadow-md"
                  >
                    <LogOut size={14} />
                    Sair
                  </button>
                </form>
              </div>
            ) : (
              <>
                {config.features.publicRegistration && (
                  <Link
                    href="/cadastro"
                    className="hidden rounded-pill border border-line px-4 py-2 text-sm font-semibold text-ink-2 transition-colors hover:bg-surface-2-hover sm:inline-block"
                  >
                    Criar conta
                  </Link>
                )}
                <Link
                  href="/entrar"
                  className="rounded-pill bg-action px-4 py-2 text-sm font-semibold text-on-action transition-all hover:bg-action-hover shadow-xs hover:shadow-md"
                >
                  Entrar
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Abaixo de lg a navegação desce para uma faixa rolável própria. */}
        <nav aria-label="Navegação principal" className="lg:hidden">
          <ul className="carousel-track container-memo flex items-center gap-1 overflow-x-auto pb-2">
            {navigation.map((entry) => (
              <li key={entry.href + entry.label} className="shrink-0">
                <Link
                  href={entry.href}
                  className="block rounded-pill px-3 py-1.5 text-sm font-medium whitespace-nowrap text-ink-2 hover:text-ink"
                >
                  {entry.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}

function CleanNavEntry({ item }: { item: NavItem }) {
  const hasChildren = Boolean(item.children?.length);

  return (
    <li className="group relative">
      <Link
        href={item.href}
        target={item.external ? '_blank' : undefined}
        rel={item.external ? 'noreferrer' : undefined}
        className="flex items-center gap-1.5 rounded-pill px-3.5 py-2 text-sm font-semibold whitespace-nowrap text-ink-2 transition-all hover:bg-brand-soft hover:text-action"
      >
        {item.label}
        {hasChildren && (
          <svg
            aria-hidden
            viewBox="0 0 20 20"
            className="size-3.5 opacity-60 transition-transform group-hover:rotate-180"
            fill="currentColor"
          >
            <path d="M5.5 7.5 10 12l4.5-4.5z" />
          </svg>
        )}
      </Link>
      {hasChildren && <Dropdown items={item.children!} />}
    </li>
  );
}

/* ── Variante institucional — faixa na cor da marca ── */

function BandHeader({
  config,
  skin,
  user,
  navigation,
}: {
  config: import('@/lib/brand/contract').MemoriaConfig;
  skin: import('@/lib/brand/skins').SkinPreset;
  user: User | null;
  navigation: NavItem[];
}) {
  const sticky = skin.layout.headerBehavior === 'sticky';

  return (
    <header className={sticky ? 'sticky top-0 z-40 shadow-xs' : 'relative z-40'}>
      <div className="bg-action text-on-action shadow-xs py-3">
        <div className="container-memo flex items-center gap-4">
          <Link href="/" className="min-w-0" aria-label={`${config.institution.name} — início`}>
            <Logo tone="on-action" />
          </Link>
          <div className="ml-auto hidden w-full max-w-sm md:block">
            <Suspense fallback={null}>
              <SearchBar size="sm" placeholder="Pesquisar…" />
            </Suspense>
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-3 md:ml-0">
            {user ? (
              <div className="flex items-center gap-3">
                <span className="hidden text-sm font-semibold opacity-90 md:inline-block">{user.name}</span>
                {CAN_EDIT.includes(user.role) && (
                  <Link
                    href="/admin"
                    className="rounded-pill bg-white/15 px-3.5 py-1 text-sm font-semibold transition-colors hover:bg-white/25"
                  >
                    Painel
                  </Link>
                )}
                <form action={logout}>
                  <button
                    type="submit"
                    className="flex items-center gap-1 rounded-pill bg-white/15 px-3.5 py-1 text-sm font-semibold transition-colors hover:bg-white/25"
                  >
                    <LogOut size={14} />
                    Sair
                  </button>
                </form>
              </div>
            ) : (
              <>
                {config.features.publicRegistration && (
                  <Link href="/cadastro" className="text-sm font-semibold underline-offset-4 hover:underline">
                    Criar conta
                  </Link>
                )}
                <Link
                  href="/entrar"
                  className="rounded-pill bg-white px-4 py-1.5 text-sm font-semibold text-action transition-all hover:bg-white/90 shadow-2xs"
                >
                  Entrar
                </Link>
              </>
            )}
          </div>
        </div>
      </div>

      <nav
        aria-label="Navegação principal"
        className="border-b border-line-subtle bg-raised/95 backdrop-blur supports-[backdrop-filter]:bg-raised/85 shadow-xs"
      >
        <ul className="carousel-track container-memo flex items-stretch gap-1 overflow-x-auto">
          {navigation.map((entry) => (
            <BandNavEntry key={entry.href + entry.label} item={entry} />
          ))}
        </ul>
      </nav>
    </header>
  );
}

function BandNavEntry({ item }: { item: NavItem }) {
  const hasChildren = Boolean(item.children?.length);

  return (
    <li className="group relative shrink-0">
      <Link
        href={item.href}
        target={item.external ? '_blank' : undefined}
        rel={item.external ? 'noreferrer' : undefined}
        className="flex items-center gap-1.5 px-4 py-4 text-sm font-semibold tracking-wide whitespace-nowrap text-ink-2 uppercase transition-colors hover:text-link"
      >
        {item.label}
        {hasChildren && (
          <svg aria-hidden viewBox="0 0 20 20" className="size-3.5" fill="currentColor">
            <path d="M5.5 7.5 10 12l4.5-4.5z" />
          </svg>
        )}
      </Link>
      {hasChildren && <Dropdown items={item.children!} />}
    </li>
  );
}

/** Submenu compartilhado pelas duas variantes. */
function Dropdown({ items }: { items: NavItem[] }) {
  return (
    <ul className="invisible absolute top-full left-0 z-50 min-w-60 translate-y-1 rounded-card border border-line-subtle bg-raised p-1.5 opacity-0 shadow-overlay transition-all group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
      {items.map((child) => (
        <li key={child.href + child.label}>
          <Link
            href={child.href}
            className="block rounded-sm px-3 py-2 text-sm text-ink-2 transition-colors hover:bg-surface-2-hover hover:text-ink"
          >
            {child.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
