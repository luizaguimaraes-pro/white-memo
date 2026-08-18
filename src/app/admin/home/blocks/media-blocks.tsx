"use client";

import { Image as ImageIcon, Search as SearchIcon } from "lucide-react";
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
                        onChangeFocalPoint={(focalPoint) => onChange({ focalPoint })}
                        onChangeScale={(imageScale) => onChange({ imageScale })}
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
                placeholder="Descrição acessível da imagem..."
                onChange={(alt) => onChange({ image: { src: section.image?.src ?? "", alt } })}
            />
            <TextField
                label="Link de destino"
                value={section.href}
                placeholder="Ex: /colecoes ou https://..."
                onChange={(href) => onChange({ href: href || undefined })}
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
        <section className="pt-12 pb-10">
            <div className="container-memo">
                <div className={section.align === "center" ? "mx-auto max-w-2xl" : "max-w-2xl"}>
                    <div className="relative flex items-center">
                        <SearchIcon className="absolute left-4 text-ink-muted" size={20} />
                        <input
                            type="text"
                            disabled
                            placeholder={section.placeholder || "Pesquise por palavras-chave…"}
                            className="w-full rounded-full border border-line bg-surface py-4 pr-6 pl-12 text-lg shadow-sm"
                        />
                    </div>
                </div>
            </div>
        </section>
    ),
};
