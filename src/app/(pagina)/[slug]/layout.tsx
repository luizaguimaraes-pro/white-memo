import { getPageBySlug } from '@/lib/pages';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';

interface PaginaLayoutProps {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}

/**
 * Layout para páginas personalizáveis montadas no painel.
 *
 * Consulta a página via `getPageBySlug` (cacheado com `cache()`) e renderiza
 * o cabeçalho e rodapé globais somente se `hideSiteChrome` for false.
 */
export default async function PaginaLayout({ children, params }: PaginaLayoutProps) {
  const { slug } = await params;
  const page = await getPageBySlug(slug);
  const hideChrome = page?.hideSiteChrome ?? false;

  return (
    <div className="flex min-h-screen flex-col flex-1">
      {!hideChrome && <SiteHeader />}
      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      {!hideChrome && <SiteFooter />}
    </div>
  );
}
