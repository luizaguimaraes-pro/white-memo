import Image from "next/image";
import { getTenantConfig } from "@/lib/brand/tenant";

type Tone = "on-action" | "on-page";

/**
 * Marca do cliente (Header, Footer e Painel Administrativo).
 *
 * Exibe a imagem completa da logo com proporções naturais (object-contain),
 * sem cortar em formato de avatar/perfil ou limitar a uma caixa quadrada.
 * Caso nenhuma logo em imagem tenha sido configurada, compõe um lockup
 * tipográfico com o monograma/iniciais e o nome da instituição.
 */
export async function Logo({
    tone = "on-page",
    compact = false,
    className = "",
}: {
    tone?: Tone;
    compact?: boolean;
    className?: string;
}) {
    const config = await getTenantConfig();
    const { institution, brand } = config;

    // Prioridade da imagem de marca: headerDark (se tom escuro) -> header -> mark
    const source =
        tone === "on-action"
            ? (brand.logo?.headerDark ?? brand.logo?.header ?? brand.logo?.mark)
            : (brand.logo?.header ?? brand.logo?.mark);

    if (source?.src) {
        const isDarkBackground = tone === "on-action";
        const isDedicatedDarkLogo = Boolean(brand.logo?.headerDark?.src);

        const imageElement = (
            <Image
                src={source.src}
                alt={source.alt || institution.name}
                width={source.width ?? 600}
                height={source.height ?? 160}
                unoptimized
                priority
                className={`w-auto object-contain transition-opacity duration-150 hover:opacity-95 ${
                    compact
                        ? "h-9 md:h-10 max-h-10 max-w-[220px]"
                        : "h-12 md:h-14 lg:h-16 max-h-16 max-w-[300px] md:max-w-[380px]"
                } ${className}`}
            />
        );

        if (isDarkBackground && !isDedicatedDarkLogo) {
            return (
                <div className="inline-flex items-center rounded-lg bg-white/95 px-3 py-1 shadow-2xs">
                    {imageElement}
                </div>
            );
        }

        return imageElement;
    }

    const inkClass = tone === "on-action" ? "text-on-action" : "text-ink";
    const mutedClass = tone === "on-action" ? "text-on-action/75" : "text-ink-muted";

    return (
        // `min-w-0` no conjunto e `truncate` no texto: sem os dois, o nome da
        // instituição não cede espaço nenhum e empurra o que vem depois para fora
        // da tela em telefone.
        <span className={`flex min-w-0 items-center gap-3 ${className}`}>
            <span
                aria-hidden
                className="grid size-11 shrink-0 place-items-center rounded-[12px] text-base font-bold tracking-tight text-on-action"
                style={
                    tone === "on-action"
                        ? {
                              background:
                                  "color-mix(in oklab, var(--t-text-on-action) 18%, transparent)",
                          }
                        : {
                              background: "var(--t-action-primary-bg)",
                              boxShadow: "0 1px 2px rgb(0 0 0 / 0.12)",
                          }
                }
            >
                {initials(institution.name)}
            </span>
            <span className="flex min-w-0 flex-col leading-tight">
                <span
                    className={`font-display truncate text-[15px] font-bold tracking-tight ${inkClass}`}
                >
                    {compact ? institution.shortName : institution.name}
                </span>
                {!compact && (
                    <span
                        className={`hidden truncate text-[11px] font-medium tracking-wide uppercase sm:block ${mutedClass}`}
                    >
                        {institution.organization}
                    </span>
                )}
            </span>
        </span>
    );
}

function initials(name: string): string {
    const words = name
        .split(/\s+/)
        .filter(
            (word) =>
                word.length > 2 && !["de", "da", "do", "dos", "das"].includes(word.toLowerCase()),
        );
    return words
        .slice(0, 2)
        .map((word) => word[0]?.toUpperCase() ?? "")
        .join("");
}
