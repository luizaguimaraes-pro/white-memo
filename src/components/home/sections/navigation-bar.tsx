import { GlobalNavbar } from '@/components/global-navbar';
import type { SectionComponent } from '@/components/home/types';

/**
 * Seção de barra de navegação personalizada configurável pelo construtor da home.
 */
export const NavigationBar: SectionComponent<'navigation-bar'> = ({ section }) => {
  const items = section.items || [];

  return (
    <div
      id={section.id}
      className={`w-full border-b border-line-subtle bg-raised ${
        section.isSticky ? 'sticky top-0 z-40 shadow-xs' : 'relative z-30'
      }`}
    >
      <div className="container-memo flex items-center justify-center">
        <GlobalNavbar navItems={items} variant="band" />
      </div>
    </div>
  );
};
