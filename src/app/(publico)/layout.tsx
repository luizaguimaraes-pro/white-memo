import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';

/** Casca do acervo público: cabeçalho da skin, conteúdo e rodapé. */
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* Salto para o conteúdo — navegação por teclado e leitor de tela. */}
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-3 focus:rounded-sm focus:bg-action focus:px-4 focus:py-2 focus:text-on-action"
      >
        Ir para o conteúdo
      </a>
      <SiteHeader />
      <main id="conteudo" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
