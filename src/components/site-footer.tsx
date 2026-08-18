import Link from "next/link";
import { getTenantConfig, getTenantVocabulary } from "@/lib/brand/tenant";
import { getDynamicNavigation } from "@/lib/queries";
import { Logo } from "@/components/logo";

export async function SiteFooter() {
    const config = await getTenantConfig();
    const vocabulary = await getTenantVocabulary();
    const dynamicNav = await getDynamicNavigation();
    const navigation = dynamicNav.length > 0 ? dynamicNav : config.navigation;
    const { institution, contact, features } = config;
    const year = new Date().getFullYear();

    return (
        <footer className="mt-section border-t border-line bg-sunken/80 relative">
            {/* Linha superior de acento com gradiente da marca */}
            <div
                aria-hidden
                className="h-[4px] w-full"
                style={{
                    background:
                        "linear-gradient(90deg, var(--t-action-primary-bg) 0%, var(--t-accent-500, var(--t-action-primary-bg)) 50%, var(--t-action-primary-bg) 100%)",
                }}
            />

            <div className="container-memo grid gap-8 py-14 md:grid-cols-[1.5fr_1fr_1fr]">
                <div className="space-y-4">
                    <Logo />
                    <p className="max-w-sm text-sm leading-relaxed text-ink-2 font-medium">
                        {institution.tagline}
                    </p>
                    {institution.organization && (
                        <p className="text-xs text-ink-muted uppercase tracking-wider font-semibold">
                            {institution.organization}
                        </p>
                    )}
                </div>

                <nav aria-label="Navegação do rodapé">
                    <h2 className="text-xs font-bold tracking-wider text-action uppercase mb-3 flex items-center gap-2">
                        <span className="size-1.5 rounded-full bg-action" />
                        {vocabulary.archive.one}
                    </h2>
                    <ul className="space-y-2.5 text-sm">
                        {navigation.slice(0, 6).map((item) => (
                            <li key={item.href + item.label}>
                                <Link
                                    href={item.href}
                                    className="text-ink-2 font-medium transition-colors hover:text-link"
                                >
                                    {item.label}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </nav>

                <div>
                    <h2 className="text-xs font-bold tracking-wider text-action uppercase mb-3 flex items-center gap-2">
                        <span className="size-1.5 rounded-full bg-action" />
                        Contato & Endereço
                    </h2>
                    <ul className="space-y-2.5 text-sm text-ink-2 font-medium">
                        {contact.email && (
                            <li>
                                <a
                                    href={`mailto:${contact.email}`}
                                    className="transition-colors hover:text-link underline-offset-4 hover:underline"
                                >
                                    {contact.email}
                                </a>
                            </li>
                        )}
                        {contact.phone && <li>{contact.phone}</li>}
                        {contact.address && (
                            <li className="text-xs text-ink-muted leading-relaxed">
                                {contact.address}
                            </li>
                        )}
                    </ul>
                    {contact.social && contact.social.length > 0 && (
                        <ul className="mt-4 flex flex-wrap gap-2.5 text-xs">
                            {contact.social.map((network) => (
                                <li key={network.href}>
                                    <a
                                        href={network.href}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="rounded-pill border border-line bg-raised px-3 py-1 font-semibold text-ink-2 transition-colors hover:border-focus hover:text-link shadow-2xs"
                                    >
                                        {network.label}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>

            <div className="border-t border-line-subtle bg-raised/50">
                <div className="container-memo flex flex-wrap items-center justify-between gap-3 py-5 text-xs text-ink-muted">
                    <p>
                        © {year}{" "}
                        {institution.legalName ?? institution.organization ?? institution.name}.
                        Todos os direitos reservados.
                    </p>
                    <div className="flex flex-wrap items-center gap-4">
                        <Link href="/acessibilidade" className="transition-colors hover:text-link">
                            Acessibilidade
                        </Link>
                        <Link href="/privacidade" className="transition-colors hover:text-link">
                            Privacidade
                        </Link>
                    </div>
                </div>
            </div>
        </footer>
    );
}
