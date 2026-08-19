import Link from 'next/link';
import { GlobalNavbar } from '@/components/global-navbar';
import { Logo } from '@/components/logo';
import { CollapsibleBrandSection } from '@/components/collapsible-brand-section';
import type { SectionComponent } from '@/components/home/types';

/**
 * Seção de barra de navegação personalizada configurável pelo construtor da home.
 */
export const NavigationBar: SectionComponent<'navigation-bar'> = ({ section }) => {
  const items = section.items && section.items.length > 0 ? section.items : [];

  return (
    <div
      id={section.id}
      className={`w-full ${
        section.isSticky ? 'sticky top-0 z-40 shadow-xs' : 'relative z-30'
      }`}
    >
      <CollapsibleBrandSection>
        <div className="container-memo flex items-center justify-center py-6">
          <Link href="/" aria-label="Início">
            <Logo />
          </Link>
        </div>
      </CollapsibleBrandSection>

      <div className="border-b border-line-subtle bg-raised/95 backdrop-blur supports-[backdrop-filter]:bg-raised/85 shadow-xs">
        <div className="container-memo flex items-center justify-center">
          <GlobalNavbar navItems={items} variant="band" />
        </div>
      </div>
    </div>
  );
};
