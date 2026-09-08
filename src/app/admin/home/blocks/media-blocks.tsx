"use client";

import { LuImage as ImageIcon, LuSearch as SearchIcon } from "react-icons/lu";
import type { BlockDefinition } from "./types";
import { AlignField, TextField, ImageUploadField, SelectField, FocalPointControl } from "./fields";
import { PreviewMissing } from "./previews";
import type { ImageFit, BannerContainer } from "@/lib/brand/contract";

export const bannerBlock: BlockDefinition<"banner"> = {
    label: "Banner de imagem",
    icon: ImageIcon,
    create: () => ({
        type: "banner",
        image: { src: "", alt: "" },
        fit: "cover",
        container: "full",
        focalPoint: { x: 50, y: 50 },
        imageScale: 100,
    }),

    Editor: ({ section, onChange }) => (
        <div className="space-y-4">
            <ImageUploadField
                label="Imagem do Banner (Upload)"
                value={section.image?.src}
                subCategory="banners"
                onChange={(src) =>
                    onChange({ image: { src: src ?? "", alt: section.image?.alt ?? "" } })
                }
            />
            {section.image?.src && (
                <>
                    <SelectField<ImageFit>
                        label="Ajuste da Imagem (Enquadramento)"
                        value={section.fit ?? "cover"}
                        onChange={(fit) => onChange({ fit })}
                        options={[
                            { value: "cover", label: "Preencher Container (Cover - proporcional)" },
                            { value: "contain", label: "Ajustar ao Container (Contain - sem cortes)" },
                        ]}
                    />
                    <FocalPointControl
                        imageUrl={section.image?.src}
                        focalPoint={section.focalPoint}
                        imageScale={section.imageScale}
                        fitMode={section.fit ?? "cover"}
                        onChangeFocalPoint={(focalPoint) => onChange({ focalPoint })}
                        onChangeScale={(imageScale) => onChange({ imageScale })}
                        onChangeFitMode={(fit) => onChange({ fit })}
                    />
                </>
            )}
            <SelectField<BannerContainer>
                label="Estilo do Container"
                value={section.container ?? "full"}
                onChange={(container) => onChange({ container })}
                options={[
                    { value: "full", label: "Largura Total (Full-width)" },
                    { value: "boxed", label: "Em Cartão / Caixa (Contido no Layout)" },
                ]}
            />
            <TextField
                label="Texto alternativo"
                value={section.image?.alt}
                placeholder="Informe a descrição acessível da imagem"
                onChange={(alt) => onChange({ image: { src: section.image?.src ?? "", alt } })}
                help="Informe o texto alternativo acessível (alt) para leitores de tela e acessibilidade."
            />
            <TextField
                label="Link de destino"
                value={section.href}
                placeholder="Informe o link de destino"
                onChange={(href) => onChange({ href: href || undefined })}
                help="Informe o endereço interno ou URL externa de destino ao clicar na imagem."
            />
        </div>
    ),

    Preview: ({ section }) => {
        if (!section.image?.src) {
            return (
                <PreviewMissing>
                    Banner sem imagem — faça upload no painel de propriedades.
                </PreviewMissing>
            );
        }

        const isBoxed = section.container === "boxed";
        const fitClass = section.fit === "contain" ? "object-contain" : "object-cover";
        const focalX = section.focalPoint?.x ?? 50;
        const focalY = section.focalPoint?.y ?? 50;
        const objectPosition = `${focalX}% ${focalY}%`;
        const imageTransform = section.imageScale && section.imageScale !== 100 ? `scale(${section.imageScale / 100})` : undefined;

        return (
            <section className={`w-full overflow-hidden my-6 ${isBoxed ? "container-memo" : ""}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                    src={section.image.src}
                    alt={section.image.alt || ""}
                    style={{ objectPosition, transform: imageTransform }}
                    className={`h-auto max-h-[360px] md:max-h-[420px] w-full ${fitClass} ${
                        isBoxed ? "rounded-2xl shadow-md border border-line" : ""
                    }`}
                />
            </section>
        );
    },
};

export const searchBlock: BlockDefinition<"search"> = {
    label: "Barra de busca",
    icon: SearchIcon,
    create: () => ({ type: "search", placeholder: "Buscar no acervo…" }),

    Editor: ({ section, onChange }) => (
        <div className="space-y-4">
            <TextField
                label="Texto de exemplo do campo"
                value={section.placeholder}
                onChange={(placeholder) => onChange({ placeholder })}
            />
            <AlignField value={section.align} onChange={(align) => onChange({ align })} />
        </div>
    ),

    Preview: ({ section }) => (
        <section className="py-8">
            <div className="container-memo">
                <div className={section.align === "center" ? "mx-auto max-w-3xl" : "max-w-3xl"}>
                    <div className="relative flex items-center rounded-2xl border border-line bg-surface p-2 shadow-sm transition-all">
                        <SearchIcon className="text-action ml-3 shrink-0" size={20} />
                        <span className="flex-1 px-3 text-sm text-ink-muted truncate">
                            {section.placeholder || "Pesquise por títulos, datas, locais, personalidades…"}
                        </span>
                        <div className="flex items-center gap-2">
                            <span className="hidden sm:inline-flex rounded-lg bg-surface-2 px-2.5 py-1 text-[11px] font-semibold text-ink-muted border border-line-subtle">
                                ⌘K
                            </span>
                            <span className="rounded-xl bg-action px-4 py-2 text-xs font-bold text-on-action shadow-xs">
                                Buscar
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    ),
};
