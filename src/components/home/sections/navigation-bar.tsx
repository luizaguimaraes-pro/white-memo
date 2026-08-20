import { NavigationBarClient } from './navigation-bar-client';
import { Logo } from '@/components/logo';
import type { SectionComponent } from '@/components/home/types';

/**
 * Seção de barra de navegação personalizada configurável pelo construtor da home.
 */
export const NavigationBar: SectionComponent<'navigation-bar'> = ({ section }) => {
  const isSticky = section.isSticky !== false;
  const showLogo = section.showLogo !== false;
  const items = section.items && section.items.length > 0 ? section.items : [];

  return (
    <NavigationBarClient
      id={section.id}
      isSticky={isSticky}
      showLogo={showLogo}
      items={items}
      logo={<Logo />}
      compactLogo={<Logo compact />}
    />
  );
};
