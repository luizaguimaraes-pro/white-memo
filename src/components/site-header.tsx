import Link from 'next/link';
import Image from 'next/image';
import { getCurrentUser, CAN_EDIT } from '@/lib/auth';
import { logout } from '@/app/entrar/actions';
import { HiArrowRightOnRectangle, HiMagnifyingGlass, HiUser } from 'react-icons/hi2';
import { GlobalNavbar } from '@/components/global-navbar';
import { HomeLogoLink } from '@/components/home-logo-link';
import { SiteHeaderSecondaryNav } from '@/components/site-header-secondary-nav';
import { getTenantConfig } from '@/lib/brand/tenant';
import { getPortalCustomConfig } from '@/lib/brand/portal-config';
import { getSystemSetting } from '@/lib/system-settings';
import { getDynamicNavigation } from '@/lib/queries';
import type { HomeSection, NavItem } from '@/lib/brand/contract';

export async function SiteHeader() {
  const [user, tenantConfig, portalConfig, dynamicNav, savedHomeSections] = await Promise.all([
    getCurrentUser(),
    getTenantConfig(),
    getPortalCustomConfig(),
    getDynamicNavigation(),
    getSystemSetting<HomeSection[]>('home_sections'),
  ]);

  const activeHomeSections = savedHomeSections ?? tenantConfig.home;
  const hasHomeNavigationBarBlock =
    Array.isArray(activeHomeSections) &&
    activeHomeSections.some((s) => s && s.type === 'navigation-bar');

  const brandName =
    portalConfig.header?.brandName ||
    tenantConfig.institution.organization ||
    tenantConfig.institution.name;
  const logoUrl =
    portalConfig.header?.logoUrl ||
    tenantConfig.brand.logo?.headerDark?.src ||
    tenantConfig.brand.logo?.header?.src ||
    '/logo.png';
  const centerLogoUrl =
    portalConfig.header?.centerLogoUrl ||
    tenantConfig.brand.logo?.header?.src ||
    tenantConfig.brand.logo?.mark?.src ||
    '/centro-de-memoria-logo.png';
  const centerLogoAlt = portalConfig.header?.centerLogoAlt || tenantConfig.institution.name;
  const navItems: NavItem[] =
    portalConfig.header?.navigation && portalConfig.header.navigation.length > 0
      ? portalConfig.header.navigation
      : dynamicNav.length > 0
        ? dynamicNav
        : tenantConfig.navigation;

  return (
    <header className="sticky top-0 z-50 flex flex-col shadow-md">
      {/* ── 1. Faixa Superior Institucional ── */}
      <div className="relative z-20 border-b border-[#b30009] bg-[#E5171E] text-white">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-y-2 gap-x-4 px-4 py-2.5 sm:px-6 md:py-3 lg:px-8">
          {/* Logotipo Institucional */}
          <HomeLogoLink className="group flex min-w-0 shrink-0 items-center" ariaLabel={`${brandName} — início`}>
            <Image
              src={logoUrl}
              alt={brandName}
              width={220}
              height={55}
              unoptimized
              priority
              className="h-8 sm:h-11 md:h-12 w-auto max-w-[165px] sm:max-w-none opacity-95 brightness-0 invert transition-opacity group-hover:opacity-100 object-contain"
            />
          </HomeLogoLink>

          {/* Campo de Pesquisa em formato pílula */}
          <div className="order-last basis-full sm:order-none sm:basis-auto sm:flex-1 sm:max-w-md sm:mx-4">
            <form action="/busca" method="GET" className="relative flex items-center w-full">
              <HiMagnifyingGlass className="absolute left-3.5 h-4 w-4 text-gray-500 pointer-events-none" />
              <input
                type="search"
                name="q"
                placeholder="Pesquisar..."
                aria-label="Pesquisar no acervo"
                className="w-full h-9 pl-10 pr-4 rounded-full bg-white text-gray-800 text-sm placeholder:text-gray-500 shadow-inner focus:outline-none focus:ring-2 focus:ring-white/40"
              />
            </form>
          </div>

          {/* Área de Autenticação / Painel */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {user ? (
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-white/20 text-white font-bold text-xs">
                    <HiUser className="h-4 w-4" />
                  </div>
                  <span className="hidden text-xs sm:text-sm font-bold text-white sm:inline">
                    Olá, {user.name ? user.name.split(' ')[0] : 'Admin'}
                  </span>
                  {CAN_EDIT.includes(user.role) && (
                    <Link
                      href="/admin"
                      className="rounded-full bg-white/20 px-2.5 sm:px-3 py-1 text-[10px] sm:text-xs font-bold text-white uppercase tracking-wider transition-colors hover:bg-white/30"
                    >
                      PAINEL
                    </Link>
                  )}
                </div>
                <form action={logout}>
                  <button
                    type="submit"
                    className="flex items-center gap-1 text-xs sm:text-sm font-semibold text-white/90 hover:text-white transition-colors cursor-pointer"
                    title="Sair"
                  >
                    <HiArrowRightOnRectangle className="h-4 w-4" />
                    <span className="hidden sm:inline">Sair</span>
                  </button>
                </form>
              </div>
            ) : (
              <Link
                href="/entrar"
                className="flex items-center gap-1 rounded-full bg-white px-4 py-1.5 text-xs sm:text-sm font-bold text-[#E5171E] shadow-sm transition-colors hover:bg-gray-100"
              >
                <span>Entrar</span>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* ── 2. Faixa Branca: Logotipo Central + Menu de Navegação (Apenas na Home, quando não houver bloco navigation-bar dedicado) ── */}
      {!hasHomeNavigationBarBlock && (
        <SiteHeaderSecondaryNav>
          <div className="relative z-10 flex w-full flex-col bg-white">
            <div className="hidden lg:flex w-full items-center justify-center py-4 bg-white">
              <HomeLogoLink ariaLabel={`${centerLogoAlt} — início`} className="transition-transform hover:scale-[1.01]">
                <Image
                  src={centerLogoUrl}
                  alt={centerLogoAlt}
                  width={480}
                  height={110}
                  unoptimized
                  priority
                  className="h-[75px] w-auto object-contain"
                />
              </HomeLogoLink>
            </div>

            <div className="w-full border-t border-b border-[#eaeaea] bg-[#f8f9fa]">
              <div className="mx-auto flex w-full max-w-7xl items-center justify-center px-4">
                <GlobalNavbar
                  navItems={navItems}
                  variant="band"
                  mobileLogo={
                    <HomeLogoLink ariaLabel={`${centerLogoAlt} — início`} className="flex min-w-0 items-center">
                      <Image
                        src={centerLogoUrl}
                        alt={centerLogoAlt}
                        width={220}
                        height={50}
                        unoptimized
                        className="h-8 sm:h-9 w-auto max-w-[200px] sm:max-w-[240px] object-contain"
                      />
                    </HomeLogoLink>
                  }
                />
              </div>
            </div>
          </div>
        </SiteHeaderSecondaryNav>
      )}
    </header>
  );
}
