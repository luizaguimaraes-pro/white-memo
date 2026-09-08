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
        
    const { institution } = config;
    const contact = {
        email: footerBlock?.contact?.email?.trim() || config.contact?.email?.trim() || "",
        phone: footerBlock?.contact?.phone?.trim() || config.contact?.phone?.trim() || "",
        address: footerBlock?.contact?.address?.trim() || config.contact?.address?.trim() || "",
        social: (footerBlock?.contact?.social && footerBlock.contact.social.length > 0)
            ? footerBlock.contact.social
            : (config.contact?.social && config.contact.social.length > 0 ? config.contact.social : []),
    };
    const hasContact = Boolean(contact.email || contact.phone || contact.address || contact.social.length > 0);
    const year = new Date().getFullYear();

    return (
        <footer className="mt-auto border-t border-line bg-sunken/80 relative">
            {/* Linha superior de acento com gradiente da marca */}
            <div
                aria-hidden
                className="h-[2px] sm:h-[3px] w-full"
                style={{
                    background:
                        "linear-gradient(90deg, var(--t-action-primary-bg) 0%, var(--t-accent-500, var(--t-action-primary-bg)) 50%, var(--t-action-primary-bg) 100%)",
                }}
            />

            <div className="container-memo grid grid-cols-1 gap-8 py-8 sm:py-10 md:grid-cols-12 md:gap-8 items-start">
                <div className="space-y-3 md:col-span-5 lg:col-span-5">
                    <Logo compact className="!h-8 sm:!h-9 !max-h-9 !max-w-[200px]" />
                    {institution.tagline && (
                        <p className="max-w-sm text-xs sm:text-sm leading-relaxed text-ink-2 font-normal">
                            {institution.tagline}
                        </p>
                    )}
                    {institution.organization && (
                        <p className="text-[11px] text-ink-muted uppercase tracking-wider font-semibold">
                            {institution.organization}
                        </p>
                    )}
                </div>

                {navigation.length > 0 && (
                    <nav aria-label="Navegação do rodapé" className="md:col-span-3 lg:col-span-3">
                        <h2 className="text-xs font-bold tracking-wider text-action uppercase mb-2.5 flex items-center gap-2">
                            <span className="size-1.5 rounded-full bg-action" />
                            {vocabulary.archive.one}
                        </h2>
                        <ul className="space-y-2 text-xs sm:text-sm">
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
                )}

                {hasContact && (
                    <div className="md:col-span-4 lg:col-span-4">
                        <h2 className="text-xs font-bold tracking-wider text-action uppercase mb-2.5 flex items-center gap-2">
                            <span className="size-1.5 rounded-full bg-action" />
                            Contato & Endereço
                        </h2>
                        <ul className="space-y-2 text-xs sm:text-sm text-ink-2 font-medium">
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
                                <li className="text-[11px] sm:text-xs text-ink-muted leading-relaxed font-normal">
                                    {contact.address}
                                </li>
                            )}
                        </ul>
                        {contact.social.length > 0 && (
                            <ul className="mt-3 flex flex-wrap gap-2 text-xs">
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
                                                className="flex items-center justify-center rounded-full bg-surface-2 p-2 text-ink-2 transition-colors hover:bg-action hover:text-on-action shadow-2xs"
                                            >
                                                {Icon ? <Icon size={16} /> : network.label}
                                            </a>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </div>
                )}
            </div>

            <div className="border-t border-line-subtle bg-raised/50">
                <div className="container-memo flex flex-wrap items-center justify-between gap-3 py-3.5 sm:py-4 text-xs text-ink-muted">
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
