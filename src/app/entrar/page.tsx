import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { HiShieldCheck, HiArrowLeft, HiUserPlus } from "react-icons/hi2";
import { getTenantConfig } from "@/lib/brand/tenant";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
    title: "Acesso Restrito · Entrar",
    description: "Área de curadoria e administração do acervo digital.",
};

type Props = { searchParams: Promise<{ proximo?: string }> };

export default async function LoginPage({ searchParams }: Props) {
    const config = await getTenantConfig();
    const { proximo } = await searchParams;

    if (await getCurrentUser()) {
        redirect(proximo ?? "/admin");
    }

    return (
        <main className="relative isolate flex min-h-[calc(100vh-4rem)] items-center justify-center overflow-hidden px-4 py-12 sm:px-6">
            <div
                aria-hidden
                className="absolute inset-0 -z-20"
                style={{
                    background:
                        "linear-gradient(180deg, var(--t-hero-from) 0%, var(--t-surface-page) 75%)",
                }}
            />
            <div
                aria-hidden
                className="absolute inset-0 -z-10 opacity-50"
                style={{
                    backgroundImage: "radial-gradient(var(--t-hero-dot) 1px, transparent 1px)",
                    backgroundSize: "24px 24px",
                    maskImage:
                        "radial-gradient(ellipse 65% 60% at 50% 0%, #000 35%, transparent 100%)",
                    WebkitMaskImage:
                        "radial-gradient(ellipse 65% 60% at 50% 0%, #000 35%, transparent 100%)",
                }}
            />

            <div className="w-full max-w-md animate-in fade-in zoom-in-95 duration-200">
                <div className="rounded-card border border-line-subtle bg-raised p-6 shadow-overlay sm:p-8 backdrop-blur-sm">
                    <div className="mb-6 flex flex-col items-start gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-line-subtle bg-page px-3 py-1 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                            <HiShieldCheck className="h-4 w-4 text-action" aria-hidden="true" />
                            Área Restrita
                        </span>
                        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                            Acesso restrito
                        </h1>
                        <p className="text-sm leading-relaxed text-ink-muted">
                            Área de curadoria do{" "}
                            <strong className="font-semibold text-ink-2">
                                {config.institution.name}
                            </strong>
                            . Use as credenciais autorizadas.
                        </p>
                    </div>

                    <LoginForm next={proximo} />
                </div>

                {/* Links de Apoio & Navegação */}
                <div className="mt-6 flex flex-col items-center gap-3 text-sm text-ink-muted">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-1.5 transition-colors hover:text-ink hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action rounded-sm"
                    >
                        <HiArrowLeft className="h-4 w-4" aria-hidden="true" />
                        <span>Voltar ao acervo público</span>
                    </Link>

                    {config.features.publicRegistration && (
                        <p className="mt-1 inline-flex items-center gap-1.5 text-sm">
                            <span>Não tem conta?</span>
                            <Link
                                href="/cadastro"
                                className="inline-flex items-center gap-1 font-semibold text-action underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action rounded-sm"
                            >
                                <HiUserPlus className="h-4 w-4" aria-hidden="true" />
                                Criar conta
                            </Link>
                        </p>
                    )}
                </div>
            </div>
        </main>
    );
}
