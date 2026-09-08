import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

/** Casca do acervo público: cabeçalho da skin, conteúdo e rodapé. */
export default function PublicLayout({ children }: { children: React.ReactNode }) {
    return (
        <div className="flex min-h-screen flex-col flex-1">
            <SiteHeader />
            {/*
             * id="main-content" é o target do skip link (.a11y-skip-link em globals.css).
             * tabIndex={-1} permite que o foco seja recebido programaticamente após
             * troca de rota (useRouteChangeFocus) sem criar uma parada extra no Tab.
             */}
            <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
                {children}
            </main>
            <SiteFooter />
        </div>
    );
}
