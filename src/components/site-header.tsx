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
import { GlobalNavbar } from '@/components/global-navbar';
import { CollapsibleBrandSection } from '@/components/collapsible-brand-section';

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

      <div className="border-b border-line-subtle bg-raised/95 backdrop-blur-xl supports-[backdrop-filter]:bg-raised/85 shadow-xs relative">
        <div className="container-memo flex h-20 items-center gap-4 md:h-24 md:gap-6">
          {/* Logo do Centro de Memória */}
          <Link href="/" className="min-w-0 shrink-0" aria-label={`${config.institution.name} — início`}>
            <Logo />
          </Link>

          <GlobalNavbar navItems={navigation} variant="clean" />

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
      </div>
    </header>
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
  const editorial = skin.layout.hero !== 'compact';

  return (
    <header className={sticky ? 'sticky top-0 z-40 shadow-xs' : 'relative z-40'}>
      <div className="bg-action text-on-action shadow-xs py-3 md:py-4 relative z-10">
        <div className="container-memo flex items-center gap-4 md:gap-6 min-h-[64px] md:min-h-[72px]">
          <Link href="/" className="min-w-0 shrink-0" aria-label={`${config.institution.name} — início`}>
            <Logo tone="on-action" className="!h-12 md:!h-16 lg:!h-20 !max-h-20 !max-w-[340px] md:!max-w-[440px]" />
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
          
          <div className="lg:hidden flex items-center shrink-0 border-l border-white/20 pl-4 ml-2">
            <button
              id="mobile-nav-trigger-band"
              className="text-on-action p-2"
            >
               {/* Isso será substituído por react state ou deixaremos o navbar lidar com isso renderizando nele.
                   Para manter limpo, vamos renderizar o GlobalNavbar que já tem seu próprio trigger.*/}
            </button>
          </div>
          {/* Para Band, o menu mobile trigger deve ser branco pois o fundo é bg-action. Vamos injetar um className via props ou apenas renderizar GlobalNavbar */}
          <div className="lg:hidden shrink-0 pl-2">
            <GlobalNavbar navItems={navigation} variant="band" />
          </div>
        </div>
      </div>

      {editorial && (
        <CollapsibleBrandSection>
          <div className="container-memo flex items-center justify-center py-6">
            <Link href="/" aria-label="Início">
              <Logo />
            </Link>
          </div>
        </CollapsibleBrandSection>
      )}

      <div className="border-b border-line-subtle bg-raised/95 backdrop-blur supports-[backdrop-filter]:bg-raised/85 shadow-xs relative hidden lg:block">
        <div className="container-memo">
          <GlobalNavbar navItems={navigation} variant="band" />
        </div>
      </div>
    </header>
  );
}
