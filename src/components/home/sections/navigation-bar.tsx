import { NavigationBarClient } from './navigation-bar-client';
import { Logo } from '@/components/logo';
import type { SectionComponent } from '@/components/home/types';

/**
 * Seção de barra de navegação personalizada configurável pelo construtor da home.
 */
export const NavigationBar: SectionComponent<'navigation-bar'> = async ({ section }) => {
  const isSticky = section.isSticky !== false;
  const showLogo = section.showLogo !== false;
  const items = section.items && section.items.length > 0 ? section.items : [];
  // Sanitiza o ID removendo barras ou cerquilhas caso o usuário tenha digitado "/inicio" ou "#inicio"
  const cleanId = section.id ? section.id.replace(/^[/\\#]+/, '').trim() : undefined;

  const logoNode = section.logoUrl ? null : await Logo({ className: '!h-18 md:!h-20 !max-h-20 !max-w-[450px]' });
  const compactLogoNode = section.logoUrl ? null : await Logo({ compact: true, className: '!h-10 !max-h-10' });

  return (
    <div id={cleanId} className={cleanId ? 'scroll-mt-24 md:scroll-mt-28' : undefined}>
      <NavigationBarClient
        id={cleanId}
        isSticky={isSticky}
        showLogo={showLogo}
        items={items}
        customLogoUrl={section.logoUrl}
        logo={logoNode}
        compactLogo={compactLogoNode}
      />
    </div>
  );
};
