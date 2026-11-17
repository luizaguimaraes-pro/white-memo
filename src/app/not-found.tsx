import Link from "next/link";
import { HiMagnifyingGlass, HiArrowLeft } from "react-icons/hi2";
import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Página não encontrada",
    robots: { index: false, follow: false },
};

export default function NotFound() {
    return (
        <div className="flex min-h-[100dvh] flex-col items-center bg-page px-4 sm:px-6 py-10 sm:py-12 lg:px-8">
            <div className="flex flex-1 flex-col items-center justify-center text-center max-w-2xl mx-auto w-full min-w-0">
                <div className="space-y-4 sm:space-y-6">
                    <h1 className="text-7xl sm:text-9xl font-display font-bold tracking-tighter text-ink-muted/30 select-none">
                        404
                    </h1>

                    <div className="space-y-3 sm:space-y-4">
                        <h2 className="text-2xl sm:text-3xl md:text-4xl font-display font-semibold tracking-tight text-ink">
                            Acervo não encontrado
                        </h2>
                        <p className="text-base sm:text-lg text-ink-2 leading-relaxed">
                            O documento, coleção ou página que você tentou acessar não existe, foi
                            arquivado ou você não possui permissão de leitura.
                        </p>
                    </div>
                </div>

                <div className="mt-12 flex flex-col gap-4 sm:flex-row sm:items-center w-full sm:w-auto">
                    <Link
                        href="/"
                        className="inline-flex h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-pill bg-action px-8 text-base font-semibold text-on-action transition-all hover:bg-action-hover hover:-translate-y-0.5 active:translate-y-0 shadow-sm"
                    >
                        <HiArrowLeft className="size-4" aria-hidden="true" />
                        Voltar ao início
                    </Link>

                    <Link
                        href="/busca"
                        className="inline-flex h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-pill border border-line-strong bg-transparent px-8 text-base font-semibold text-ink transition-all hover:bg-surface-2-hover hover:border-ink/20"
                    >
                        <HiMagnifyingGlass className="size-4" aria-hidden="true" />
                        Buscar no acervo
                    </Link>
                </div>
            </div>
        </div>
    );
}
