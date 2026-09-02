import Link from "next/link";
import { getTenantConfig, getTenantVocabulary } from "@/lib/brand/tenant";
import { getDynamicNavigation } from "@/lib/queries";
import { getSystemSetting } from "@/lib/system-settings";
import type { HomeSection } from "@/lib/brand/contract";
import { Logo } from "@/components/logo";

function normalizeHref(href: string): string {
    if (!href) return "/";
    if (
        href.startsWith("/") ||
        href.startsWith("http://") ||
        href.startsWith("https://") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        href.startsWith("#")
    ) {
        return href;
    }
    return `/#${href}`;
}

export async function SiteFooter() {
    const config = await getTenantConfig();
    const vocabulary = await getTenantVocabulary();
    const dynamicNav = await getDynamicNavigation();
    
    const dynamicSections = await getSystemSetting<HomeSection[]>('home_sections');
    const homeSections = dynamicSections ?? config.home;
    const footerBlock = homeSections.find((s): s is Extract<typeof s, { type: 'footer' }> => s.type === 'footer');

    const navigation = footerBlock?.navigation && footerBlock.navigation.length > 0
        ? footerBlock.navigation
        : (dynamicNav.length > 0 ? dynamicNav : config.navigation);
        
    const { institution, features } = config;
    const contact = footerBlock?.contact || config.contact;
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
                                    href={normalizeHref(item.href)}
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
                            {contact.social.map((network) => {
                                const labelLower = network.label.toLowerCase();
                                let Icon = null;
                                if (labelLower.includes('facebook')) Icon = Facebook;
                                else if (labelLower.includes('instagram')) Icon = Instagram;
                                else if (labelLower.includes('x') || labelLower.includes('twitter')) Icon = Twitter;

                                return (
                                    <li key={network.href}>
                                        <a
                                            href={network.href}
                                            target="_blank"
                                            rel="noreferrer"
                                            aria-label={network.label}
                                            className="flex items-center justify-center rounded-full bg-surface-2 p-2.5 text-ink-2 transition-colors hover:bg-action hover:text-on-action shadow-2xs"
                                        >
                                            {Icon ? <Icon size={18} /> : network.label}
                                        </a>
                                    </li>
                                );
                            })}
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

function Facebook(props: React.SVGProps<SVGSVGElement> & { size?: number }) {
    return (
        <svg
            {...props}
            xmlns="http://www.w3.org/2000/svg"
            width={props.size || 24}
            height={props.size || 24}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
        </svg>
    );
}

function Instagram(props: React.SVGProps<SVGSVGElement> & { size?: number }) {
    return (
        <svg
            {...props}
            xmlns="http://www.w3.org/2000/svg"
            width={props.size || 24}
            height={props.size || 24}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
            <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
            <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
        </svg>
    );
}

function Twitter(props: React.SVGProps<SVGSVGElement> & { size?: number }) {
    return (
        <svg
            {...props}
            xmlns="http://www.w3.org/2000/svg"
            width={props.size || 24}
            height={props.size || 24}
            viewBox="0 0 24 24"
            fill="currentColor"
            stroke="none"
        >
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
    );
}
